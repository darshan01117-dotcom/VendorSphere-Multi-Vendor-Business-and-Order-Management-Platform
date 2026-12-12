import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as orderService from "../services/order.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getOrders = asyncHandler(async (req, res) => {
  const data = await orderService.listOrders(req.user, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Orders fetched", data);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const data = await orderService.getOrderById(req.params.id, req.user);
  return sendSuccess(res, HTTP_STATUS.OK, "Order fetched", data);
});

export const checkout = asyncHandler(async (req, res) => {
  const data = await orderService.checkoutFromCart(req.user, req.body);
  const statusCode = data.idempotentReplay ? HTTP_STATUS.OK : HTTP_STATUS.CREATED;
  return sendSuccess(
    res,
    statusCode,
    data.idempotentReplay ? "Checkout replay returned existing order" : "Multi-vendor order placed",
    data
  );
});

export const createOrder = checkout;

export const cancelOrder = asyncHandler(async (req, res) => {
  const data = await orderService.cancelOrder(req.params.id, req.user, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Order cancellation processed", data);
});

export const requestOrderReturn = asyncHandler(async (req, res) => {
  const data = await orderService.requestOrderReturn(req.params.id, req.user, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Return request submitted", data);
});
