import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { canAdminTransitionVendor } from "../constants/vendorWorkflow.js";
import { ActivityLog } from "../models/ActivityLog.model.js";
import { Order } from "../models/Order.model.js";
import { Product } from "../models/Product.model.js";
import { User } from "../models/User.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { listActivityLogs, recordActivityLog } from "./audit.service.js";
import { createPersistentNotification } from "./notification.service.js";
import { getVendorRoom, SOCKET_SERVER_EVENTS } from "../sockets/socketEvents.js";
import { ApiError } from "../utils/ApiError.js";
import { readPrivateVerificationFile } from "../utils/storageAdapter.js";

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "record") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

function formatAdminVendorDocs(vendor) {
  const docs = Array.isArray(vendor.verificationDocuments)
    ? vendor.verificationDocuments
    : [];
  return docs.map((doc) => ({
    _id: doc._id,
    docType: doc.docType,
    fileName: doc.fileName,
    originalName: doc.originalName || doc.fileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes || 0,
    storageProvider: doc.storageProvider || "local",
    uploadedAt: doc.uploadedAt,
    downloadPath: `/api/v1/admin/vendors/${vendor._id}/documents/${doc._id}`,
  }));
}

/**
 * Returns real MongoDB counts, recent applications, and recent audit activity logs.
 */
export async function getAdminDashboard() {
  const [
    totalUsers,
    totalCustomers,
    totalVendors,
    pendingCount,
    underReviewCount,
    correctionRequiredCount,
    approvedVendors,
    rejectedApplications,
    suspendedVendors,
    totalProducts,
    totalOrders,
    recentApplications,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "customer" }),
    VendorProfile.countDocuments(),
    VendorProfile.countDocuments({ approvalStatus: "Pending" }),
    VendorProfile.countDocuments({ approvalStatus: "Under Review" }),
    VendorProfile.countDocuments({ approvalStatus: "Correction Required" }),
    VendorProfile.countDocuments({ approvalStatus: "Approved" }),
    VendorProfile.countDocuments({ approvalStatus: "Rejected" }),
    VendorProfile.countDocuments({ approvalStatus: "Suspended" }),
    Product.countDocuments(),
    Order.countDocuments(),
    VendorProfile.find()
      .populate("userId", "name email accountStatus")
      .sort({ updatedAt: -1 })
      .limit(5)
      .lean(),
    ActivityLog.find()
      .populate("userId", "name email role")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  return {
    stats: {
      totalUsers,
      totalCustomers,
      totalVendors,
      pendingVendorApplications: pendingCount,
      underReviewVendors: underReviewCount,
      correctionRequiredVendors: correctionRequiredCount,
      verificationQueueTotal: pendingCount + underReviewCount + correctionRequiredCount,
      approvedVendors,
      rejectedApplications,
      suspendedVendors,
      totalProducts,
      totalOrders,
    },
    recentApplications: recentApplications.map((v) => ({
      _id: v._id,
      businessName: v.businessName,
      category: v.category,
      approvalStatus: v.approvalStatus,
      documentsCount: v.verificationDocuments?.length || 0,
      ownerName: v.userId?.name || "Vendor User",
      ownerEmail: v.userId?.email || null,
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
    })),
    recentActivity,
  };
}

export async function listAdminUsers(query = {}) {
  const { search, role, accountStatus, isActive, page = 1, limit = 12 } = query;
  const filter = {};

  if (role && role !== "all") {
    filter.role = role;
  }
  if (accountStatus && accountStatus !== "all") {
    filter.accountStatus = accountStatus;
  }
  if (isActive === "true") filter.isActive = true;
  if (isActive === "false") filter.isActive = false;

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminUserDetail(userId) {
  assertValidObjectId(userId, "user");
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "User account not found.");
  }

  const [vendorProfile, recentActivity] = await Promise.all([
    user.role === "vendor"
      ? VendorProfile.findOne({ userId: user._id }).lean()
      : Promise.resolve(null),
    ActivityLog.find({
      $or: [{ userId: user._id }, { entityType: "User", entityId: user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  return {
    user,
    vendorProfile: vendorProfile
      ? {
          _id: vendorProfile._id,
          businessName: vendorProfile.businessName,
          approvalStatus: vendorProfile.approvalStatus,
          category: vendorProfile.category,
        }
      : null,
    recentActivity,
  };
}

export async function updateAdminUserStatus(actorAdmin, targetUserId, payload) {
  assertValidObjectId(targetUserId, "user");

  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "User account not found.");
  }

  const nextActive = payload.isActive !== undefined ? payload.isActive : targetUser.isActive;
  const nextStatus = payload.accountStatus || targetUser.accountStatus;
  const isDeactivating = nextActive === false || nextStatus === "suspended";

  // Protect admin self-lockout and protect last remaining active administrator account
  if (String(targetUser._id) === String(actorAdmin._id) && isDeactivating) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "You cannot suspend or deactivate your own administrator account."
    );
  }

  if (targetUser.role === "admin" && isDeactivating) {
    const activeAdmins = await User.countDocuments({
      role: "admin",
      isActive: true,
      accountStatus: "active",
      _id: { $ne: targetUser._id },
    });
    if (activeAdmins === 0) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        "Cannot deactivate or suspend the last active administrator account."
      );
    }
  }

  const previousState = {
    isActive: targetUser.isActive,
    accountStatus: targetUser.accountStatus,
  };

  targetUser.isActive = nextActive;
  targetUser.accountStatus = nextStatus;
  await targetUser.save();

  const action =
    nextStatus === "suspended"
      ? "USER_SUSPENDED"
      : nextActive
      ? "USER_ACTIVATED"
      : "USER_DEACTIVATED";

  await recordActivityLog({
    userId: actorAdmin._id,
    action,
    entityType: "User",
    entityId: targetUser._id,
    description: `${action}: ${targetUser.email}${payload.reason ? ` (${payload.reason})` : ""}`,
    metadata: {
      previousState,
      nextState: { isActive: nextActive, accountStatus: nextStatus },
      reason: payload.reason || null,
    },
  });

  return { user: targetUser.toJSON() };
}

export async function listAdminVendors(query = {}) {
  const { search, approvalStatus, category, sort = "newest", page = 1, limit = 10 } = query;
  const filter = {};

  if (approvalStatus && approvalStatus !== "all") {
    filter.approvalStatus = approvalStatus;
  }
  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { businessName: safeRegex },
      { description: safeRegex },
      { category: safeRegex },
    ];
  }

  const sortMap = {
    newest: { updatedAt: -1 },
    oldest: { createdAt: 1 },
    name_asc: { businessName: 1 },
  };
  const skip = (page - 1) * limit;

  const [vendors, total] = await Promise.all([
    VendorProfile.find(filter)
      .populate("userId", "name email phone accountStatus isActive createdAt")
      .populate("reviewedBy", "name email")
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limit)
      .lean(),
    VendorProfile.countDocuments(filter),
  ]);

  return {
    vendors: vendors.map((v) => ({
      ...v,
      verificationDocuments: formatAdminVendorDocs(v),
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminVendorDetail(vendorId) {
  assertValidObjectId(vendorId, "vendor");
  const vendor = await VendorProfile.findById(vendorId)
    .populate("userId", "name email phone role accountStatus isActive createdAt")
    .populate("reviewedBy", "name email")
    .populate("applicationHistory.changedBy", "name email role")
    .lean();

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor application not found.");
  }

  const activityLogs = await ActivityLog.find({
    entityType: "VendorProfile",
    entityId: vendor._id,
  })
    .populate("userId", "name email role")
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  return {
    vendor: {
      ...vendor,
      verificationDocuments: formatAdminVendorDocs(vendor),
    },
    activityLogs,
  };
}

export async function getAdminVendorHistory(vendorId) {
  assertValidObjectId(vendorId, "vendor");
  const vendor = await VendorProfile.findById(vendorId)
    .select("businessName approvalStatus applicationHistory")
    .populate("applicationHistory.changedBy", "name email role")
    .lean();

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor application not found.");
  }

  const auditLogs = await ActivityLog.find({
    entityType: "VendorProfile",
    entityId: vendor._id,
  })
    .populate("userId", "name email role")
    .sort({ createdAt: -1 })
    .lean();

  return {
    businessName: vendor.businessName,
    currentStatus: vendor.approvalStatus,
    applicationHistory: vendor.applicationHistory || [],
    auditLogs,
  };
}

export async function getAdminVendorDocumentFile(vendorId, docId) {
  assertValidObjectId(vendorId, "vendor");
  assertValidObjectId(docId, "document");

  const vendor = await VendorProfile.findById(vendorId).lean();
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor application not found.");
  }

  const doc = (vendor.verificationDocuments || []).find(
    (entry) => String(entry._id) === String(docId)
  );
  if (!doc || !doc.storageKey) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Verification document not found.");
  }

  const buffer = await readPrivateVerificationFile(doc.storageKey);
  return {
    buffer,
    mimeType: doc.mimeType || "application/pdf",
    fileName: doc.originalName || doc.fileName || "verification-document.pdf",
  };
}

const ACTION_BY_STATUS = {
  "Under Review": "VENDOR_UNDER_REVIEW",
  "Correction Required": "VENDOR_CORRECTION_REQUESTED",
  Approved: "VENDOR_APPROVED",
  Rejected: "VENDOR_REJECTED",
  Suspended: "VENDOR_SUSPENDED",
  Pending: "VENDOR_RESET_PENDING",
};

const NOTIFICATION_COPY_BY_STATUS = {
  "Under Review": {
    title: "Application Under Review",
    message: (name) => `Your vendor application for "${name}" is currently under administrator review.`,
  },
  "Correction Required": {
    title: "Corrections Requested on Vendor Application",
    message: (name, remark) =>
      `Administrator requested updates for "${name}": ${remark}`,
  },
  Approved: {
    title: "Vendor Application Approved",
    message: (name) =>
      `Congratulations! "${name}" is now Approved. Approved-vendor selling tools are unlocked.`,
  },
  Rejected: {
    title: "Vendor Application Rejected",
    message: (name, remark) => `Your vendor application for "${name}" was rejected: ${remark}`,
  },
  Suspended: {
    title: "Vendor Account Suspended",
    message: (name, remark) =>
      `Your vendor storefront "${name}" has been suspended: ${remark}`,
  },
};

export async function updateAdminVendorStatus(actorAdmin, vendorId, payload) {
  assertValidObjectId(vendorId, "vendor");

  const vendor = await VendorProfile.findById(vendorId);
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor profile not found.");
  }

  const fromStatus = vendor.approvalStatus;
  const toStatus = payload.status;

  if (fromStatus === toStatus) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Vendor is already in "${toStatus}" status.`
    );
  }

  if (!canAdminTransitionVendor(fromStatus, toStatus)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Invalid status transition from "${fromStatus}" to "${toStatus}".`
    );
  }

  const cleanRemark = payload.remark?.trim() || "";
  vendor.approvalStatus = toStatus;
  vendor.adminRemarks = cleanRemark || vendor.adminRemarks;
  vendor.reviewedBy = actorAdmin._id;
  vendor.reviewedAt = new Date();
  vendor.applicationHistory.push({
    fromStatus,
    toStatus,
    changedBy: actorAdmin._id,
    actorRole: "admin",
    remark: cleanRemark || `Status moved to ${toStatus}`,
    changedAt: new Date(),
  });
  await vendor.save();

  // Keep owning User accountStatus synchronized safely
  if (toStatus === "Approved") {
    await User.updateOne(
      { _id: vendor.userId },
      { $set: { accountStatus: "active", isActive: true } }
    );
  } else if (toStatus === "Suspended") {
    await User.updateOne(
      { _id: vendor.userId },
      { $set: { accountStatus: "suspended" } }
    );
  } else {
    await User.updateOne(
      { _id: vendor.userId },
      { $set: { accountStatus: "pending_verification", isActive: true } }
    );
  }

  const action = ACTION_BY_STATUS[toStatus] || "VENDOR_STATUS_UPDATED";
  await recordActivityLog({
    userId: actorAdmin._id,
    action,
    entityType: "VendorProfile",
    entityId: vendor._id,
    description: `Changed "${vendor.businessName}" status from "${fromStatus}" to "${toStatus}".`,
    metadata: {
      fromStatus,
      toStatus,
      remark: cleanRemark || null,
    },
  });

  const copy = NOTIFICATION_COPY_BY_STATUS[toStatus];
  if (copy) {
    await createPersistentNotification({
      userId: vendor.userId,
      title: copy.title,
      message: copy.message(vendor.businessName, cleanRemark),
      type: "vendor",
      relatedEntityType: "VendorProfile",
      relatedEntityId: vendor._id,
      metadata: { approvalStatus: toStatus, businessName: vendor.businessName },
      socketEvent: SOCKET_SERVER_EVENTS.VENDOR_APPLICATION_UPDATED,
      extraRooms: [getVendorRoom(vendor._id)],
      eventPayload: { vendorId: String(vendor._id), approvalStatus: toStatus },
    });
  }

  const updatedDetail = await getAdminVendorDetail(vendor._id);
  return updatedDetail;
}

export async function getAdminActivityLogs(query = {}) {
  return listActivityLogs(query);
}

export { listAdminProducts } from "./product.service.js";
export {
  listAdminOrders,
  getAdminOrderById,
  overrideAdminOrderStatus,
} from "./adminOrder.service.js";

export async function getAdminAnalytics() {
  throw new ApiError(
    HTTP_STATUS.NOT_IMPLEMENTED,
    'Admin "analytics" aggregations connect in Phase 12.'
  );
}
