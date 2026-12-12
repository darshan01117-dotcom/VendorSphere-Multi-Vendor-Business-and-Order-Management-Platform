import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as cartService from "../services/cart.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getCart = asyncHandler(async (req, res) => {
  const data = await cartService.getCart(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Cart fetched", data);
});

export const addCartItem = asyncHandler(async (req, res) => {
  const data = await cartService.addItemToCart(req.user._id, req.body);
  return sendSuccess(res, HTTP_STATUS.CREATED, "Item added to cart", data);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const data = await cartService.updateCartItem(req.user._id, req.params.id, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Cart item updated", data);
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const data = await cartService.removeCartItem(req.user._id, req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Cart item removed", data);
});

export const clearCart = asyncHandler(async (req, res) => {
  const data = await cartService.clearCart(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Cart cleared", data);
});
