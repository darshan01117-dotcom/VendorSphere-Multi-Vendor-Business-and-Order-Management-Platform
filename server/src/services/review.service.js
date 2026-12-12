import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Product } from "../models/Product.model.js";
import { Review } from "../models/Review.model.js";
import { VendorOrder } from "../models/VendorOrder.model.js";
import { ApiError } from "../utils/ApiError.js";

function assertValidObjectId(id, label = "review") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

export async function recalculateProductRatingStats(productId) {
  const objectId = new mongoose.Types.ObjectId(productId);
  const [agg] = await Review.aggregate([
    { $match: { productId: objectId } },
    {
      $group: {
        _id: "$productId",
        reviewCount: { $sum: 1 },
        averageRating: { $avg: "$rating" },
      },
    },
  ]);

  const reviewCount = agg?.reviewCount || 0;
  const averageRating = agg ? Number(agg.averageRating.toFixed(1)) : 0;

  await Product.updateOne(
    { _id: objectId },
    { $set: { averageRating, reviewCount } }
  );

  return { averageRating, reviewCount };
}

function formatReviewOutput(doc) {
  if (!doc || typeof doc !== "object") return null;
  const customerObj =
    doc.customerId && typeof doc.customerId === "object" ? doc.customerId : null;
  return {
    _id: String(doc._id),
    productId: String(doc.productId?._id || doc.productId),
    customerId: String(customerObj?._id || doc.customerId),
    reviewerName: customerObj?.name || "Customer",
    rating: doc.rating,
    title: doc.title || "",
    comment: doc.comment,
    // Phase 9 explicitly labels reviews as unverified-purchase until Phase 10 Orders integrate
    isVerifiedPurchase: Boolean(doc.isVerifiedPurchase),
    verificationLabel: doc.isVerifiedPurchase
      ? "Verified Purchase"
      : "Unverified Purchase",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listProductReviews(productId, query = {}) {
  assertValidObjectId(productId, "product");
  const { sort = "newest", page = 1, limit = 10 } = query;

  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    approvalStatus: "Approved",
    productStatus: { $nin: ["Draft", "Archived"] },
  })
    .populate("vendorId", "approvalStatus isActive")
    .lean();

  if (
    !product ||
    product.vendorId?.approvalStatus !== "Approved" ||
    !product.vendorId?.isActive
  ) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Product not found.");
  }

  const sortMap = {
    newest: { createdAt: -1 },
    rating_desc: { rating: -1, createdAt: -1 },
    rating_asc: { rating: 1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;
  const skip = (page - 1) * limit;

  const filter = { productId: new mongoose.Types.ObjectId(productId) };

  const [rawReviews, total, breakdownRows] = await Promise.all([
    Review.find(filter)
      .populate("customerId", "name")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: filter },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
  ]);

  const ratingBreakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of breakdownRows) {
    if (ratingBreakdown[row._id] !== undefined) {
      ratingBreakdown[row._id] = row.count;
    }
  }

  return {
    reviews: rawReviews.map(formatReviewOutput),
    stats: {
      averageRating: Number(product.averageRating || 0),
      reviewCount: Number(product.reviewCount || 0),
    },
    ratingBreakdown,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function listMyReviews(customerId, query = {}) {
  const { page = 1, limit = 10 } = query;
  const skip = (page - 1) * limit;

  const [rawReviews, total] = await Promise.all([
    Review.find({ customerId })
      .populate("productId", "productName slug primaryImage images pricePaise")
      .populate("customerId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ customerId }),
  ]);

  return {
    reviews: rawReviews.map((doc) => ({
      ...formatReviewOutput(doc),
      product: doc.productId && typeof doc.productId === "object" ? doc.productId : null,
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createReview(customerId, payload) {
  assertValidObjectId(payload.productId, "product");

  const product = await Product.findOne({
    _id: payload.productId,
    isActive: true,
    approvalStatus: "Approved",
    productStatus: { $nin: ["Draft", "Archived"] },
  })
    .populate("vendorId", "approvalStatus isActive")
    .lean();

  if (
    !product ||
    product.vendorId?.approvalStatus !== "Approved" ||
    !product.vendorId?.isActive
  ) {
    throw new ApiError(
      HTTP_STATUS.NOT_FOUND,
      "Cannot review a product that is not approved and active."
    );
  }

  const existing = await Review.findOne({
    customerId,
    productId: product._id,
  }).lean();
  if (existing) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      "You have already submitted a review for this product. Edit your existing review instead."
    );
  }

  const deliveredPurchase = await VendorOrder.exists({
    customerId,
    fulfilmentStatus: "Delivered",
    "productSnapshots.productId": product._id,
  });

  const created = await Review.create({
    customerId,
    productId: product._id,
    rating: payload.rating,
    title: payload.title || "",
    comment: payload.comment,
    isVerifiedPurchase: Boolean(deliveredPurchase),
  });

  const stats = await recalculateProductRatingStats(product._id);
  const populated = await Review.findById(created._id).populate("customerId", "name").lean();

  return {
    review: formatReviewOutput(populated),
    stats,
  };
}

export async function updateReview(customerId, reviewId, payload) {
  assertValidObjectId(reviewId, "review");

  const existing = await Review.findById(reviewId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Review not found.");
  }
  if (String(existing.customerId) !== String(customerId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only modify your own product reviews."
    );
  }

  if (payload.rating !== undefined) existing.rating = payload.rating;
  if (payload.title !== undefined) existing.title = payload.title;
  if (payload.comment !== undefined) existing.comment = payload.comment;

  await existing.save();
  const stats = await recalculateProductRatingStats(existing.productId);
  const populated = await Review.findById(existing._id).populate("customerId", "name").lean();

  return {
    review: formatReviewOutput(populated),
    stats,
  };
}

export async function deleteReview(actorUser, reviewId) {
  assertValidObjectId(reviewId, "review");

  const existing = await Review.findById(reviewId);
  if (!existing) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Review not found.");
  }

  const isOwner = String(existing.customerId) === String(actorUser._id);
  const isAdmin = actorUser.role === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only delete your own product reviews."
    );
  }

  const productId = existing.productId;
  await Review.deleteOne({ _id: existing._id });
  const stats = await recalculateProductRatingStats(productId);

  return {
    deletedReviewId: existing._id,
    stats,
  };
}
