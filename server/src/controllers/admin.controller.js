import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as adminService from "../services/admin.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminDashboard();
  return sendSuccess(res, HTTP_STATUS.OK, "Admin dashboard fetched", data);
});

export const getUsers = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminUsers(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Users fetched", data);
});

export const getUserById = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminUserDetail(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "User profile fetched", data);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const data = await adminService.updateAdminUserStatus(req.user, req.params.id, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "User status updated", data);
});

export const getVendors = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminVendors(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendors fetched", data);
});

export const getVendorById = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminVendorDetail(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor application fetched", data);
});

export const getVendorHistory = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminVendorHistory(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor application history fetched", data);
});

export const updateVendorStatus = asyncHandler(async (req, res) => {
  const data = await adminService.updateAdminVendorStatus(req.user, req.params.id, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor verification status updated", data);
});

export const downloadVendorDocument = asyncHandler(async (req, res) => {
  const file = await adminService.getAdminVendorDocumentFile(req.params.id, req.params.docId);
  const safeName = String(file.fileName).replace(/"/g, "");
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  return res.status(HTTP_STATUS.OK).send(file.buffer);
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminActivityLogs(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Activity logs fetched", data);
});

export const getProducts = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminProducts(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin products fetched", data);
});

export const getOrders = asyncHandler(async (req, res) => {
  const data = await adminService.listAdminOrders(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Orders fetched", data);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminOrderById(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin order details fetched", data);
});

export const overrideOrderStatus = asyncHandler(async (req, res) => {
  const data = await adminService.overrideAdminOrderStatus(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Order override saved cleanly", data);
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminAnalytics?.(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Analytics fetched", data);
});
