import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function parseDurationToMs(duration = env.JWT_EXPIRES_IN) {
  const match = String(duration).trim().match(/^(\d+)([smhd])$/i);
  if (!match) return SEVEN_DAYS_MS;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] || SEVEN_DAYS_MS);
}

export function signAuthToken({ userId, role }) {
  return jwt.sign(
    { sub: String(userId), role },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
      issuer: "vendorsphere-api",
      audience: "vendorsphere-client",
    }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.JWT_SECRET, {
    issuer: "vendorsphere-api",
    audience: "vendorsphere-client",
  });
}

export function getAuthCookieOptions(nodeEnv = env.NODE_ENV) {
  const isProd = nodeEnv === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function getCsrfCookieOptions() {
  const isProd = env.NODE_ENV === "production";
  return {
    httpOnly: false, // Intentionally readable by same-site client scripts to mirror in X-CSRF-Token header
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  };
}

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString("hex");
}

export function issueSessionCookies(res, { userId, role }) {
  const token = signAuthToken({ userId, role });
  const csrfToken = generateCsrfToken();

  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  res.cookie(env.CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  return csrfToken;
}

export function clearSessionCookies(res) {
  const isProd = env.NODE_ENV === "production";
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
  });
  res.clearCookie(env.CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isProd,
    sameSite: "lax",
    path: "/",
  });
}
