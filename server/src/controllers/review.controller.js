import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as reviewService from "../services/review.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getProductReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.listProductReviews(req.params.id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Product reviews fetched", data);
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.listMyReviews(req.user._id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Customer reviews fetched", data);
});

export const createReview = asyncHandler(async (req, res) => {
  const data = await reviewService.createReview(req.user._id, req.body);
  return sendSuccess(res, HTTP_STATUS.CREATED, "Product review submitted", data);
});

export const updateReview = asyncHandler(async (req, res) => {
  const data = await reviewService.updateReview(req.user._id, req.params.id, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Product review updated", data);
});

export const deleteReview = asyncHandler(async (req, res) => {
  const data = await reviewService.deleteReview(req.user, req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Product review deleted", data);
});
