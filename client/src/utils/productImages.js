export const PRODUCT_FALLBACK_IMAGE = "/images/products/product-fallback.svg";

/**
 * Resolves local public product assets, backend /uploads paths, blob previews, and remote URLs.
 */
export function resolveProductImageUrl(rawPath) {
  if (!rawPath || typeof rawPath !== "string") return PRODUCT_FALLBACK_IMAGE;
  const trimmed = rawPath.trim();
  if (!trimmed) return PRODUCT_FALLBACK_IMAGE;

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("/images/")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/uploads/")) {
    const apiBase = import.meta.env?.VITE_API_URL || "http://localhost:5000/api/v1";
    const backendOrigin = apiBase.replace(/\/api\/v1\/?$/, "");
    return `${backendOrigin}${trimmed}`;
  }

  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

/**
 * Returns an ordered gallery array of resolved image URLs for a product.
 */
export function getProductImageGallery(product) {
  if (!product) return [PRODUCT_FALLBACK_IMAGE];

  const gallery = [];

  if (Array.isArray(product.images)) {
    product.images.forEach((entry) => {
      const candidate = typeof entry === "string" ? entry : entry?.url;
      const resolved = resolveProductImageUrl(candidate);
      if (resolved && resolved !== PRODUCT_FALLBACK_IMAGE && !gallery.includes(resolved)) {
        gallery.push(resolved);
      }
    });
  }

  if (product.image) {
    const primary = resolveProductImageUrl(product.image);
    if (primary && primary !== PRODUCT_FALLBACK_IMAGE && !gallery.includes(primary)) {
      gallery.unshift(primary);
    }
  }

  return gallery.length > 0 ? gallery : [PRODUCT_FALLBACK_IMAGE];
}

/**
 * Returns the primary resolved image URL for a product.
 */
export function getPrimaryProductImage(product) {
  return getProductImageGallery(product)[0] || PRODUCT_FALLBACK_IMAGE;
}
