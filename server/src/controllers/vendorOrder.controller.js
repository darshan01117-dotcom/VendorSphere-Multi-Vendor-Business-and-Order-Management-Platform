import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as vendorOrderService from "../services/vendorOrder.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getMyVendorOrders = asyncHandler(async (req, res) => {
  const data = await vendorOrderService.listMyVendorOrders(
    req.vendorProfile._id,
    req.query
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor sub-orders fetched", data);
});

export const getVendorOrderById = asyncHandler(async (req, res) => {
  const data = await vendorOrderService.getVendorOrderById(
    req.params.id,
    req.vendorProfile._id
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor sub-order fetched", data);
});

export const updateVendorOrderStatus = asyncHandler(async (req, res) => {
  const data = await vendorOrderService.updateVendorOrderStatus(
    req.params.id,
    req.user,
    req.vendorProfile._id,
    req.body
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor sub-order status updated", data);
});
