import { env } from "../config/env.js";
import { User } from "../models/User.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { verifyAuthToken } from "../utils/jwt.js";

/**
 * Parses Cookie header strings cleanly without logging or exposing secrets.
 */
export function parseCookieHeader(cookieHeader = "") {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return cookies;
  }

  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

/**
 * Rejects URL query-string tokens and authenticates Socket.IO handshakes
 * exclusively via the signed HttpOnly session cookie + MongoDB user verification.
 */
export async function socketAuthMiddleware(socket, next) {
  try {
    // Reject explicit token query parameter attempts to prevent leaking JWTs in URLs/logs
    if (socket.handshake?.query?.token || socket.handshake?.query?.jwt) {
      return next(new Error("UNAUTHORIZED: Tokens must not be passed in URL query parameters."));
    }

    const cookies = parseCookieHeader(socket.handshake?.headers?.cookie || "");
    const token = cookies[env.COOKIE_NAME];

    if (!token) {
      return next(new Error("UNAUTHORIZED: Authentication session cookie required."));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (jwtErr) {
      const isExpired = jwtErr?.name === "TokenExpiredError";
      return next(
        new Error(
          isExpired
            ? "UNAUTHORIZED: Session expired. Please sign in again."
            : "UNAUTHORIZED: Invalid authentication token."
        )
      );
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user) {
      return next(new Error("UNAUTHORIZED: Authenticated user account no longer exists."));
    }

    if (!user.isActive || user.accountStatus === "suspended") {
      return next(new Error("FORBIDDEN: Your account is inactive or suspended."));
    }

    let vendorProfile = null;
    if (user.role === "vendor") {
      vendorProfile = await VendorProfile.findOne({ userId: user._id }).lean();
      if (vendorProfile?.approvalStatus === "Suspended") {
        return next(new Error("FORBIDDEN: Your vendor account is suspended."));
      }
    }

    // Ignore any client-supplied userId/role in handshake.auth; derive strictly from MongoDB
    socket.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
      isActive: user.isActive,
    };
    socket.vendorProfile = vendorProfile;
    socket.data.userId = String(user._id);
    socket.data.role = user.role;
    socket.data.vendorId = vendorProfile?._id ? String(vendorProfile._id) : null;

    return next();
  } catch {
    return next(new Error("UNAUTHORIZED: Unable to verify socket authentication."));
  }
}
