import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Category } from "../models/Category.model.js";
import { Product } from "../models/Product.model.js";
import { recordActivityLog } from "./audit.service.js";
import { ApiError } from "../utils/ApiError.js";
import { toSlug } from "../utils/slug.js";

function assertValidObjectId(id, label = "category") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

async function getProductCountMap(categoryIds = []) {
  if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
    return new Map();
  }

  const rows = await Product.aggregate([
    { $match: { categoryId: { $in: categoryIds } } },
    {
      $group: {
        _id: "$categoryId",
        productCount: { $sum: 1 },
        approvedProductCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ["$approvalStatus", "Approved"] },
                  { $eq: ["$productStatus", "Active"] },
                  { $eq: ["$isActive", true] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const map = new Map();
  for (const row of rows) {
    map.set(String(row._id), {
      productCount: row.productCount || 0,
      approvedProductCount: row.approvedProductCount || 0,
    });
  }
  return map;
}

export async function listCategories(query = {}) {
  const { search, isActive, sort = "name_asc", page = 1, limit = 20 } = query;
  const filter = {};

  if (typeof isActive === "string") {
    filter.isActive = isActive === "true";
  }

  if (search) {
    const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: safeRegex }, { description: safeRegex }];
  }

  const sortMap = {
    name_asc: { name: 1 },
    name_desc: { name: -1 },
    newest: { createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.name_asc;
  const skip = (page - 1) * limit;

  const [rawCategories, total] = await Promise.all([
    Category.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);

  const countMap = await getProductCountMap(rawCategories.map((c) => c._id));
  let categories = rawCategories.map((cat) => {
    const counts = countMap.get(String(cat._id)) || {
      productCount: 0,
      approvedProductCount: 0,
    };
    return {
      ...cat,
      productCount: counts.productCount,
      approvedProductCount: counts.approvedProductCount,
    };
  });

  if (sort === "products_desc") {
    categories = categories.sort((a, b) => b.productCount - a.productCount);
  }

  return {
    categories,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCategoryById(id) {
  assertValidObjectId(id, "category");
  const category = await Category.findById(id).lean();
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Category not found.");
  }

  const countMap = await getProductCountMap([category._id]);
  const counts = countMap.get(String(category._id)) || {
    productCount: 0,
    approvedProductCount: 0,
  };

  return {
    category: {
      ...category,
      productCount: counts.productCount,
      approvedProductCount: counts.approvedProductCount,
    },
  };
}

export async function getCategoryBySlug(slug) {
  const category = await Category.findOne({ slug: String(slug).toLowerCase() }).lean();
  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Category not found.");
  }

  const countMap = await getProductCountMap([category._id]);
  const counts = countMap.get(String(category._id)) || {
    productCount: 0,
    approvedProductCount: 0,
  };

  return {
    category: {
      ...category,
      productCount: counts.productCount,
      approvedProductCount: counts.approvedProductCount,
    },
  };
}

export async function createCategory(payload, actorAdmin = null) {
  const slug = toSlug(payload.name);
  const existing = await Category.findOne({
    $or: [{ slug }, { name: new RegExp(`^${payload.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }],
  })
    .select("_id name")
    .lean();

  if (existing) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Category "${existing.name}" already exists.`
    );
  }

  const created = await Category.create({
    ...payload,
    slug,
  });
  const category = created.toObject();

  if (actorAdmin?._id) {
    await recordActivityLog({
      userId: actorAdmin._id,
      action: "CATEGORY_CREATED",
      entityType: "Category",
      entityId: created._id,
      description: `Created category "${created.name}".`,
      metadata: { slug: created.slug, isActive: created.isActive },
    });
  }

  return {
    category: {
      ...category,
      productCount: 0,
      approvedProductCount: 0,
    },
  };
}

export async function updateCategory(id, payload, actorAdmin = null) {
  assertValidObjectId(id, "category");
  const updateData = { ...payload };
  if (payload.name) {
    updateData.slug = toSlug(payload.name);
    const conflict = await Category.findOne({
      _id: { $ne: id },
      $or: [
        { slug: updateData.slug },
        { name: new RegExp(`^${payload.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      ],
    })
      .select("_id name")
      .lean();
    if (conflict) {
      throw new ApiError(
        HTTP_STATUS.CONFLICT,
        `Another category named "${conflict.name}" already exists.`
      );
    }
  }

  const category = await Category.findByIdAndUpdate(id, updateData, {
    returnDocument: "after",
    runValidators: true,
  }).lean();

  if (!category) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Category not found.");
  }

  if (actorAdmin?._id) {
    await recordActivityLog({
      userId: actorAdmin._id,
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: category._id,
      description: `Updated category "${category.name}".`,
      metadata: { updatedFields: Object.keys(payload), isActive: category.isActive },
    });
  }

  const countMap = await getProductCountMap([category._id]);
  const counts = countMap.get(String(category._id)) || {
    productCount: 0,
    approvedProductCount: 0,
  };

  return {
    category: {
      ...category,
      productCount: counts.productCount,
      approvedProductCount: counts.approvedProductCount,
    },
  };
}

export async function deleteCategory(id, actorAdmin = null) {
  assertValidObjectId(id, "category");

  const linkedProductsCount = await Product.countDocuments({ categoryId: id });
  if (linkedProductsCount > 0) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Cannot delete category while ${linkedProductsCount} product(s) reference it.`
    );
  }

  const deleted = await Category.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Category not found.");
  }

  if (actorAdmin?._id) {
    await recordActivityLog({
      userId: actorAdmin._id,
      action: "CATEGORY_DELETED",
      entityType: "Category",
      entityId: deleted._id,
      description: `Deleted empty category "${deleted.name}".`,
      metadata: { slug: deleted.slug },
    });
  }

  return { deletedCategoryId: deleted._id };
}
