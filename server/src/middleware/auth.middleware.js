import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { User } from "../models/User.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { ApiError } from "../utils/ApiError.js";
import { verifyAuthToken } from "../utils/jwt.js";

/**
 * Verifies the HttpOnly JWT session cookie, loads the authoritative User document
 * from MongoDB (never trusting client-supplied IDs/roles), and enforces active account status.
 */
export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[env.COOKIE_NAME];
    if (!token) {
      return next(
        new ApiError(HTTP_STATUS.UNAUTHORIZED, "Authentication required. Please sign in.")
      );
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (jwtErr) {
      const isExpired = jwtErr?.name === "TokenExpiredError";
      return next(
        new ApiError(
          HTTP_STATUS.UNAUTHORIZED,
          isExpired
            ? "Session expired. Please sign in again."
            : "Invalid authentication session. Please sign in."
        )
      );
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user) {
      return next(
        new ApiError(HTTP_STATUS.UNAUTHORIZED, "Authenticated user account no longer exists.")
      );
    }

    if (!user.isActive || user.accountStatus === "suspended") {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          "Your account is inactive or suspended. Access denied."
        )
      );
    }

    req.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      accountStatus: user.accountStatus,
      isActive: user.isActive,
      profileImage: user.profileImage,
    };

    if (user.role === "vendor") {
      const vendorProfile = await VendorProfile.findOne({ userId: user._id }).lean();
      if (vendorProfile?.approvalStatus === "Suspended") {
        return next(
          new ApiError(
            HTTP_STATUS.FORBIDDEN,
            "Your vendor business account is suspended. Access denied."
          )
        );
      }
      req.vendorProfile = vendorProfile || null;
    } else {
      req.vendorProfile = null;
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Role-Based Access Control (RBAC) middleware allowing only explicitly listed user roles.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new ApiError(HTTP_STATUS.UNAUTHORIZED, "Authentication required.")
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          `Access denied. Required role: ${allowedRoles.join(" or ")}.`
        )
      );
    }

    return next();
  };
}

/**
 * Enforces the 6-state vendor verification gate on approved-vendor operations
 * (Pending, Under Review, Correction Required, Approved, Rejected, Suspended).
 */
export function requireApprovedVendor(req, res, next) {
  if (!req.user || req.user.role !== "vendor") {
    return next(
      new ApiError(HTTP_STATUS.FORBIDDEN, "Vendor account permissions required.")
    );
  }

  const vendorProfile = req.vendorProfile;
  if (!vendorProfile) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        "Vendor business profile not found. Complete business application first."
      )
    );
  }

  if (vendorProfile.approvalStatus !== "Approved" || !vendorProfile.isActive) {
    return next(
      new ApiError(
        HTTP_STATUS.FORBIDDEN,
        `Vendor approval required before performing this operation. Current status: ${vendorProfile.approvalStatus}.`
      )
    );
  }

  return next();
}
