import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { canVendorResubmit } from "../constants/vendorWorkflow.js";
import { User } from "../models/User.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { ApiError } from "../utils/ApiError.js";
import { toSlug } from "../utils/slug.js";
import {
  readPrivateVerificationFile,
  savePrivateVerificationFile,
} from "../utils/storageAdapter.js";
import { recordActivityLog } from "./audit.service.js";
import { createPersistentNotification, notifyActiveAdmins } from "./notification.service.js";
import { SOCKET_SERVER_EVENTS } from "../sockets/socketEvents.js";
import { listProducts } from "./product.service.js";

const PUBLIC_VENDOR_PROJECTION =
  "businessName slug description category businessAddress.city businessAddress.state logo approvalStatus createdAt";

const MAX_VERIFICATION_DOCS = 5;

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "vendor") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

function computeProfileCompletion(vendor) {
  if (!vendor) return 0;
  const checks = [
    Boolean(vendor.businessName?.trim()),
    Boolean(vendor.category?.trim()),
    Boolean(vendor.description && vendor.description.trim().length >= 20),
    Boolean(vendor.businessAddress?.addressLine?.trim()),
    Boolean(vendor.contactInfo?.email?.trim() || vendor.contactInfo?.phone?.trim()),
    Array.isArray(vendor.verificationDocuments) && vendor.verificationDocuments.length > 0,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

function formatPrivateVendorDocs(vendor) {
  return (vendor.verificationDocuments || []).map((doc) => ({
    _id: doc._id,
    docType: doc.docType,
    fileName: doc.fileName,
    originalName: doc.originalName || doc.fileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes || 0,
    uploadedAt: doc.uploadedAt,
    downloadPath: `/api/v1/vendors/me/documents/${doc._id}`,
  }));
}

function formatOwnVendorProfile(vendor) {
  if (!vendor) return null;
  const plain = typeof vendor.toObject === "function" ? vendor.toObject() : vendor;
  return {
    ...plain,
    verificationDocuments: formatPrivateVendorDocs(plain),
    completionPercent: computeProfileCompletion(plain),
  };
}

/**
 * Lists Approved active vendor storefronts without exposing private contact info or documents.
 */
export async function listVendors(query = {}) {
  const { search, category, page = 1, limit = 12 } = query;
  const filter = { approvalStatus: "Approved", isActive: true };

  if (category) {
    filter.category = new RegExp(`^${escapeRegex(category)}$`, "i");
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ businessName: safeRegex }, { description: safeRegex }, { category: safeRegex }];
  }

  const skip = (page - 1) * limit;
  const [vendors, total] = await Promise.all([
    VendorProfile.find(filter)
      .select(PUBLIC_VENDOR_PROJECTION)
      .sort({ businessName: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    VendorProfile.countDocuments(filter),
  ]);

  return {
    vendors,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getVendorById(id) {
  assertValidObjectId(id, "vendor");
  const vendor = await VendorProfile.findOne({
    _id: id,
    approvalStatus: "Approved",
    isActive: true,
  })
    .select(PUBLIC_VENDOR_PROJECTION)
    .lean();

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor storefront not found.");
  }
  return { vendor };
}

export async function getVendorStoreProducts(id, query = {}) {
  const { vendor } = await getVendorById(id);
  const catalog = await listProducts({
    ...query,
    vendorId: String(vendor._id),
  });
  return {
    vendor,
    ...catalog,
  };
}

export async function getVendorBySlug(slug) {
  const vendor = await VendorProfile.findOne({
    slug: String(slug).toLowerCase(),
    approvalStatus: "Approved",
    isActive: true,
  })
    .select(PUBLIC_VENDOR_PROJECTION)
    .lean();

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor storefront not found.");
  }
  return { vendor };
}

function mergeAddressAndContact(vendor, payload) {
  if (payload.businessName !== undefined) {
    vendor.businessName = payload.businessName;
    vendor.slug = toSlug(payload.businessName);
  }
  if (payload.category !== undefined) vendor.category = payload.category;
  if (payload.description !== undefined) vendor.description = payload.description;

  if (payload.address !== undefined) {
    vendor.businessAddress = {
      ...(vendor.businessAddress?.toObject?.() || vendor.businessAddress || {}),
      addressLine: payload.address,
    };
  }
  if (payload.businessAddress) {
    vendor.businessAddress = {
      ...(vendor.businessAddress?.toObject?.() || vendor.businessAddress || {}),
      ...payload.businessAddress,
    };
  }
  if (payload.contactInfo) {
    vendor.contactInfo = {
      ...(vendor.contactInfo?.toObject?.() || vendor.contactInfo || {}),
      ...payload.contactInfo,
    };
  }
}

/**
 * Submits or completes a Vendor business application cleanly in Pending status.
 */
export async function applyAsVendor(actorUser, payload) {
  const userDoc = await User.findById(actorUser._id);
  if (!userDoc) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Authenticated user not found.");
  }

  if (userDoc.role === "admin") {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, "Administrator accounts cannot apply as vendors.");
  }

  let vendor = await VendorProfile.findOne({ userId: userDoc._id });
  let roleUpgraded = false;

  if (vendor) {
    if (vendor.approvalStatus === "Approved") {
      throw new ApiError(HTTP_STATUS.CONFLICT, "Your vendor business profile is already Approved.");
    }
    if (vendor.approvalStatus === "Suspended") {
      throw new ApiError(HTTP_STATUS.FORBIDDEN, "Suspended vendors cannot submit new applications.");
    }

    const fromStatus = vendor.approvalStatus;
    mergeAddressAndContact(vendor, payload);
    vendor.approvalStatus = "Pending";
    vendor.applicationHistory.push({
      fromStatus,
      toStatus: "Pending",
      changedBy: userDoc._id,
      actorRole: "vendor",
      remark: "Vendor application submitted/updated for review.",
      changedAt: new Date(),
    });
    await vendor.save();
  } else {
    const baseSlug = toSlug(payload.businessName);
    vendor = await VendorProfile.create({
      userId: userDoc._id,
      businessName: payload.businessName,
      slug: baseSlug,
      category: payload.category,
      description: payload.description,
      contactInfo: {
        email: payload.contactInfo?.email || userDoc.email,
        phone: payload.contactInfo?.phone || userDoc.phone || null,
      },
      businessAddress: {
        addressLine: payload.businessAddress?.addressLine || payload.address || "",
        city: payload.businessAddress?.city || "",
        state: payload.businessAddress?.state || "",
        postalCode: payload.businessAddress?.postalCode || "",
        country: payload.businessAddress?.country || "India",
      },
      approvalStatus: "Pending",
      applicationHistory: [
        {
          fromStatus: null,
          toStatus: "Pending",
          changedBy: userDoc._id,
          actorRole: "vendor",
          remark: "Initial vendor business application submitted.",
          changedAt: new Date(),
        },
      ],
      isActive: true,
    });

    if (userDoc.role === "customer") {
      userDoc.role = "vendor";
      userDoc.accountStatus = "pending_verification";
      await userDoc.save();
      roleUpgraded = true;
    }
  }

  await recordActivityLog({
    userId: userDoc._id,
    action: "VENDOR_APPLICATION_SUBMITTED",
    entityType: "VendorProfile",
    entityId: vendor._id,
    description: `Submitted vendor application for "${vendor.businessName}".`,
    metadata: { approvalStatus: vendor.approvalStatus },
  });

  await createPersistentNotification({
    userId: userDoc._id,
    title: "Application Received",
    message: `Your vendor application for "${vendor.businessName}" is now Pending review.`,
    type: "vendor",
    relatedEntityType: "VendorProfile",
    relatedEntityId: vendor._id,
    metadata: { approvalStatus: vendor.approvalStatus },
    socketEvent: SOCKET_SERVER_EVENTS.VENDOR_APPLICATION_UPDATED,
  });

  await notifyActiveAdmins({
    title: "New Vendor Application Received",
    message: `${vendor.businessName} (${vendor.category}) submitted an application for review.`,
    type: "vendor",
    relatedEntityType: "VendorProfile",
    relatedEntityId: vendor._id,
    metadata: { approvalStatus: vendor.approvalStatus },
    socketEvent: SOCKET_SERVER_EVENTS.VENDOR_APPLICATION_UPDATED,
    eventPayload: { vendorId: String(vendor._id), approvalStatus: vendor.approvalStatus },
  });

  return {
    vendorProfile: formatOwnVendorProfile(vendor),
    roleUpgraded,
    updatedRole: userDoc.role,
  };
}

export async function getMyVendorProfile(userId) {
  const vendor = await VendorProfile.findOne({ userId })
    .populate("reviewedBy", "name email")
    .populate("applicationHistory.changedBy", "name role")
    .lean();

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor business profile not found.");
  }

  return { vendorProfile: formatOwnVendorProfile(vendor) };
}

export async function updateMyVendorProfile(userId, payload) {
  const vendor = await VendorProfile.findOne({ userId });
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor business profile not found.");
  }

  mergeAddressAndContact(vendor, payload);
  await vendor.save();

  await recordActivityLog({
    userId,
    action: "VENDOR_PROFILE_UPDATED",
    entityType: "VendorProfile",
    entityId: vendor._id,
    description: `Updated business profile details for "${vendor.businessName}".`,
    metadata: { updatedFields: Object.keys(payload) },
  });

  return { vendorProfile: formatOwnVendorProfile(vendor) };
}

/**
 * Validates file signature/size and saves private verification document metadata to MongoDB.
 */
export async function uploadMyVerificationDocument(userId, file, docType = "Business Verification Document") {
  if (!file) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Select a PDF, PNG, or JPG document file to upload.");
  }

  const vendor = await VendorProfile.findOne({ userId });
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor business profile not found.");
  }

  if (vendor.verificationDocuments.length >= MAX_VERIFICATION_DOCS) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Maximum ${MAX_VERIFICATION_DOCS} verification documents permitted per vendor.`
    );
  }

  const stored = await savePrivateVerificationFile({
    vendorId: vendor._id,
    buffer: file.buffer,
    originalName: file.originalname,
  });

  const newDocId = new mongoose.Types.ObjectId();
  vendor.verificationDocuments.push({
    _id: newDocId,
    docType: String(docType || "Business Verification Document").trim(),
    fileName: stored.fileName,
    originalName: stored.originalName,
    fileUrl: `/api/v1/vendors/me/documents/${newDocId}`,
    mimeType: stored.mimeType,
    sizeBytes: stored.sizeBytes,
    storageProvider: stored.storageProvider,
    storageKey: stored.storageKey,
    checksum: stored.checksum,
    uploadedAt: new Date(),
  });

  await vendor.save();

  await recordActivityLog({
    userId,
    action: "VENDOR_DOCUMENT_UPLOADED",
    entityType: "VendorProfile",
    entityId: vendor._id,
    description: `Uploaded verification document (${docType}) for "${vendor.businessName}".`,
    metadata: {
      docId: String(newDocId),
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
    },
  });

  return {
    document: formatPrivateVendorDocs(vendor).find((d) => String(d._id) === String(newDocId)),
    vendorProfile: formatOwnVendorProfile(vendor),
  };
}

export async function listMyVerificationDocuments(userId) {
  const vendor = await VendorProfile.findOne({ userId }).lean();
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor business profile not found.");
  }
  return { documents: formatPrivateVendorDocs(vendor) };
}

export async function getMyVerificationDocumentFile(userId, docId) {
  assertValidObjectId(docId, "document");
  const vendor = await VendorProfile.findOne({ userId }).lean();
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor business profile not found.");
  }

  const doc = (vendor.verificationDocuments || []).find(
    (entry) => String(entry._id) === String(docId)
  );
  if (!doc || !doc.storageKey) {
    throw new ApiError(
      HTTP_STATUS.NOT_FOUND,
      "Verification document not found in your vendor profile."
    );
  }

  const buffer = await readPrivateVerificationFile(doc.storageKey);
  return {
    buffer,
    mimeType: doc.mimeType || "application/pdf",
    fileName: doc.originalName || doc.fileName || "verification-document.pdf",
  };
}

/**
 * Transitions Correction Required or Rejected applications cleanly back to Pending review.
 */
export async function resubmitVendorApplication(userId, payload = {}) {
  const vendor = await VendorProfile.findOne({ userId });
  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor business profile not found.");
  }

  const fromStatus = vendor.approvalStatus;
  if (!canVendorResubmit(fromStatus)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Application cannot be resubmitted while in "${fromStatus}" status.`
    );
  }

  mergeAddressAndContact(vendor, payload);
  vendor.approvalStatus = "Pending";
  vendor.applicationHistory.push({
    fromStatus,
    toStatus: "Pending",
    changedBy: userId,
    actorRole: "vendor",
    remark: payload.note?.trim() || "Vendor updated application and resubmitted for verification.",
    changedAt: new Date(),
  });
  await vendor.save();

  await User.updateOne(
    { _id: userId },
    { $set: { accountStatus: "pending_verification" } }
  );

  await recordActivityLog({
    userId,
    action: "VENDOR_RESUBMITTED",
    entityType: "VendorProfile",
    entityId: vendor._id,
    description: `Resubmitted vendor verification application for "${vendor.businessName}" from ${fromStatus}.`,
    metadata: { fromStatus, toStatus: "Pending", note: payload.note || null },
  });

  await createPersistentNotification({
    userId,
    title: "Application Resubmitted",
    message: `Your updated vendor application for "${vendor.businessName}" has been resubmitted for review.`,
    type: "vendor",
    relatedEntityType: "VendorProfile",
    relatedEntityId: vendor._id,
    metadata: { approvalStatus: "Pending" },
    socketEvent: SOCKET_SERVER_EVENTS.VENDOR_APPLICATION_UPDATED,
  });

  await notifyActiveAdmins({
    title: "Vendor Application Resubmitted",
    message: `${vendor.businessName} submitted updated details/documents for re-review.`,
    type: "vendor",
    relatedEntityType: "VendorProfile",
    relatedEntityId: vendor._id,
    metadata: { approvalStatus: "Pending" },
    socketEvent: SOCKET_SERVER_EVENTS.VENDOR_APPLICATION_UPDATED,
    eventPayload: { vendorId: String(vendor._id), approvalStatus: "Pending" },
  });

  return { vendorProfile: formatOwnVendorProfile(vendor) };
}
