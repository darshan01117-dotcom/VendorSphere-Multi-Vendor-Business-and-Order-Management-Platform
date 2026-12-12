import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as wishlistService from "../services/wishlist.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getWishlist = asyncHandler(async (req, res) => {
  const data = await wishlistService.getWishlist(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Wishlist fetched", data);
});

export const addWishlistItem = asyncHandler(async (req, res) => {
  const data = await wishlistService.addWishlistItem(req.user._id, req.body.productId);
  return sendSuccess(res, HTTP_STATUS.CREATED, "Added to wishlist", data);
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  const data = await wishlistService.removeWishlistItem(
    req.user._id,
    req.params.productId
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Removed from wishlist", data);
});

export const moveToCart = asyncHandler(async (req, res) => {
  const data = await wishlistService.moveWishlistItemToCart(
    req.user._id,
    req.params.productId
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Moved product to cart", data);
});
