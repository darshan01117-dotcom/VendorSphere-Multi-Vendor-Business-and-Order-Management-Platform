import { HTTP_STATUS } from "../constants/httpStatus.js";
import * as categoryService from "../services/category.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/ApiResponse.js";

export const getCategories = asyncHandler(async (req, res) => {
  const data = await categoryService.listCategories(req.query);
  return sendSuccess(res, HTTP_STATUS.OK, "Categories fetched", data);
});

export const getCategoryById = asyncHandler(async (req, res) => {
  const data = await categoryService.getCategoryById(req.params.id);
  return sendSuccess(res, HTTP_STATUS.OK, "Category fetched", data);
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const data = await categoryService.getCategoryBySlug(req.params.slug);
  return sendSuccess(res, HTTP_STATUS.OK, "Category fetched", data);
});

export const createCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.createCategory(req.body, req.user);
  return sendSuccess(res, HTTP_STATUS.CREATED, "Category created", data);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.updateCategory(req.params.id, req.body, req.user);
  return sendSuccess(res, HTTP_STATUS.OK, "Category updated", data);
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const data = await categoryService.deleteCategory(req.params.id, req.user);
  return sendSuccess(res, HTTP_STATUS.OK, "Category deleted", data);
});
