import bcrypt from "bcrypt";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ActivityLog } from "../models/ActivityLog.model.js";
import { User } from "../models/User.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { ApiError } from "../utils/ApiError.js";
import {
  dispatchPasswordResetNotice,
  generatePasswordResetTokenPair,
  hashResetToken,
} from "../utils/passwordReset.js";
import {
  createPersistentNotification,
  notifyActiveAdmins,
} from "./notification.service.js";
import { toSlug } from "../utils/slug.js";

function serializeSafeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    role: user.role,
    accountStatus: user.accountStatus,
    profileImage: user.profileImage || null,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

function serializeVendorSummary(vendor) {
  if (!vendor) return null;
  return {
    _id: vendor._id,
    businessName: vendor.businessName,
    slug: vendor.slug,
    category: vendor.category,
    approvalStatus: vendor.approvalStatus,
    adminRemarks: vendor.adminRemarks || null,
    commissionRate: vendor.commissionRate,
    isActive: vendor.isActive,
  };
}

async function resolveUniqueBusinessIdentity(requestedName, fallbackOwnerName) {
  const baseName = (requestedName || `${fallbackOwnerName} Store`).trim();
  const baseSlug = toSlug(baseName) || `vendor-${Date.now()}`;

  const conflict = await VendorProfile.findOne({
    $or: [{ businessName: baseName }, { slug: baseSlug }],
  })
    .select("_id")
    .lean();

  if (!conflict) {
    return { businessName: baseName, slug: baseSlug };
  }

  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    businessName: `${baseName} (${suffix})`,
    slug: `${baseSlug}-${suffix.toLowerCase()}`,
  };
}

/**
 * Registers a Customer or Vendor account. Public admin registration is impossible.
 * Newly registered vendors automatically get a Pending VendorProfile application record.
 */
export async function registerUser(payload) {
  const normalizedEmail = String(payload.email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail }).select("_id").lean();

  if (existing) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      "An account with this email address already exists."
    );
  }

  const assignedRole = payload.accountType === "vendor" ? "vendor" : "customer";
  const passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);

  const createdUser = await User.create({
    name: payload.name,
    email: normalizedEmail,
    phone: payload.phone || null,
    passwordHash,
    role: assignedRole,
    accountStatus: assignedRole === "vendor" ? "pending_verification" : "active",
    isActive: true,
    isSeedFixture: false,
    lastLoginAt: new Date(),
  });

  let createdVendorProfile = null;
  if (assignedRole === "vendor") {
    const { businessName, slug } = await resolveUniqueBusinessIdentity(
      payload.businessName,
      createdUser.name
    );

    createdVendorProfile = await VendorProfile.create({
      userId: createdUser._id,
      businessName,
      slug,
      category: payload.businessCategory || "General",
      description:
        "Vendor business account created via registration and awaiting verification review.",
      contactInfo: {
        email: normalizedEmail,
        phone: payload.phone || null,
      },
      approvalStatus: "Pending",
      applicationHistory: [
        {
          fromStatus: null,
          toStatus: "Pending",
          changedBy: createdUser._id,
          actorRole: "vendor",
          remark: "Vendor application initialized during account registration.",
          changedAt: new Date(),
        },
      ],
      isActive: true,
    });

    await createPersistentNotification({
      userId: createdUser._id,
      title: "Application Received",
      message: `Your vendor application for "${businessName}" is Pending review. Upload verification documents in Business Profile.`,
      type: "vendor",
    });

    await notifyActiveAdmins({
      title: "New Vendor Application",
      message: `${businessName} registered and is awaiting verification.`,
      type: "vendor",
    });
  }

  await ActivityLog.create({
    userId: createdUser._id,
    action: "USER_REGISTERED",
    entityType: "User",
    entityId: createdUser._id,
    description: `Registered new ${assignedRole} account.`,
  });

  return {
    user: serializeSafeUser(createdUser),
    vendorProfile: serializeVendorSummary(createdVendorProfile),
  };
}

/**
 * Authenticates credentials using bcrypt, enforces account & vendor status rules,
 * and returns safe user + vendor profile summaries (never passwordHash).
 */
export async function loginUser(payload) {
  const normalizedEmail = String(payload.email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");

  if (!user || !user.passwordHash) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, "Invalid email or password.");
  }

  const isPasswordValid = await bcrypt.compare(payload.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, "Invalid email or password.");
  }

  if (!user.isActive || user.accountStatus === "suspended") {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Your account is inactive or suspended. Please contact support."
    );
  }

  let vendorProfile = null;
  if (user.role === "vendor") {
    vendorProfile = await VendorProfile.findOne({ userId: user._id }).lean();
    if (vendorProfile?.approvalStatus === "Suspended") {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        "Your vendor account has been suspended by an administrator."
      );
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: serializeSafeUser(user),
    vendorProfile: serializeVendorSummary(vendorProfile),
  };
}

export async function getCurrentUser(authenticatedUser, vendorProfile = null) {
  return {
    user: serializeSafeUser(authenticatedUser),
    vendorProfile: serializeVendorSummary(vendorProfile),
  };
}

/**
 * Updates allowed self-service profile fields only. Role & accountStatus mutations are blocked.
 */
export async function updateCurrentUserProfile(userId, payload) {
  const updateData = {};
  if (payload.name !== undefined) updateData.name = payload.name;
  if (payload.phone !== undefined) updateData.phone = payload.phone;

  const updated = await User.findByIdAndUpdate(userId, updateData, {
    returnDocument: "after",
    runValidators: true,
  }).lean();

  if (!updated) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "User account not found.");
  }

  const vendorProfile =
    updated.role === "vendor"
      ? await VendorProfile.findOne({ userId: updated._id }).lean()
      : null;

  return {
    user: serializeSafeUser(updated),
    vendorProfile: serializeVendorSummary(vendorProfile),
  };
}

/**
 * Prepares a single-use cryptographic password reset token hash with expiry.
 * Never reveals whether an email exists and never logs raw tokens.
 */
export async function requestPasswordReset(payload, { resetAdapter = dispatchPasswordResetNotice } = {}) {
  const normalizedEmail = String(payload.email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  let deliveryStatus = {
    delivered: false,
    mode: "no_account_action_taken",
  };

  if (user && user.isActive && user.accountStatus !== "suspended") {
    const { rawToken, tokenHash } = generatePasswordResetTokenPair();
    const expiresAt = new Date(
      Date.now() + env.PASSWORD_RESET_EXPIRES_MINUTES * 60 * 1000
    );

    user.passwordResetTokenHash = tokenHash;
    user.passwordResetExpiresAt = expiresAt;
    await user.save();

    deliveryStatus = await resetAdapter({
      email: user.email,
      rawToken,
      expiresAt,
    });
  }

  return {
    message:
      "If an active account matches that email address, password reset instructions have been prepared.",
    delivery: deliveryStatus,
  };
}

/**
 * Consumes a single-use password reset token, validates expiry, hashes the new password
 * with bcrypt, and clears reset fields so the token cannot be reused.
 */
export async function resetPassword(payload) {
  const tokenHash = hashResetToken(payload.token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordResetTokenHash +passwordResetExpiresAt +passwordHash");

  if (!user) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Password reset token is invalid or has expired."
    );
  }

  if (!user.isActive || user.accountStatus === "suspended") {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "This account is inactive or suspended."
    );
  }

  user.passwordHash = await bcrypt.hash(payload.password, env.BCRYPT_SALT_ROUNDS);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  await user.save();

  await ActivityLog.create({
    userId: user._id,
    action: "PASSWORD_RESET_COMPLETED",
    entityType: "User",
    entityId: user._id,
    description: "User password reset using single-use reset token.",
  });

  return { resetCompleted: true };
}
