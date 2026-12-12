import crypto from "node:crypto";
import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Category } from "../models/Category.model.js";
import { Product } from "../models/Product.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { Wishlist } from "../models/Wishlist.model.js";
import { recordActivityLog } from "./audit.service.js";
import { createPersistentNotification, notifyActiveAdmins } from "./notification.service.js";
import { getVendorRoom, SOCKET_SERVER_EVENTS } from "../sockets/socketEvents.js";
import { ApiError } from "../utils/ApiError.js";
import { toSlug } from "../utils/slug.js";
import {
  deletePublicProductImageFile,
  savePublicProductImageFile,
} from "../utils/storageAdapter.js";

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "product") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

async function generateUniqueProductSlug(name, excludeProductId = null) {
  const baseSlug = toSlug(name) || `product-${Date.now()}`;
  const query = excludeProductId
    ? { slug: baseSlug, _id: { $ne: excludeProductId } }
    : { slug: baseSlug };
  const exists = await Product.exists(query);
  if (!exists) return baseSlug;
  return `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;
}

function buildStockStateFilter(stockState) {
  if (stockState === "out_of_stock") {
    return { stock: 0 };
  }
  if (stockState === "low_stock") {
    return {
      stock: { $gt: 0 },
      $expr: { $lte: ["$stock", "$lowStockThreshold"] },
    };
  }
  if (stockState === "in_stock") {
    return { stock: { $gt: 0 } };
  }
  return null;
}

async function resolveCategoryIdFilter(categoryParam) {
  if (!categoryParam || categoryParam === "all") return null;
  if (mongoose.isValidObjectId(categoryParam)) {
    return new mongoose.Types.ObjectId(categoryParam);
  }
  const catDoc = await Category.findOne({
    $or: [
      { slug: toSlug(categoryParam) },
      { name: new RegExp(`^${escapeRegex(categoryParam)}$`, "i") },
    ],
  })
    .select("_id")
    .lean();
  return catDoc ? catDoc._id : false;
}

/**
 * Verifies ownership for Approved Vendors or bypass permission for Admins.
 * Executed prior to upload middleware on multipart routes so unauthorized callers fail fast with 403.
 */
export async function verifyProductOwnershipOrAdmin(productId, user, vendorProfile = null) {
  assertValidObjectId(productId, "product");
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  if (user?.role === "admin") {
    return product;
  }

  if (user?.role === "vendor") {
    if (!vendorProfile || vendorProfile.approvalStatus !== "Approved" || !vendorProfile.isActive) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        "Only Approved active vendors can modify products."
      );
    }
    if (String(product.vendorId) !== String(vendorProfile._id)) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        "Ownership check failed: you may only modify your own products."
      );
    }
    return product;
  }

  throw new ApiError(HTTP_STATUS.FORBIDDEN, "Access denied.");
}

function attachComputedProductFields(product) {
  if (!product || typeof product !== "object") return product;
  const stock = Number.isInteger(product.stock) ? product.stock : Number(product.stock || 0);
  const threshold = Number.isInteger(product.lowStockThreshold)
    ? product.lowStockThreshold
    : 5;
  const stockState =
    stock <= 0 ? "Out of Stock" : stock <= threshold ? "Low Stock" : "In Stock";
  const priceRupees =
    typeof product.pricePaise === "number"
      ? Number((product.pricePaise / 100).toFixed(2))
      : 0;
  const primaryImage =
    product.primaryImage ||
    product.mediaGallery?.find((m) => m.isPrimary)?.url ||
    product.images?.[0] ||
    product.mediaGallery?.[0]?.url ||
    null;

  return {
    ...product,
    primaryImage,
    stockState,
    priceRupees,
    productStatus: product.productStatus || (product.isActive === false ? "Archived" : "Active"),
  };
}

async function populateProductById(productId) {
  const doc = await Product.findById(productId)
    .populate("categoryId", "name slug description isActive")
    .populate("vendorId", "businessName slug description approvalStatus")
    .lean();
  return attachComputedProductFields(doc);
}

/**
 * Queries public marketplace products from MongoDB with filters, search, sorting, and pagination.
 * Strictly surfaces only Active + Approved products owned by Approved + active vendors.
 */
export async function listProducts(query = {}) {
  const {
    search,
    vendorSearch,
    category,
    vendorId,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    sort = "newest",
    page = 1,
    limit = 12,
  } = query;

  const vendorMatch = { approvalStatus: "Approved", isActive: true };
  if (vendorSearch) {
    vendorMatch.businessName = new RegExp(escapeRegex(vendorSearch), "i");
  }
  const approvedVendors = await VendorProfile.find(vendorMatch).select("_id").lean();
  const approvedVendorIds = approvedVendors.map((v) => v._id);

  if (approvedVendorIds.length === 0) {
    return {
      products: [],
      pagination: { total: 0, page, limit, totalPages: 1 },
    };
  }

  const filter = {
    isActive: true,
    approvalStatus: "Approved",
    productStatus: { $nin: ["Draft", "Archived"] },
    vendorId: { $in: approvedVendorIds },
  };

  if (vendorId) {
    assertValidObjectId(vendorId, "vendor");
    const requestedApproved = approvedVendorIds.some((id) => String(id) === String(vendorId));
    if (!requestedApproved) {
      return {
        products: [],
        pagination: { total: 0, page, limit, totalPages: 1 },
      };
    }
    filter.vendorId = new mongoose.Types.ObjectId(vendorId);
  }

  const resolvedCatId = await resolveCategoryIdFilter(category);
  if (resolvedCatId === false) {
    return {
      products: [],
      pagination: { total: 0, page, limit, totalPages: 1 },
    };
  }
  if (resolvedCatId) {
    filter.categoryId = resolvedCatId;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePaise = {};
    if (minPrice !== undefined) filter.pricePaise.$gte = minPrice;
    if (maxPrice !== undefined) filter.pricePaise.$lte = maxPrice;
  }

  if (minRating !== undefined) {
    filter.averageRating = { $gte: minRating };
  }

  if (inStock === "true") {
    filter.stock = { $gt: 0 };
  } else if (inStock === "false") {
    filter.stock = 0;
  }

  if (featured === "true") {
    filter.isFeatured = true;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    const matchingVendors = await VendorProfile.find({
      _id: { $in: approvedVendorIds },
      businessName: safeRegex,
    })
      .select("_id")
      .lean();
    const matchingVendorIds = matchingVendors.map((v) => v._id);

    // Public search matches product names, descriptions, and vendor store names (SKU search is Vendor/Admin only)
    filter.$or = [
      { productName: safeRegex },
      { shortDescription: safeRegex },
      { description: safeRegex },
      ...(matchingVendorIds.length > 0 ? [{ vendorId: { $in: matchingVendorIds } }] : []),
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { pricePaise: 1 },
    price_desc: { pricePaise: -1 },
    popularity: { salesCount: -1, averageRating: -1 },
    rating_desc: { averageRating: -1, reviewCount: -1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate("vendorId", "businessName slug approvalStatus")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products: products.map(attachComputedProductFields),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getProductById(id) {
  assertValidObjectId(id, "product");
  const product = await Product.findOne({
    _id: id,
    isActive: true,
    approvalStatus: "Approved",
    productStatus: { $nin: ["Draft", "Archived"] },
  })
    .populate("categoryId", "name slug description")
    .populate("vendorId", "businessName slug description approvalStatus isActive")
    .lean();

  if (!product || product.vendorId?.approvalStatus !== "Approved" || !product.vendorId?.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  const approvedVendors = await VendorProfile.find({
    approvalStatus: "Approved",
    isActive: true,
  })
    .select("_id")
    .lean();
  const approvedVendorIds = approvedVendors.map((v) => v._id);

  const relatedRaw =
    approvedVendorIds.length > 0 && product.categoryId?._id
      ? await Product.find({
          _id: { $ne: product._id },
          categoryId: product.categoryId._id,
          vendorId: { $in: approvedVendorIds },
          isActive: true,
          approvalStatus: "Approved",
          productStatus: { $nin: ["Draft", "Archived"] },
        })
          .populate("categoryId", "name slug")
          .populate("vendorId", "businessName slug approvalStatus")
          .sort({ salesCount: -1, averageRating: -1, createdAt: -1 })
          .limit(4)
          .lean()
      : [];

  return {
    product: attachComputedProductFields(product),
    relatedProducts: relatedRaw.map(attachComputedProductFields),
  };
}

export async function getProductBySlug(slug) {
  const product = await Product.findOne({
    slug: String(slug).toLowerCase(),
    isActive: true,
    approvalStatus: "Approved",
    productStatus: { $nin: ["Draft", "Archived"] },
  })
    .populate("categoryId", "name slug description")
    .populate("vendorId", "businessName slug description approvalStatus isActive")
    .lean();

  if (!product || product.vendorId?.approvalStatus !== "Approved" || !product.vendorId?.isActive) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  return { product: attachComputedProductFields(product) };
}

/**
 * Reusable Phase 5 DB operations preserved for direct service tests.
 */
export async function createProductRecord(vendorId, payload) {
  assertValidObjectId(vendorId, "vendor");
  assertValidObjectId(payload.categoryId, "category");

  const [vendor, category] = await Promise.all([
    VendorProfile.findById(vendorId).lean(),
    Category.findById(payload.categoryId).lean(),
  ]);

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor profile not found.");
  }
  if (vendor.approvalStatus !== "Approved") {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Only Approved vendors can create marketplace products."
    );
  }
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Referenced category does not exist.");
  }

  const slug = await generateUniqueProductSlug(payload.productName);
  const product = await Product.create({
    ...payload,
    vendorId,
    slug,
  });

  return { product };
}

export async function updateProductRecord(productId, vendorId, payload) {
  assertValidObjectId(productId, "product");
  assertValidObjectId(vendorId, "vendor");

  if (payload.categoryId) {
    assertValidObjectId(payload.categoryId, "category");
    const catExists = await Category.exists({ _id: payload.categoryId });
    if (!catExists) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, "Referenced category does not exist.");
    }
  }

  const updateFields = { ...payload };
  if (payload.productName) {
    updateFields.slug = await generateUniqueProductSlug(payload.productName, productId);
  }

  const product = await Product.findOneAndUpdate(
    { _id: productId, vendorId },
    updateFields,
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found for this vendor.");
  }

  return { product };
}

export async function deleteProductRecord(productId, vendorId) {
  assertValidObjectId(productId, "product");
  assertValidObjectId(vendorId, "vendor");

  const deleted = await Product.findOneAndDelete({ _id: productId, vendorId }).lean();
  if (!deleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found for this vendor.");
  }

  return { deletedProductId: deleted._id };
}

/**
 * Lists all products owned strictly by the authenticated Approved vendor.
 */
export async function listMyProducts(vendorId, query = {}) {
  assertValidObjectId(vendorId, "vendor");
  const {
    search,
    category,
    approvalStatus,
    productStatus,
    stockState,
    sort = "newest",
    page = 1,
    limit = 12,
  } = query;

  const filter = { vendorId };

  if (approvalStatus && approvalStatus !== "all") {
    filter.approvalStatus = approvalStatus;
  }
  if (productStatus && productStatus !== "all") {
    filter.productStatus = productStatus;
  }

  const resolvedCatId = await resolveCategoryIdFilter(category);
  if (resolvedCatId === false) {
    return {
      products: [],
      pagination: { total: 0, page, limit, totalPages: 1 },
    };
  }
  if (resolvedCatId) {
    filter.categoryId = resolvedCatId;
  }

  const stockClause = buildStockStateFilter(stockState);
  if (stockClause) {
    Object.assign(filter, stockClause);
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { productName: safeRegex },
      { sku: safeRegex },
      { shortDescription: safeRegex },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { pricePaise: 1 },
    price_desc: { pricePaise: -1 },
    stock_asc: { stock: 1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate("vendorId", "businessName slug approvalStatus")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products: products.map(attachComputedProductFields),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Admin moderation listing of all marketplace products across vendors and statuses.
 */
export async function listAdminProducts(query = {}) {
  const {
    search,
    vendorId,
    category,
    approvalStatus,
    productStatus,
    stockState,
    featured,
    sort = "newest",
    page = 1,
    limit = 12,
  } = query;

  const filter = {};

  if (vendorId && vendorId !== "all") {
    assertValidObjectId(vendorId, "vendor");
    filter.vendorId = new mongoose.Types.ObjectId(vendorId);
  }
  if (approvalStatus && approvalStatus !== "all") {
    filter.approvalStatus = approvalStatus;
  }
  if (productStatus && productStatus !== "all") {
    filter.productStatus = productStatus;
  }
  if (featured === "true") {
    filter.isFeatured = true;
  } else if (featured === "false") {
    filter.isFeatured = false;
  }

  const resolvedCatId = await resolveCategoryIdFilter(category);
  if (resolvedCatId === false) {
    return {
      products: [],
      counts: { total: 0, pending: 0, approved: 0, rejected: 0, suspended: 0, lowStock: 0 },
      pagination: { total: 0, page, limit, totalPages: 1 },
    };
  }
  if (resolvedCatId) {
    filter.categoryId = resolvedCatId;
  }

  const stockClause = buildStockStateFilter(stockState);
  if (stockClause) {
    Object.assign(filter, stockClause);
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    const matchingVendors = await VendorProfile.find({ businessName: safeRegex })
      .select("_id")
      .lean();
    const matchingVendorIds = matchingVendors.map((v) => v._id);
    filter.$or = [
      { productName: safeRegex },
      { sku: safeRegex },
      { shortDescription: safeRegex },
      ...(matchingVendorIds.length > 0 ? [{ vendorId: { $in: matchingVendorIds } }] : []),
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    price_asc: { pricePaise: 1 },
    price_desc: { pricePaise: -1 },
    stock_asc: { stock: 1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;
  const skip = (page - 1) * limit;

  const [
    products,
    total,
    totalAll,
    pendingCount,
    approvedCount,
    rejectedCount,
    suspendedCount,
    lowStockCount,
  ] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug")
      .populate("vendorId", "businessName slug approvalStatus")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.countDocuments(),
    Product.countDocuments({ approvalStatus: "Pending" }),
    Product.countDocuments({ approvalStatus: "Approved" }),
    Product.countDocuments({ approvalStatus: "Rejected" }),
    Product.countDocuments({ approvalStatus: "Suspended" }),
    Product.countDocuments({ $expr: { $lte: ["$stock", "$lowStockThreshold"] } }),
  ]);

  return {
    products: products.map(attachComputedProductFields),
    counts: {
      total: totalAll,
      pending: pendingCount,
      approved: approvedCount,
      rejected: rejectedCount,
      suspended: suspendedCount,
      lowStock: lowStockCount,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Approved Vendor creates a product; always starts in Pending approval moderation state.
 */
export async function createProduct(vendorId, payload, actorUser = null) {
  assertValidObjectId(vendorId, "vendor");
  assertValidObjectId(payload.categoryId, "category");

  const [vendor, category] = await Promise.all([
    VendorProfile.findById(vendorId).lean(),
    Category.findById(payload.categoryId).lean(),
  ]);

  if (!vendor) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor profile not found.");
  }
  if (vendor.approvalStatus !== "Approved" || !vendor.isActive) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Only Approved active vendors can create marketplace products."
    );
  }
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Referenced category does not exist.");
  }
  if (!category.isActive) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Category "${category.name}" is currently inactive.`
    );
  }

  let normalizedSku = payload.sku ? String(payload.sku).trim().toUpperCase() : undefined;
  if (normalizedSku) {
    const skuConflict = await Product.exists({ sku: normalizedSku });
    if (skuConflict) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `A product with SKU "${normalizedSku}" already exists.`
      );
    }
  }

  const slug = await generateUniqueProductSlug(payload.productName);
  const initialImages = Array.isArray(payload.images) ? payload.images.slice(0, 5) : [];

  const created = await Product.create({
    vendorId,
    categoryId: category._id,
    productName: payload.productName,
    slug,
    ...(normalizedSku ? { sku: normalizedSku } : {}),
    shortDescription: payload.shortDescription || payload.description.slice(0, 140),
    description: payload.description,
    pricePaise: payload.pricePaise,
    compareAtPricePaise: payload.compareAtPricePaise ?? null,
    stock: payload.stock,
    lowStockThreshold: payload.lowStockThreshold ?? 5,
    images: initialImages,
    specifications: payload.specifications || [],
    productStatus: payload.productStatus || "Active",
    // Enforce server-controlled moderation defaults (never trust client approvalStatus/isFeatured)
    approvalStatus: "Pending",
    rejectionReason: null,
    isFeatured: false,
    inventoryHistory: [
      {
        previousStock: 0,
        newStock: payload.stock,
        delta: payload.stock,
        reason: "Initial inventory upon product creation",
        updatedBy: actorUser?._id || null,
        changedAt: new Date(),
      },
    ],
    moderationHistory: [
      {
        fromStatus: null,
        toStatus: "Pending",
        changedBy: actorUser?._id || null,
        remark: "Submitted for marketplace product approval.",
        changedAt: new Date(),
      },
    ],
  });

  if (actorUser?._id) {
    await recordActivityLog({
      userId: actorUser._id,
      action: "PRODUCT_CREATED",
      entityType: "Product",
      entityId: created._id,
      description: `Vendor "${vendor.businessName}" submitted product "${created.productName}" (Pending review).`,
      metadata: { sku: created.sku, categoryId: String(category._id), pricePaise: created.pricePaise },
    });

    await notifyActiveAdmins({
      title: "New product awaiting review",
      message: `${vendor.businessName} submitted "${created.productName}" (SKU: ${created.sku}) for approval.`,
      type: "system",
    });
  }

  const product = await populateProductById(created._id);
  return { product };
}

/**
 * Approved Vendor updates their own product; supports resubmitting Rejected products back to Pending.
 */
export async function updateProduct(productId, vendorId, payload, actorUser = null) {
  assertValidObjectId(productId, "product");
  assertValidObjectId(vendorId, "vendor");

  const existing = await Product.findById(productId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }
  if (String(existing.vendorId) !== String(vendorId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only modify your own products."
    );
  }

  if (payload.categoryId) {
    assertValidObjectId(payload.categoryId, "category");
    const catDoc = await Category.findById(payload.categoryId).lean();
    if (!catDoc) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, "Referenced category does not exist.");
    }
    if (!catDoc.isActive) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Category "${catDoc.name}" is inactive.`);
    }
    existing.categoryId = catDoc._id;
  }

  if (payload.sku !== undefined) {
    const normalizedSku = String(payload.sku).trim().toUpperCase();
    const skuConflict = await Product.exists({
      _id: { $ne: existing._id },
      sku: normalizedSku,
    });
    if (skuConflict) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `Another product already uses SKU "${normalizedSku}".`
      );
    }
    existing.sku = normalizedSku;
  }

  if (payload.productName !== undefined) {
    existing.productName = payload.productName;
    existing.slug = await generateUniqueProductSlug(payload.productName, existing._id);
  }
  if (payload.shortDescription !== undefined) {
    existing.shortDescription = payload.shortDescription;
  }
  if (payload.description !== undefined) {
    existing.description = payload.description;
  }
  if (payload.pricePaise !== undefined) {
    existing.pricePaise = payload.pricePaise;
  }
  if (payload.compareAtPricePaise !== undefined) {
    existing.compareAtPricePaise = payload.compareAtPricePaise;
  }
  if (
    existing.compareAtPricePaise !== null &&
    existing.compareAtPricePaise !== undefined &&
    existing.compareAtPricePaise < existing.pricePaise
  ) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Compare-at price must be greater than or equal to selling price."
    );
  }

  if (payload.stock !== undefined) {
    if (!Number.isInteger(payload.stock) || payload.stock < 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Stock cannot be negative.");
    }
    if (payload.stock !== existing.stock) {
      existing.inventoryHistory.push({
        previousStock: existing.stock,
        newStock: payload.stock,
        delta: payload.stock - existing.stock,
        reason: "Updated via product edit form",
        updatedBy: actorUser?._id || null,
        changedAt: new Date(),
      });
      existing.stock = payload.stock;
    }
  }

  if (payload.lowStockThreshold !== undefined) {
    existing.lowStockThreshold = payload.lowStockThreshold;
  }
  if (payload.specifications !== undefined) {
    existing.specifications = payload.specifications;
  }
  if (payload.productStatus !== undefined) {
    existing.productStatus = payload.productStatus;
  }
  if (Array.isArray(payload.images)) {
    existing.mediaGallery = payload.images.slice(0, 5).map((url, idx) => ({
      url,
      storageProvider: url.startsWith("/uploads/")
        ? "local"
        : url.startsWith("/images/")
        ? "static"
        : "external",
      isPrimary: idx === 0,
    }));
    existing.images = payload.images.slice(0, 5);
  }

  // If product was Rejected and vendor updates or explicitly resubmits, queue back into Pending
  const substantiveEdit =
    payload.resubmit ||
    payload.productName !== undefined ||
    payload.description !== undefined ||
    payload.shortDescription !== undefined ||
    payload.pricePaise !== undefined ||
    payload.categoryId !== undefined;

  if (existing.approvalStatus === "Rejected" && substantiveEdit) {
    existing.approvalStatus = "Pending";
    existing.rejectionReason = null;
    existing.moderationHistory.push({
      fromStatus: "Rejected",
      toStatus: "Pending",
      changedBy: actorUser?._id || null,
      remark: "Vendor updated details and resubmitted product for admin review.",
      changedAt: new Date(),
    });
  }

  await existing.save();

  if (actorUser?._id) {
    await recordActivityLog({
      userId: actorUser._id,
      action: "PRODUCT_UPDATED",
      entityType: "Product",
      entityId: existing._id,
      description: `Updated product "${existing.productName}".`,
      metadata: {
        updatedFields: Object.keys(payload),
        approvalStatus: existing.approvalStatus,
      },
    });
  }

  const product = await populateProductById(existing._id);
  return { product };
}

/**
 * Explicit stock update endpoint enforcing non-negative stock & recording inventory history.
 */
export async function updateProductStock(productId, actorUser, vendorProfile, payload) {
  const existing = await verifyProductOwnershipOrAdmin(productId, actorUser, vendorProfile);

  if (!Number.isInteger(payload.stock) || payload.stock < 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Stock cannot be negative.");
  }

  const previousStock = existing.stock;
  const delta = payload.stock - previousStock;

  existing.stock = payload.stock;
  if (payload.lowStockThreshold !== undefined) {
    existing.lowStockThreshold = payload.lowStockThreshold;
  }

  existing.inventoryHistory.push({
    previousStock,
    newStock: payload.stock,
    delta,
    reason: payload.reason || "Inventory stock adjustment",
    updatedBy: actorUser._id,
    changedAt: new Date(),
  });

  await existing.save();

  await recordActivityLog({
    userId: actorUser._id,
    action: "PRODUCT_STOCK_UPDATED",
    entityType: "Product",
    entityId: existing._id,
    description: `Updated stock for "${existing.productName}" from ${previousStock} to ${payload.stock}.`,
    metadata: { previousStock, newStock: payload.stock, delta },
  });

  const threshold = Number.isInteger(existing.lowStockThreshold) ? existing.lowStockThreshold : 5;
  if (payload.stock <= threshold) {
    const ownerProfile =
      vendorProfile || (await VendorProfile.findById(existing.vendorId).select("userId").lean());
    if (ownerProfile?.userId) {
      await createPersistentNotification({
        userId: ownerProfile.userId,
        title: payload.stock === 0 ? "Product out of stock" : "Product stock running low",
        message: `"${existing.productName}" (SKU: ${existing.sku}) stock is ${payload.stock} unit(s) (threshold: ${threshold}).`,
        type: "inventory",
        relatedEntityType: "Product",
        relatedEntityId: existing._id,
        metadata: { stock: payload.stock, lowStockThreshold: threshold, sku: existing.sku },
        socketEvent: SOCKET_SERVER_EVENTS.PRODUCT_STOCK_LOW,
        extraRooms: [getVendorRoom(existing.vendorId)],
        eventPayload: { productId: String(existing._id), stock: payload.stock },
      });
    }
  }

  if (
    previousStock === 0 &&
    payload.stock > 0 &&
    existing.approvalStatus === "Approved" &&
    existing.productStatus === "Active"
  ) {
    const wishlists = await Wishlist.find({ products: existing._id }).select("customerId").lean();
    for (const wl of wishlists) {
      await createPersistentNotification({
        userId: wl.customerId,
        title: "Wishlist item back in stock",
        message: `"${existing.productName}" from your wishlist is back in stock (${payload.stock} available).`,
        type: "inventory",
        relatedEntityType: "Product",
        relatedEntityId: existing._id,
        metadata: { productId: String(existing._id), stock: payload.stock },
      });
    }
  }

  const product = await populateProductById(existing._id);
  return { product };
}

/**
 * Admin moderation endpoint: Approve, Reject (with reason), Suspend, Feature, or update lifecycle status.
 */
export async function adminModerateProduct(productId, actorAdmin, payload) {
  assertValidObjectId(productId, "product");
  const existing = await Product.findById(productId).populate(
    "vendorId",
    "userId businessName approvalStatus isActive"
  );
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  const prevApproval = existing.approvalStatus;
  let action = "PRODUCT_MODERATION_UPDATED";

  if (payload.approvalStatus !== undefined) {
    if (
      payload.approvalStatus === "Approved" &&
      (existing.vendorId?.approvalStatus !== "Approved" || !existing.vendorId?.isActive)
    ) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        "Cannot approve a product while its vendor account is not Approved and active."
      );
    }

    const cleanReason = payload.rejectionReason ? payload.rejectionReason.trim() : "";
    if (
      (payload.approvalStatus === "Rejected" || payload.approvalStatus === "Suspended") &&
      cleanReason.length < 5
    ) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `A clear reason (at least 5 characters) is required when marking a product as ${payload.approvalStatus}.`
      );
    }

    existing.approvalStatus = payload.approvalStatus;
    existing.rejectionReason =
      payload.approvalStatus === "Rejected" || payload.approvalStatus === "Suspended"
        ? cleanReason
        : null;
    existing.reviewedBy = actorAdmin._id;
    existing.reviewedAt = new Date();

    existing.moderationHistory.push({
      fromStatus: prevApproval,
      toStatus: payload.approvalStatus,
      changedBy: actorAdmin._id,
      remark: cleanReason || `Admin set approval status to ${payload.approvalStatus}`,
      changedAt: new Date(),
    });

    if (payload.approvalStatus === "Approved") action = "PRODUCT_APPROVED";
    if (payload.approvalStatus === "Rejected") action = "PRODUCT_REJECTED";
    if (payload.approvalStatus === "Suspended") action = "PRODUCT_SUSPENDED";
  }

  if (payload.productStatus !== undefined) {
    existing.productStatus = payload.productStatus;
  }
  if (payload.isFeatured !== undefined) {
    existing.isFeatured = payload.isFeatured;
  }

  await existing.save();

  await recordActivityLog({
    userId: actorAdmin._id,
    action,
    entityType: "Product",
    entityId: existing._id,
    description: `Admin updated moderation on "${existing.productName}" (${prevApproval} -> ${existing.approvalStatus}).`,
    metadata: {
      fromStatus: prevApproval,
      toStatus: existing.approvalStatus,
      isFeatured: existing.isFeatured,
      rejectionReason: existing.rejectionReason || null,
    },
  });

  if (payload.approvalStatus !== undefined && existing.vendorId?.userId) {
    const titleMap = {
      Approved: "Product Approved",
      Rejected: "Product Requires Changes",
      Suspended: "Product Suspended",
      Pending: "Product Returned to Pending Review",
    };
    const msgMap = {
      Approved: `Your product "${existing.productName}" is approved and live in the VendorSphere catalogue.`,
      Rejected: `Your product "${existing.productName}" was rejected. Reason: ${existing.rejectionReason}`,
      Suspended: `Your product "${existing.productName}" has been suspended. Reason: ${existing.rejectionReason}`,
      Pending: `Your product "${existing.productName}" was moved back to Pending moderation review.`,
    };
    await createPersistentNotification({
      userId: existing.vendorId.userId,
      title: titleMap[existing.approvalStatus] || "Product Review Update",
      message: msgMap[existing.approvalStatus] || `Product "${existing.productName}" updated.`,
      type: "system",
      relatedEntityType: "Product",
      relatedEntityId: existing._id,
      metadata: { approvalStatus: existing.approvalStatus, sku: existing.sku },
    });
  }

  const product = await populateProductById(existing._id);
  return { product };
}

/**
 * Saves up to 5 verified images per product (JPEG/PNG/WebP checked via binary magic bytes).
 */
export async function uploadProductImages(productId, actorUser, vendorProfile, files = []) {
  const existing = await verifyProductOwnershipOrAdmin(productId, actorUser, vendorProfile);

  if (!Array.isArray(files) || files.length === 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Attach at least one JPEG, PNG, or WebP image file.");
  }

  if (existing.mediaGallery.length + files.length > 5) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `A product supports at most 5 images (currently ${existing.mediaGallery.length}, attempted +${files.length}).`
    );
  }

  const savedFiles = [];
  try {
    for (const file of files) {
      const saved = await savePublicProductImageFile({
        productId: existing._id,
        buffer: file.buffer,
        originalName: file.originalname,
      });
      savedFiles.push(saved);
    }
  } catch (err) {
    await Promise.all(savedFiles.map((item) => deletePublicProductImageFile(item.storageKey)));
    throw err;
  }

  const hasPrimaryAlready = existing.mediaGallery.some((item) => item.isPrimary);
  savedFiles.forEach((saved, index) => {
    existing.mediaGallery.push({
      ...saved,
      isPrimary: !hasPrimaryAlready && index === 0,
      uploadedAt: new Date(),
    });
  });

  await existing.save();

  await recordActivityLog({
    userId: actorUser._id,
    action: "PRODUCT_IMAGES_UPLOADED",
    entityType: "Product",
    entityId: existing._id,
    description: `Uploaded ${savedFiles.length} image(s) to product "${existing.productName}".`,
    metadata: { count: savedFiles.length },
  });

  const product = await populateProductById(existing._id);
  return { product, uploadedCount: savedFiles.length };
}

export async function setPrimaryProductImage(productId, imageId, actorUser, vendorProfile) {
  const existing = await verifyProductOwnershipOrAdmin(productId, actorUser, vendorProfile);
  assertValidObjectId(imageId, "image");

  const match = existing.mediaGallery.find((item) => String(item._id) === String(imageId));
  if (!match) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product image not found.");
  }

  existing.mediaGallery.forEach((item) => {
    item.isPrimary = String(item._id) === String(imageId);
  });

  await existing.save();

  const product = await populateProductById(existing._id);
  return { product };
}

export async function deleteProductImage(productId, imageId, actorUser, vendorProfile) {
  const existing = await verifyProductOwnershipOrAdmin(productId, actorUser, vendorProfile);
  assertValidObjectId(imageId, "image");

  const target = existing.mediaGallery.find((item) => String(item._id) === String(imageId));
  if (!target) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product image not found.");
  }

  existing.mediaGallery = existing.mediaGallery.filter(
    (item) => String(item._id) !== String(imageId)
  );
  if (existing.mediaGallery.length === 0) {
    existing.images = [];
    existing.primaryImage = null;
  }

  await existing.save();

  if (target.storageProvider === "local" && target.storageKey) {
    await deletePublicProductImageFile(target.storageKey);
  }

  await recordActivityLog({
    userId: actorUser._id,
    action: "PRODUCT_IMAGE_DELETED",
    entityType: "Product",
    entityId: existing._id,
    description: `Removed image from product "${existing.productName}".`,
    metadata: { imageId: String(imageId) },
  });

  const product = await populateProductById(existing._id);
  return { product };
}

export async function deleteProduct(productId, vendorProfile, actorUser = null) {
  let existing;
  if (actorUser) {
    existing = await verifyProductOwnershipOrAdmin(productId, actorUser, vendorProfile);
  } else {
    // Legacy direct vendorId call support
    const vendorId = vendorProfile?._id || vendorProfile;
    assertValidObjectId(productId, "product");
    assertValidObjectId(vendorId, "vendor");
    existing = await Product.findById(productId);
    if (!existing) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
    }
    if (String(existing.vendorId) !== String(vendorId)) {
      throw new ApiError(
        HTTP_STATUS.FORBIDDEN,
        "Ownership check failed: you may only modify your own products."
      );
    }
  }

  const localKeys = (existing.mediaGallery || [])
    .filter((item) => item.storageProvider === "local" && item.storageKey)
    .map((item) => item.storageKey);

  await Product.deleteOne({ _id: existing._id });
  await Promise.all(localKeys.map((key) => deletePublicProductImageFile(key)));

  if (actorUser?._id) {
    await recordActivityLog({
      userId: actorUser._id,
      action: "PRODUCT_DELETED",
      entityType: "Product",
      entityId: existing._id,
      description: `Deleted product "${existing.productName}" (SKU: ${existing.sku}).`,
      metadata: { sku: existing.sku },
    });
  }

  return { deletedProductId: existing._id };
}
