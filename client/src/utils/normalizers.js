/**
 * Normalizes MongoDB Product, VendorProfile, and Category payloads from /api/v1
 * so all UI cards, galleries, tables, and preview CartContext share one predictable shape.
 */
export function normalizeProduct(raw) {
  if (!raw || typeof raw !== "object") return null;

  const id = String(raw._id || raw.id || "");
  const categoryObj =
    raw.categoryId && typeof raw.categoryId === "object" ? raw.categoryId : null;
  const vendorObj =
    raw.vendorId && typeof raw.vendorId === "object" ? raw.vendorId : null;

  const mediaGallery = Array.isArray(raw.mediaGallery) ? raw.mediaGallery : [];
  const orderedImages = Array.isArray(raw.images) ? raw.images.filter(Boolean) : [];
  const primaryImage =
    raw.primaryImage ||
    mediaGallery.find((m) => m.isPrimary)?.url ||
    orderedImages[0] ||
    mediaGallery[0]?.url ||
    null;

  const mergedImages =
    orderedImages.length > 0
      ? orderedImages
      : [
          ...(primaryImage ? [primaryImage] : []),
          ...mediaGallery.map((m) => m.url).filter((u) => u && u !== primaryImage),
        ];

  const stock = Number.isInteger(raw.stock) ? raw.stock : Number(raw.stock || 0);
  const lowStockThreshold = Number.isInteger(raw.lowStockThreshold)
    ? raw.lowStockThreshold
    : 5;
  const stockState =
    raw.stockState ||
    (stock <= 0 ? "Out of Stock" : stock <= lowStockThreshold ? "Low Stock" : "In Stock");

  return {
    id,
    _id: id,
    productName: raw.productName || "Untitled Product",
    slug: raw.slug || "",
    sku: raw.sku || "",
    categoryId: categoryObj ? String(categoryObj._id || categoryObj.id || "") : String(raw.categoryId || ""),
    category: categoryObj?.name || raw.category || "Uncategorized",
    categorySlug: categoryObj?.slug || "",
    vendorId: vendorObj ? String(vendorObj._id || vendorObj.id || "") : String(raw.vendorId || ""),
    vendorName: vendorObj?.businessName || raw.vendorName || "Verified Vendor",
    vendorSlug: vendorObj?.slug || "",
    vendorApprovalStatus: vendorObj?.approvalStatus || "Approved",
    shortDescription: raw.shortDescription || "",
    description: raw.description || "",
    pricePaise: Number(raw.pricePaise || 0),
    compareAtPricePaise:
      raw.compareAtPricePaise != null ? Number(raw.compareAtPricePaise) : null,
    stock,
    lowStockThreshold,
    stockState,
    salesCount: Number(raw.salesCount || 0),
    rating: Number(raw.averageRating ?? raw.rating ?? 0),
    reviewCount: Number(raw.reviewCount ?? 0),
    images: mergedImages,
    primaryImage,
    mediaGallery,
    specifications: Array.isArray(raw.specifications) ? raw.specifications : [],
    productStatus: raw.productStatus || (raw.isActive === false ? "Archived" : "Active"),
    approvalStatus: raw.approvalStatus || "Pending",
    rejectionReason: raw.rejectionReason || null,
    isFeatured: Boolean(raw.isFeatured),
    isActive: raw.isActive !== false,
    inventoryHistory: Array.isArray(raw.inventoryHistory) ? raw.inventoryHistory : [],
    moderationHistory: Array.isArray(raw.moderationHistory) ? raw.moderationHistory : [],
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

export function normalizeVendor(raw) {
  if (!raw || typeof raw !== "object") return null;

  const id = String(raw._id || raw.id || "");
  const city = raw.businessAddress?.city?.trim();
  const state = raw.businessAddress?.state?.trim();
  const location = [city, state].filter(Boolean).join(", ") || raw.location || "India";

  return {
    id,
    _id: id,
    businessName: raw.businessName || "Vendor Store",
    slug: raw.slug || "",
    category: raw.category || "General",
    description: raw.description || "Verified VendorSphere independent business.",
    approvalStatus: raw.approvalStatus || "Approved",
    location,
    logo: raw.logo || null,
    createdAt: raw.createdAt || null,
  };
}

export function normalizeCategory(raw) {
  if (!raw || typeof raw !== "object") return null;

  const id = String(raw._id || raw.id || "");
  return {
    id,
    _id: id,
    name: raw.name || "Category",
    slug: raw.slug || "",
    description: raw.description || "",
    image: raw.image || null,
    isActive: raw.isActive !== false,
    productCount: Number(raw.productCount ?? 0),
    approvedProductCount: Number(raw.approvedProductCount ?? 0),
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}
