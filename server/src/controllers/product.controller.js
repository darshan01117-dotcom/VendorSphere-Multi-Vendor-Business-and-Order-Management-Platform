import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as productService from "../services/product.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getProducts = asyncHandler(async (req, res) => {
  const data = await productService.listProducts(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Products fetched", data);
});

export const getMyProducts = asyncHandler(async (req, res) => {
  const data = await productService.listMyProducts(req.vendorProfile._id, req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Vendor products fetched", data);
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const data = await productService.listAdminProducts(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Admin products fetched", data);
});

export const getProductById = asyncHandler(async (req, res) => {
  const data = await productService.getProductById(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Product fetched", data);
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const data = await productService.getProductBySlug(req.params.slug);
  return sendSuccess(res, HTTP_STATUS.OK, "Product fetched", data);
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = await productService.createProduct(
    req.vendorProfile._id,
    req.body,
    req.user
  );
  return sendSuccess(res, HTTP_STATUS.CREATED, "Product created and queued for review", data);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const data = await productService.updateProduct(
    req.params.id,
    req.vendorProfile._id,
    req.body,
    req.user
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Product updated", data);
});

export const updateProductStock = asyncHandler(async (req, res) => {
  const data = await productService.updateProductStock(
    req.params.id,
    req.user,
    req.vendorProfile,
    req.body
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Product stock updated", data);
});

export const updateProductModerationStatus = asyncHandler(async (req, res) => {
  const data = await productService.adminModerateProduct(
    req.params.id,
    req.user,
    req.body
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Product moderation updated", data);
});

export const uploadProductImages = asyncHandler(async (req, res) => {
  const data = await productService.uploadProductImages(
    req.params.id,
    req.user,
    req.vendorProfile,
    req.files
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Product images uploaded", data);
});

export const setPrimaryProductImage = asyncHandler(async (req, res) => {
  const data = await productService.setPrimaryProductImage(
    req.params.id,
    req.params.imageId,
    req.user,
    req.vendorProfile
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Primary product image updated", data);
});

export const deleteProductImage = asyncHandler(async (req, res) => {
  const data = await productService.deleteProductImage(
    req.params.id,
    req.params.imageId,
    req.user,
    req.vendorProfile
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Product image removed", data);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const data = await productService.deleteProduct(
    req.params.id,
    req.vendorProfile,
    req.user
  );
  return sendSuccess(res, HTTP_STATUS.OK, "Product deleted", data);
});
