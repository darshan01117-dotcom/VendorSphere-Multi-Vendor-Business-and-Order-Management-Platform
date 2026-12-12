import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as vendorService from "../services/vendor.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";
import { issueSessionCookies } from "../utils/jwt.js";

export const getVendors = asyncHandler(async (req, res) => {
  const data = await vendorService.listVendors(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendors fetched", data);
});

export const getVendorById = asyncHandler(async (req, res) => {
  const data = await vendorService.getVendorById(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor fetched", data);
});

export const getVendorProducts = asyncHandler(async (req, res) => {
  const data = await vendorService.getVendorStoreProducts(req.params.id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor storefront products fetched", data);
});

export const getVendorBySlug = asyncHandler(async (req, res) => {
  const data = await vendorService.getVendorBySlug(req.params.slug);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor fetched", data);
});

export const applyVendor = asyncHandler(async (req, res) => {
  const result = await vendorService.applyAsVendor(req.user, req.body);
  let csrfToken = null;
  if (result.roleUpgraded) {
    csrfToken = issueSessionCookies(res, {
      userId: req.user._id,
      role: result.updatedRole,
    });
  }

  return sendSuccess(res, HTTP_STATUS.CREATED, "Vendor application submitted", {
    vendorProfile: result.vendorProfile,
    roleUpgraded: result.roleUpgraded,
    ...(csrfToken ? { csrfToken } : {}),
  });
});

export const getMyVendorProfile = asyncHandler(async (req, res) => {
  const data = await vendorService.getMyVendorProfile(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor profile fetched", data);
});

export const updateMyVendorProfile = asyncHandler(async (req, res) => {
  const data = await vendorService.updateMyVendorProfile(req.user._id, req.body);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor profile updated", data);
});

export const uploadMyDocument = asyncHandler(async (req, res) => {
  const data = await vendorService.uploadMyVerificationDocument(
    req.user._id,
    req.file,
    req.body.docType
  );
  return sendSuccess(res, HTTP_STATUS.CREATED, "Verification document uploaded safely", data);
});

export const listMyDocuments = asyncHandler(async (req, res) => {
  const data = await vendorService.listMyVerificationDocuments(req.user._id);
  return sendSuccess(res, HTTP_STATUS.OK, "Verification documents fetched", data);
});

export const downloadMyDocument = asyncHandler(async (req, res) => {
  const file = await vendorService.getMyVerificationDocumentFile(
    req.user._id,
    req.params.docId
  );
  const safeName = String(file.fileName).replace(/"/g, "");
  res.setHeader("Content-Type", file.mimeType);
  res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  return res.status(HTTP_STATUS.OK).send(file.buffer);
});

export const resubmitVendorApplication = asyncHandler(async (req, res) => {
  const data = await vendorService.resubmitVendorApplication(req.user._id, req.body);
  return sendSuccess(
    res,
    HTTP_STATUS.OK,
    "Vendor application resubmitted for review",
    data
  );
});
