import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as analyticsService from "../services/analytics.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

/* Admin Analytics */
export const getAdminOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminOverviewAnalytics(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin overview analytics fetched", data);
});

export const getAdminSales = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminSalesAnalytics(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin sales analytics fetched", data);
});

export const getAdminOrders = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminOrderAnalytics(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin order analytics fetched", data);
});

export const getAdminVendors = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminVendorAnalytics(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin vendor analytics fetched", data);
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminProductAnalytics(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin product analytics fetched", data);
});

export const getAdminRevenue = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminRevenueAnalytics(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin revenue analytics fetched", data);
});

/* Vendor Analytics */
export const getVendorOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVendorOverviewAnalytics(req.vendorProfile, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor overview analytics fetched", data);
});

export const getVendorSales = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVendorSalesAnalytics(req.vendorProfile, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor sales analytics fetched", data);
});

export const getVendorProducts = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVendorProductAnalytics(req.vendorProfile, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor product analytics fetched", data);
});

export const getVendorOrders = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVendorOrderAnalytics(req.vendorProfile, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor order analytics fetched", data);
});

export const getVendorEarnings = asyncHandler(async (req, res) => {
  const data = await analyticsService.getVendorEarningsAnalytics(req.vendorProfile, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor earnings analytics fetched", data);
});

/* Customer Analytics */
export const getCustomerOverview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCustomerOverviewAnalytics(req.user._id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Customer overview analytics fetched", data);
});

export const getCustomerOrders = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCustomerOrderAnalytics(req.user._id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Customer order analytics fetched", data);
});
