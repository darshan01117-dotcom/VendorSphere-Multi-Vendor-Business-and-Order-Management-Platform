import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Cart } from "../models/Cart.model.js";
import { Product } from "../models/Product.model.js";
import { ApiError } from "../utils/ApiError.js";

function assertValidObjectId(id, label = "record") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

function isProductSellable(product) {
  if (!product) return { ok: false, reason: "Product is no longer listed." };
  if (
    product.approvalStatus !== "Approved" ||
    !product.isActive ||
    product.productStatus === "Draft" ||
    product.productStatus === "Archived"
  ) {
    return { ok: false, reason: "Product is currently inactive or unapproved." };
  }
  if (
    !product.vendorId ||
    product.vendorId.approvalStatus !== "Approved" ||
    !product.vendorId.isActive
  ) {
    return { ok: false, reason: "Vendor storefront is currently unavailable." };
  }
  if (!Number.isInteger(product.stock) || product.stock <= 0) {
    return { ok: false, reason: "Currently out of stock." };
  }
  return { ok: true, reason: null };
}

/**
 * Hydrates a customer's persisted MongoDB cart using authoritative Product & VendorProfile
 * prices, availability checks, stock validation, and vendor suborder grouping.
 */
async function buildHydratedCartResponse(customerId) {
  const cart = await Cart.findOne({ customerId }).lean();

  if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
    return {
      cart: {
        _id: cart?._id || null,
        customerId,
        items: [],
        vendorGroups: [],
        unavailableItems: [],
        summary: {
          itemCount: 0,
          distinctItems: 0,
          vendorCount: 0,
          subtotalPaise: 0,
          subtotalRupees: 0,
          hasUnavailableItems: false,
          hasStockWarnings: false,
        },
      },
    };
  }

  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } })
    .populate("categoryId", "name slug")
    .populate("vendorId", "businessName slug approvalStatus isActive")
    .lean();

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const availableItems = [];
  const unavailableItems = [];
  const vendorGroupMap = new Map();

  for (const rawItem of cart.items) {
    const product = productMap.get(String(rawItem.productId));
    const check = isProductSellable(product);

    if (!check.ok) {
      unavailableItems.push({
        cartItemId: String(rawItem._id),
        productId: String(rawItem.productId),
        vendorId: String(product?.vendorId?._id || rawItem.vendorId || ""),
        vendorName: product?.vendorId?.businessName || "Unavailable Vendor",
        productName: product?.productName || "Unavailable Product",
        primaryImage: product?.primaryImage || product?.images?.[0] || null,
        pricePaise: Number(product?.pricePaise || 0),
        quantity: rawItem.quantity,
        stock: Number(product?.stock || 0),
        reason: check.reason,
        isAvailable: false,
      });
      continue;
    }

    const unitPricePaise = Number(product.pricePaise);
    const exceedsStock = rawItem.quantity > product.stock;
    const effectiveQuantity = exceedsStock ? product.stock : rawItem.quantity;
    const lineTotalPaise = unitPricePaise * effectiveQuantity;
    const vendorIdStr = String(product.vendorId._id);

    const hydratedItem = {
      cartItemId: String(rawItem._id),
      productId: String(product._id),
      vendorId: vendorIdStr,
      vendorName: product.vendorId.businessName,
      vendorSlug: product.vendorId.slug || "",
      productName: product.productName,
      slug: product.slug || "",
      category: product.categoryId?.name || "Marketplace",
      primaryImage: product.primaryImage || product.images?.[0] || null,
      images: Array.isArray(product.images) ? product.images : [],
      pricePaise: unitPricePaise,
      compareAtPricePaise: product.compareAtPricePaise ?? null,
      quantity: rawItem.quantity,
      effectiveQuantity,
      stock: product.stock,
      lowStockThreshold: product.lowStockThreshold ?? 5,
      exceedsStock,
      lineTotalPaise,
      isAvailable: true,
      addedAt: rawItem.addedAt,
    };

    availableItems.push(hydratedItem);

    const existingGroup = vendorGroupMap.get(vendorIdStr) || {
      vendorId: vendorIdStr,
      vendorName: product.vendorId.businessName,
      vendorSlug: product.vendorId.slug || "",
      items: [],
      itemCount: 0,
      subtotalPaise: 0,
      subtotalRupees: 0,
    };
    existingGroup.items.push(hydratedItem);
    existingGroup.itemCount += effectiveQuantity;
    existingGroup.subtotalPaise += lineTotalPaise;
    vendorGroupMap.set(vendorIdStr, existingGroup);
  }

  const vendorGroups = Array.from(vendorGroupMap.values()).map((group) => ({
    ...group,
    subtotalRupees: Number((group.subtotalPaise / 100).toFixed(2)),
  }));

  const subtotalPaise = availableItems.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const itemCount = availableItems.reduce((sum, item) => sum + item.effectiveQuantity, 0);

  return {
    cart: {
      _id: cart._id,
      customerId,
      items: availableItems,
      vendorGroups,
      unavailableItems,
      summary: {
        itemCount,
        distinctItems: availableItems.length,
        vendorCount: vendorGroups.length,
        subtotalPaise,
        subtotalRupees: Number((subtotalPaise / 100).toFixed(2)),
        hasUnavailableItems: unavailableItems.length > 0,
        hasStockWarnings: availableItems.some((item) => item.exceedsStock),
      },
    },
  };
}

export async function getCart(customerId) {
  return buildHydratedCartResponse(customerId);
}

export async function addItemToCart(customerId, { productId, quantity }) {
  assertValidObjectId(productId, "product");

  const product = await Product.findById(productId)
    .populate("vendorId", "businessName approvalStatus isActive")
    .lean();

  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  const sellability = isProductSellable(product);
  if (!sellability.ok) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, sellability.reason);
  }

  let cart = await Cart.findOne({ customerId });
  if (!cart) {
    cart = new Cart({ customerId, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => String(item.productId) === String(product._id)
  );
  const currentQty = existingIndex >= 0 ? cart.items[existingIndex].quantity : 0;
  const targetQty = currentQty + quantity;

  if (targetQty > product.stock) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Requested quantity (${targetQty}) exceeds available stock (${product.stock}) for "${product.productName}".`
    );
  }
  if (targetQty > 100) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Maximum 100 units permitted per item in a single cart."
    );
  }

  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity = targetQty;
    cart.items[existingIndex].vendorId = product.vendorId._id;
  } else {
    cart.items.push({
      productId: product._id,
      vendorId: product.vendorId._id,
      quantity: targetQty,
      addedAt: new Date(),
    });
  }

  await cart.save();
  return buildHydratedCartResponse(customerId);
}

export async function updateCartItem(customerId, itemId, { quantity }) {
  assertValidObjectId(itemId, "cart item");

  const cart = await Cart.findOne({ customerId });
  if (!cart) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Cart item not found.");
  }

  const targetItem = cart.items.find(
    (item) => String(item._id) === String(itemId) || String(item.productId) === String(itemId)
  );
  if (!targetItem) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Cart item not found.");
  }

  const product = await Product.findById(targetItem.productId)
    .populate("vendorId", "businessName approvalStatus isActive")
    .lean();

  const sellability = isProductSellable(product);
  if (!sellability.ok) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, sellability.reason);
  }

  if (quantity > product.stock) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Requested quantity (${quantity}) exceeds available stock (${product.stock}) for "${product.productName}".`
    );
  }

  targetItem.quantity = quantity;
  targetItem.vendorId = product.vendorId._id;
  await cart.save();

  return buildHydratedCartResponse(customerId);
}

export async function removeCartItem(customerId, itemId) {
  assertValidObjectId(itemId, "cart item");

  const cart = await Cart.findOne({ customerId });
  if (!cart) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Cart item not found.");
  }

  const initialLength = cart.items.length;
  cart.items = cart.items.filter(
    (item) => String(item._id) !== String(itemId) && String(item.productId) !== String(itemId)
  );

  if (cart.items.length === initialLength) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Cart item not found.");
  }

  await cart.save();
  return buildHydratedCartResponse(customerId);
}

export async function clearCart(customerId) {
  await Cart.findOneAndUpdate(
    { customerId },
    { $set: { items: [] } },
    { upsert: true }
  );
  return buildHydratedCartResponse(customerId);
}
