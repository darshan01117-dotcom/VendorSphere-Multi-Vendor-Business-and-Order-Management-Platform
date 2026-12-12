import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Product } from "../models/Product.model.js";
import { Wishlist } from "../models/Wishlist.model.js";
import { addItemToCart } from "./cart.service.js";
import { ApiError } from "../utils/ApiError.js";

function assertValidObjectId(id, label = "record") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

function formatWishlistProduct(product) {
  if (!product || typeof product !== "object") return null;

  const isVendorApproved =
    product.vendorId?.approvalStatus === "Approved" && product.vendorId?.isActive === true;
  const isProductActive =
    product.approvalStatus === "Approved" &&
    product.isActive === true &&
    product.productStatus !== "Draft" &&
    product.productStatus !== "Archived";
  const stock = Number.isInteger(product.stock) ? product.stock : Number(product.stock || 0);
  const threshold = Number.isInteger(product.lowStockThreshold) ? product.lowStockThreshold : 5;
  const stockState =
    stock <= 0 ? "Out of Stock" : stock <= threshold ? "Low Stock" : "In Stock";

  const isAvailable = isVendorApproved && isProductActive && stock > 0;
  let unavailableReason = null;
  if (!isProductActive) unavailableReason = "Product is currently inactive or unapproved.";
  else if (!isVendorApproved) unavailableReason = "Vendor store is currently unavailable.";
  else if (stock <= 0) unavailableReason = "Currently out of stock.";

  return {
    _id: String(product._id),
    id: String(product._id),
    productName: product.productName,
    slug: product.slug || "",
    categoryId: product.categoryId?._id ? String(product.categoryId._id) : null,
    category: product.categoryId?.name || "Marketplace",
    vendorId: product.vendorId?._id ? String(product.vendorId._id) : "",
    vendorName: product.vendorId?.businessName || "Verified Seller",
    vendorSlug: product.vendorId?.slug || "",
    pricePaise: Number(product.pricePaise || 0),
    priceRupees: Number(((product.pricePaise || 0) / 100).toFixed(2)),
    compareAtPricePaise: product.compareAtPricePaise ?? null,
    stock,
    lowStockThreshold: threshold,
    stockState,
    averageRating: Number(product.averageRating || 0),
    reviewCount: Number(product.reviewCount || 0),
    primaryImage: product.primaryImage || product.images?.[0] || null,
    images: Array.isArray(product.images) ? product.images : [],
    isAvailable,
    unavailableReason,
  };
}

async function buildHydratedWishlist(customerId) {
  const wishlist = await Wishlist.findOne({ customerId })
    .populate({
      path: "products",
      select:
        "productName slug pricePaise compareAtPricePaise stock lowStockThreshold averageRating reviewCount primaryImage images approvalStatus productStatus isActive categoryId vendorId",
      populate: [
        { path: "categoryId", select: "name slug" },
        { path: "vendorId", select: "businessName slug approvalStatus isActive" },
      ],
    })
    .lean();

  if (!wishlist) {
    return {
      wishlist: {
        _id: null,
        customerId,
        products: [],
        items: [],
        count: 0,
      },
    };
  }

  const formattedItems = (wishlist.products || [])
    .map(formatWishlistProduct)
    .filter(Boolean);

  return {
    wishlist: {
      _id: wishlist._id,
      customerId: wishlist.customerId,
      products: formattedItems.map((i) => i._id),
      items: formattedItems,
      count: formattedItems.length,
    },
  };
}

export async function getWishlist(customerId) {
  return buildHydratedWishlist(customerId);
}

export async function addWishlistItem(customerId, productId) {
  assertValidObjectId(productId, "product");

  const product = await Product.findById(productId)
    .populate("vendorId", "approvalStatus isActive")
    .lean();
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  if (
    product.approvalStatus !== "Approved" ||
    !product.isActive ||
    product.productStatus === "Draft" ||
    product.productStatus === "Archived" ||
    product.vendorId?.approvalStatus !== "Approved" ||
    !product.vendorId?.isActive
  ) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Only active, approved products from approved vendors can be saved to wishlist."
    );
  }

  let wishlist = await Wishlist.findOne({ customerId });
  if (!wishlist) {
    wishlist = new Wishlist({ customerId, products: [] });
  }

  const alreadyExists = wishlist.products.some(
    (id) => String(id) === String(product._id)
  );
  if (alreadyExists) {
    throw new ApiError(HTTP_STATUS.CONFLICT, "Product is already saved in your wishlist.");
  }

  wishlist.products.push(product._id);
  await wishlist.save();

  return buildHydratedWishlist(customerId);
}

export async function removeWishlistItem(customerId, productId) {
  assertValidObjectId(productId, "product");

  const wishlist = await Wishlist.findOne({ customerId });
  if (!wishlist) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found in wishlist.");
  }

  const beforeCount = wishlist.products.length;
  wishlist.products = wishlist.products.filter(
    (id) => String(id) !== String(productId)
  );

  if (wishlist.products.length === beforeCount) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found in wishlist.");
  }

  await wishlist.save();
  return buildHydratedWishlist(customerId);
}

export async function moveWishlistItemToCart(customerId, productId) {
  assertValidObjectId(productId, "product");

  const wishlist = await Wishlist.findOne({ customerId });
  if (
    !wishlist ||
    !wishlist.products.some((id) => String(id) === String(productId))
  ) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found in wishlist.");
  }

  const { cart } = await addItemToCart(customerId, { productId, quantity: 1 });

  wishlist.products = wishlist.products.filter(
    (id) => String(id) !== String(productId)
  );
  await wishlist.save();

  const { wishlist: updatedWishlist } = await buildHydratedWishlist(customerId);
  return { wishlist: updatedWishlist, cart };
}
