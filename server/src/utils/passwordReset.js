import crypto from "node:crypto";

export function generatePasswordResetTokenPair() {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashResetToken(rawToken = "") {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

/**
 * Placeholder email adapter for academic/local development.
 * Never logs raw reset tokens to console or server output, and honestly reports
 * that external email transport is not configured yet.
 */
export async function dispatchPasswordResetNotice({ email, expiresAt }) {
  return {
    delivered: false,
    mode: "placeholder_no_smtp_configured",
    recipientMasked: String(email).replace(/(^.).+(@.+$)/, "$1***$2"),
    expiresAt,
  };
}
