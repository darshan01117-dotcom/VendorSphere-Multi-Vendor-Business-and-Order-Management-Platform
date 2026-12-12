import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as paymentService from "../services/payment.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const simulatePayment = asyncHandler(async (req, res) => {
  const data = await paymentService.simulatePaymentForOrder(req.user, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Simulated payment processed successfully", data);
});

export const getPaymentById = asyncHandler(async (req, res) => {
  const data = await paymentService.getPaymentById(req.params.id, req.user);
  return sendSuccess(res, HTTP_STATUS.OK, "Payment record fetched", data);
});
