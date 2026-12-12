import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as addressService from "../services/address.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getAddresses = asyncHandler(async (req, res) => {
  const data = await addressService.listAddresses(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Addresses fetched", data);
});

export const createAddress = asyncHandler(async (req, res) => {
  const data = await addressService.createAddress(req.user._id, req.body);
  return sendSuccess(res, HTTP_STATUS.CREATED, "Delivery address saved", data);
});

export const updateAddress = asyncHandler(async (req, res) => {
  const data = await addressService.updateAddress(
    req.user._id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Delivery address updated", data);
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const data = await addressService.deleteAddress(req.user._id, req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Delivery address removed", data);
});
