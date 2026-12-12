import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { ApiError } from "./ApiError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PRIVATE_VERIFICATION_DIR = path.resolve(
  __dirname,
  "../../uploads/verification"
);

export const PUBLIC_PRODUCT_UPLOADS_DIR = path.resolve(
  __dirname,
  "../../uploads/products"
);

export const MAX_VERIFICATION_DOC_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_PRODUCT_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB per image

const BLOCKED_EXECUTABLE_EXTENSIONS = new Set([
  ".exe",
  ".msi",
  ".bat",
  ".cmd",
  ".sh",
  ".ps1",
  ".js",
  ".mjs",
  ".cjs",
  ".html",
  ".htm",
  ".svg",
  ".dll",
  ".php",
]);

/**
 * Inspects actual binary magic bytes rather than trusting client-provided Content-Type
 * headers or filename extensions alone.
 */
export function detectVerifiedFileSignature(buffer, originalName = "") {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return null;
  }

  const ext = path.extname(String(originalName)).toLowerCase();
  if (BLOCKED_EXECUTABLE_EXTENSIONS.has(ext)) {
    return null;
  }

  // Reject Windows PE ("MZ") and Linux ELF executables regardless of spoofed filename
  if (buffer[0] === 0x4d && buffer[1] === 0x5a) return null;
  if (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    return null;
  }

  // %PDF-
  if (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    if (ext && ext !== ".pdf") return null;
    return { extension: "pdf", mimeType: "application/pdf" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    if (ext && ext !== ".png") return null;
    return { extension: "png", mimeType: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    if (ext && ext !== ".jpg" && ext !== ".jpeg") return null;
    return { extension: "jpg", mimeType: "image/jpeg" };
  }

  return null;
}

/**
 * Storage adapter saving private verification documents outside public static folders.
 * Designed so production cloud adapters (S3/Azure Blob/GCS) can swap cleanly here.
 */
export async function savePrivateVerificationFile({
  vendorId,
  buffer,
  originalName = "document.pdf",
}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Verification document file cannot be empty.");
  }

  if (buffer.length > MAX_VERIFICATION_DOC_BYTES) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Verification document exceeds the maximum allowed size of ${MAX_VERIFICATION_DOC_BYTES / (1024 * 1024)} MB.`
    );
  }

  const verified = detectVerifiedFileSignature(buffer, originalName);
  if (!verified) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Invalid or unsupported verification file. Only authentic PDF, PNG, or JPG/JPEG files are permitted."
    );
  }

  await fs.mkdir(PRIVATE_VERIFICATION_DIR, { recursive: true });

  const randomHex = crypto.randomBytes(12).toString("hex");
  const safeFileName = `verif-${String(vendorId)}-${Date.now()}-${randomHex}.${verified.extension}`;
  const resolvedDest = path.resolve(PRIVATE_VERIFICATION_DIR, safeFileName);

  // Path traversal safeguard ensuring writes never escape PRIVATE_VERIFICATION_DIR
  if (!resolvedDest.startsWith(PRIVATE_VERIFICATION_DIR)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Unsafe file storage path.");
  }

  await fs.writeFile(resolvedDest, buffer);
  const checksum = crypto.createHash("sha256").update(buffer).digest("hex");

  return {
    storageProvider: "local",
    storageKey: safeFileName,
    fileName: safeFileName,
    originalName: path.basename(String(originalName)).slice(0, 120),
    mimeType: verified.mimeType,
    sizeBytes: buffer.length,
    checksum,
  };
}

export async function readPrivateVerificationFile(storageKey) {
  const safeKey = path.basename(String(storageKey || ""));
  const resolvedTarget = path.resolve(PRIVATE_VERIFICATION_DIR, safeKey);

  if (!safeKey || !resolvedTarget.startsWith(PRIVATE_VERIFICATION_DIR)) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Verification document file not found.");
  }

  try {
    return await fs.readFile(resolvedTarget);
  } catch {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Verification document file not found on storage.");
  }
}

/**
 * Production cloud storage interface placeholder (configured via env credentials in deployment).
 */
export function getCloudStorageAdapterStatus() {
  return {
    activeProvider: "local",
    cloudConfigured: false,
    supportedTargets: ["aws-s3", "azure-blob", "gcs"],
  };
}

/**
 * Inspects binary magic signatures strictly for JPEG, PNG, and WebP product photos.
 */
export function detectVerifiedProductImageSignature(buffer, originalName = "") {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  const ext = path.extname(String(originalName)).toLowerCase();
  if (BLOCKED_EXECUTABLE_EXTENSIONS.has(ext)) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    if (ext && ext !== ".png") return null;
    return { extension: "png", mimeType: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    if (ext && ext !== ".jpg" && ext !== ".jpeg") return null;
    return { extension: "jpg", mimeType: "image/jpeg" };
  }

  // WebP: "RIFF" (0..3) + "WEBP" (8..11)
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    if (ext && ext !== ".webp") return null;
    return { extension: "webp", mimeType: "image/webp" };
  }

  return null;
}

export async function savePublicProductImageFile({
  productId,
  buffer,
  originalName = "product.jpg",
}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Uploaded image file cannot be empty.");
  }

  if (buffer.length > MAX_PRODUCT_IMAGE_BYTES) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Product image exceeds the ${MAX_PRODUCT_IMAGE_BYTES / (1024 * 1024)} MB maximum limit.`
    );
  }

  const verified = detectVerifiedProductImageSignature(buffer, originalName);
  if (!verified) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Invalid image file. Only authentic JPEG, PNG, and WebP images are permitted."
    );
  }

  await fs.mkdir(PUBLIC_PRODUCT_UPLOADS_DIR, { recursive: true });

  const randomHex = crypto.randomBytes(10).toString("hex");
  const safeFileName = `prod-${String(productId)}-${Date.now()}-${randomHex}.${verified.extension}`;
  const resolvedDest = path.resolve(PUBLIC_PRODUCT_UPLOADS_DIR, safeFileName);

  if (!resolvedDest.startsWith(PUBLIC_PRODUCT_UPLOADS_DIR)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Unsafe product image path.");
  }

  await fs.writeFile(resolvedDest, buffer);

  return {
    storageProvider: "local",
    storageKey: safeFileName,
    url: `/uploads/products/${safeFileName}`,
    originalName: path.basename(String(originalName)).slice(0, 120),
    mimeType: verified.mimeType,
    sizeBytes: buffer.length,
  };
}

export async function deletePublicProductImageFile(storageKey) {
  if (!storageKey) return;
  const safeKey = path.basename(String(storageKey));
  const resolvedTarget = path.resolve(PUBLIC_PRODUCT_UPLOADS_DIR, safeKey);
  if (!safeKey || !resolvedTarget.startsWith(PUBLIC_PRODUCT_UPLOADS_DIR)) return;
  await fs.unlink(resolvedTarget).catch(() => null);
}
