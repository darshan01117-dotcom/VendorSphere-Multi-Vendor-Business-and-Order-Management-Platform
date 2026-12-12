import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  Notification,
  Order,
  Payment,
  Product,
  User,
  VendorOrder,
  VendorProfile,
  Wishlist,
} from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Resolves UTC date boundaries for analytics presets or custom ranges.
 * All analytics date filtering uses UTC day boundaries.
 */
export function resolveDateRange(query = {}) {
  const now = new Date();
  const preset = query.preset || (query.startDate || query.endDate ? "custom" : "30d");

  let start;
  let end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
  );

  if (preset === "today") {
    start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
  } else if (preset === "7d") {
    start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000);
    start.setUTCHours(0, 0, 0, 0);
  } else if (preset === "90d") {
    start = new Date(end.getTime() - 89 * 24 * 60 * 60 * 1000);
    start.setUTCHours(0, 0, 0, 0);
  } else if (preset === "this_month") {
    start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
  } else if (preset === "this_year") {
    start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
  } else if (preset === "custom") {
    if (query.startDate) {
      start = new Date(query.startDate);
      if (Number.isNaN(start.getTime())) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Invalid startDate.");
      }
      if (String(query.startDate).length <= 10) start.setUTCHours(0, 0, 0, 0);
    } else {
      start = new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
      start.setUTCHours(0, 0, 0, 0);
    }
    if (query.endDate) {
      end = new Date(query.endDate);
      if (Number.isNaN(end.getTime())) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Invalid endDate.");
      }
      if (String(query.endDate).length <= 10) end.setUTCHours(23, 59, 59, 999);
    }
    if (start > end) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, "startDate cannot be later than endDate.");
    }
  } else {
    start = new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
    start.setUTCHours(0, 0, 0, 0);
  }

  return {
    preset,
    timezone: "UTC",
    start,
    end,
  };
}

function getDateGroupFormat(granularity = "daily") {
  if (granularity === "yearly") return "%Y";
  if (granularity === "monthly") return "%Y-%m";
  if (granularity === "weekly") return "%Y-W%V";
  return "%Y-%m-%d";
}

function buildCreatedAtMatch(range) {
  return { createdAt: { $gte: range.start, $lte: range.end } };
}

/* ============================================================================
 * ADMIN ANALYTICS
 * ============================================================================ */

export async function getAdminOverviewAnalytics(query = {}) {
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);

  const [
    totalUsers,
    totalCustomers,
    totalVendors,
    approvedVendors,
    pendingVendorApplications,
    totalActiveProducts,
    orderAgg,
    vendorOrderAgg,
    pendingPaymentsCount,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: "customer" }),
    VendorProfile.countDocuments({}),
    VendorProfile.countDocuments({ approvalStatus: "Approved" }),
    VendorProfile.countDocuments({
      approvalStatus: { $in: ["Pending", "Under Review", "Correction Required"] },
    }),
    Product.countDocuments({ isActive: true, approvalStatus: "Approved", productStatus: "Active" }),
    Order.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "Delivered"] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "Cancelled"] }, 1, 0] },
          },
          grossSalesPaise: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$orderStatus", "Cancelled"] },
                    { $ne: ["$paymentStatus", "Failed"] },
                  ],
                },
                "$totalAmountPaise",
                0,
              ],
            },
          },
        },
      },
    ]),
    VendorOrder.aggregate([
      { $match: { ...dateMatch, fulfilmentStatus: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: null,
          platformCommissionPaise: { $sum: "$commissionAmountPaise" },
          vendorEarningsPaise: { $sum: "$vendorEarningsPaise" },
        },
      },
    ]),
    Payment.countDocuments({ ...dateMatch, paymentStatus: "Pending" }),
  ]);

  const ordersSummary = orderAgg[0] || {};
  const voSummary = vendorOrderAgg[0] || {};

  return {
    range,
    overview: {
      totalUsers,
      totalCustomers,
      totalVendors,
      approvedVendors,
      pendingVendorApplications,
      totalActiveProducts,
      totalOrders: ordersSummary.totalOrders || 0,
      deliveredOrders: ordersSummary.deliveredOrders || 0,
      cancelledOrders: ordersSummary.cancelledOrders || 0,
      grossSalesPaise: ordersSummary.grossSalesPaise || 0,
      platformCommissionPaise: voSummary.platformCommissionPaise || 0,
      vendorEarningsPaise: voSummary.vendorEarningsPaise || 0,
      pendingPayments: pendingPaymentsCount,
    },
  };
}

export async function getAdminSalesAnalytics(query = {}) {
  const range = resolveDateRange(query);
  const granularity = query.granularity || "daily";
  const format = getDateGroupFormat(granularity);

  const series = await Order.aggregate([
    {
      $match: {
        ...buildCreatedAtMatch(range),
        orderStatus: { $ne: "Cancelled" },
        paymentStatus: { $ne: "Failed" },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format, date: "$createdAt", timezone: "UTC" } },
        salesPaise: { $sum: "$totalAmountPaise" },
        orderCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        period: "$_id",
        salesPaise: 1,
        orderCount: 1,
      },
    },
  ]);

  return { range, granularity, series };
}

export async function getAdminOrderAnalytics(query = {}) {
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);

  const [byStatus, aovAgg, ordersOverTime, byVendor] = await Promise.all([
    Order.aggregate([
      { $match: dateMatch },
      { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
    Order.aggregate([
      {
        $match: {
          ...dateMatch,
          orderStatus: { $ne: "Cancelled" },
          paymentStatus: { $ne: "Failed" },
        },
      },
      {
        $group: {
          _id: null,
          averageOrderValuePaise: { $avg: "$totalAmountPaise" },
          validOrderCount: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          totalOrders: { $sum: 1 },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "Delivered"] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "Cancelled"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          period: "$_id",
          totalOrders: 1,
          deliveredOrders: 1,
          cancelledOrders: 1,
        },
      },
    ]),
    VendorOrder.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: "$vendorId",
          vendorName: { $first: "$vendorName" },
          orderCount: { $sum: 1 },
          grossSalesPaise: { $sum: "$subtotalPaise" },
        },
      },
      { $sort: { orderCount: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          vendorId: "$_id",
          vendorName: { $ifNull: ["$vendorName", "Vendor"] },
          orderCount: 1,
          grossSalesPaise: 1,
        },
      },
    ]),
  ]);

  return {
    range,
    byStatus,
    averageOrderValuePaise: Math.round(aovAgg[0]?.averageOrderValuePaise || 0),
    validOrderCount: aovAgg[0]?.validOrderCount || 0,
    ordersOverTime,
    byVendor,
  };
}

export async function getAdminVendorAnalytics(query = {}) {
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);
  const limit = Math.min(Number(query.limit) || 10, 50);

  const [topVendors, approvalStats] = await Promise.all([
    VendorOrder.aggregate([
      { $match: { ...dateMatch, fulfilmentStatus: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: "$vendorId",
          vendorName: { $first: "$vendorName" },
          orderCount: { $sum: 1 },
          grossSalesPaise: { $sum: "$subtotalPaise" },
          commissionPaise: { $sum: "$commissionAmountPaise" },
          vendorEarningsPaise: { $sum: "$vendorEarningsPaise" },
        },
      },
      { $sort: { grossSalesPaise: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          vendorId: "$_id",
          vendorName: { $ifNull: ["$vendorName", "Vendor"] },
          orderCount: 1,
          grossSalesPaise: 1,
          commissionPaise: 1,
          vendorEarningsPaise: 1,
        },
      },
    ]),
    VendorProfile.aggregate([
      { $group: { _id: "$approvalStatus", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
  ]);

  return { range, topVendors, approvalStats };
}

export async function getAdminProductAnalytics(query = {}) {
  const limit = Math.min(Number(query.limit) || 10, 50);

  const [bestSelling, lowStockCount, outOfStockCount, activeCount, inactiveCount, categoryDist] =
    await Promise.all([
      Product.find({ isActive: true })
        .select("productName sku salesCount stock lowStockThreshold pricePaise")
        .sort({ salesCount: -1, createdAt: -1 })
        .limit(limit)
        .lean(),
      Product.countDocuments({
        isActive: true,
        stock: { $gt: 0 },
        $expr: { $lte: ["$stock", "$lowStockThreshold"] },
      }),
      Product.countDocuments({ isActive: true, stock: 0 }),
      Product.countDocuments({ isActive: true, approvalStatus: "Approved", productStatus: "Active" }),
      Product.countDocuments({
        $or: [
          { isActive: false },
          { approvalStatus: { $ne: "Approved" } },
          { productStatus: { $ne: "Active" } },
        ],
      }),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: "$categoryId",
            categoryName: { $first: { $ifNull: ["$category.name", "Uncategorized"] } },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $project: { _id: 0, categoryName: 1, count: 1 } },
      ]),
    ]);

  return {
    bestSellingProducts: bestSelling.map((p) => ({
      productId: p._id,
      productName: p.productName,
      sku: p.sku,
      salesCount: p.salesCount || 0,
      stock: p.stock,
      pricePaise: p.pricePaise,
    })),
    inventorySummary: {
      lowStockCount,
      outOfStockCount,
      activeCount,
      inactiveCount,
    },
    categoryDistribution: categoryDist,
  };
}

export async function getAdminRevenueAnalytics(query = {}) {
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);

  const [voTotals, paymentStats, revenueTrend] = await Promise.all([
    VendorOrder.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: null,
          gmvPaise: {
            $sum: {
              $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$subtotalPaise", 0],
            },
          },
          platformCommissionPaise: {
            $sum: {
              $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$commissionAmountPaise", 0],
            },
          },
          vendorEarningsPaise: {
            $sum: {
              $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$vendorEarningsPaise", 0],
            },
          },
          refundedOrReturnedPaise: {
            $sum: {
              $cond: [
                { $in: ["$fulfilmentStatus", ["Cancelled", "Returned"]] },
                "$subtotalPaise",
                0,
              ],
            },
          },
        },
      },
    ]),
    Payment.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          amountPaise: { $sum: "$amountPaise" },
        },
      },
      { $project: { _id: 0, status: "$_id", count: 1, amountPaise: 1 } },
    ]),
    VendorOrder.aggregate([
      { $match: { ...dateMatch, fulfilmentStatus: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          gmvPaise: { $sum: "$subtotalPaise" },
          commissionPaise: { $sum: "$commissionAmountPaise" },
          vendorEarningsPaise: { $sum: "$vendorEarningsPaise" },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          period: "$_id",
          gmvPaise: 1,
          commissionPaise: 1,
          vendorEarningsPaise: 1,
        },
      },
    ]),
  ]);

  const totals = voTotals[0] || {};
  return {
    range,
    revenue: {
      gmvPaise: totals.gmvPaise || 0,
      platformCommissionPaise: totals.platformCommissionPaise || 0,
      vendorEarningsPaise: totals.vendorEarningsPaise || 0,
      refundedOrReturnedPaise: totals.refundedOrReturnedPaise || 0,
    },
    paymentBreakdown: paymentStats,
    revenueTrend,
  };
}

/* ============================================================================
 * VENDOR ANALYTICS (Scoped strictly to authenticated vendorProfile._id)
 * ============================================================================ */

function assertVendorProfile(vendorProfile) {
  if (!vendorProfile?._id) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Vendor business profile is required to view vendor analytics."
    );
  }
  return new mongoose.Types.ObjectId(vendorProfile._id);
}

export async function getVendorOverviewAnalytics(vendorProfile, query = {}) {
  const vendorId = assertVendorProfile(vendorProfile);
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);

  const [orderAgg, totalProducts, activeProducts, lowStockProducts, outOfStockProducts] =
    await Promise.all([
      VendorOrder.aggregate([
        { $match: { vendorId, ...dateMatch } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            pendingOrders: {
              $sum: { $cond: [{ $eq: ["$fulfilmentStatus", "Pending"] }, 1, 0] },
            },
            processingOrders: {
              $sum: {
                $cond: [{ $in: ["$fulfilmentStatus", ["Confirmed", "Processing"]] }, 1, 0],
              },
            },
            shippedOrders: {
              $sum: { $cond: [{ $eq: ["$fulfilmentStatus", "Shipped"] }, 1, 0] },
            },
            deliveredOrders: {
              $sum: { $cond: [{ $eq: ["$fulfilmentStatus", "Delivered"] }, 1, 0] },
            },
            grossSalesPaise: {
              $sum: {
                $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$subtotalPaise", 0],
              },
            },
            platformCommissionPaise: {
              $sum: {
                $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$commissionAmountPaise", 0],
              },
            },
            netVendorEarningsPaise: {
              $sum: {
                $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$vendorEarningsPaise", 0],
              },
            },
          },
        },
      ]),
      Product.countDocuments({ vendorId }),
      Product.countDocuments({
        vendorId,
        isActive: true,
        approvalStatus: "Approved",
        productStatus: "Active",
      }),
      Product.countDocuments({
        vendorId,
        isActive: true,
        stock: { $gt: 0 },
        $expr: { $lte: ["$stock", "$lowStockThreshold"] },
      }),
      Product.countDocuments({ vendorId, isActive: true, stock: 0 }),
    ]);

  const summary = orderAgg[0] || {};
  return {
    range,
    overview: {
      totalOrders: summary.totalOrders || 0,
      pendingOrders: summary.pendingOrders || 0,
      processingOrders: summary.processingOrders || 0,
      shippedOrders: summary.shippedOrders || 0,
      deliveredOrders: summary.deliveredOrders || 0,
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      grossSalesPaise: summary.grossSalesPaise || 0,
      platformCommissionPaise: summary.platformCommissionPaise || 0,
      netVendorEarningsPaise: summary.netVendorEarningsPaise || 0,
    },
  };
}

export async function getVendorSalesAnalytics(vendorProfile, query = {}) {
  const vendorId = assertVendorProfile(vendorProfile);
  const range = resolveDateRange(query);
  const granularity = query.granularity || "daily";
  const format = getDateGroupFormat(granularity);

  const series = await VendorOrder.aggregate([
    {
      $match: {
        vendorId,
        ...buildCreatedAtMatch(range),
        fulfilmentStatus: { $ne: "Cancelled" },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format, date: "$createdAt", timezone: "UTC" } },
        salesPaise: { $sum: "$subtotalPaise" },
        earningsPaise: { $sum: "$vendorEarningsPaise" },
        orderCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        period: "$_id",
        salesPaise: 1,
        earningsPaise: 1,
        orderCount: 1,
      },
    },
  ]);

  return { range, granularity, series };
}

export async function getVendorProductAnalytics(vendorProfile, query = {}) {
  const vendorId = assertVendorProfile(vendorProfile);
  const limit = Math.min(Number(query.limit) || 10, 50);

  const [bestSelling, lowStockAlerts, outOfStockAlerts] = await Promise.all([
    Product.find({ vendorId })
      .select("productName sku salesCount stock lowStockThreshold pricePaise")
      .sort({ salesCount: -1, createdAt: -1 })
      .limit(limit)
      .lean(),
    Product.find({
      vendorId,
      isActive: true,
      stock: { $gt: 0 },
      $expr: { $lte: ["$stock", "$lowStockThreshold"] },
    })
      .select("productName sku stock lowStockThreshold")
      .limit(10)
      .lean(),
    Product.find({ vendorId, isActive: true, stock: 0 })
      .select("productName sku stock")
      .limit(10)
      .lean(),
  ]);

  return {
    bestSellingProducts: bestSelling.map((p) => ({
      productId: p._id,
      productName: p.productName,
      sku: p.sku,
      salesCount: p.salesCount || 0,
      stock: p.stock,
      pricePaise: p.pricePaise,
    })),
    lowStockAlerts,
    outOfStockAlerts,
  };
}

export async function getVendorOrderAnalytics(vendorProfile, query = {}) {
  const vendorId = assertVendorProfile(vendorProfile);
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);

  const [byStatus, aovAgg, recentOrders] = await Promise.all([
    VendorOrder.aggregate([
      { $match: { vendorId, ...dateMatch } },
      { $group: { _id: "$fulfilmentStatus", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
    VendorOrder.aggregate([
      { $match: { vendorId, ...dateMatch, fulfilmentStatus: { $ne: "Cancelled" } } },
      {
        $group: {
          _id: null,
          averageOrderValuePaise: { $avg: "$subtotalPaise" },
        },
      },
    ]),
    VendorOrder.find({ vendorId })
      .select("vendorOrderNumber fulfilmentStatus subtotalPaise vendorEarningsPaise createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    range,
    byStatus,
    averageOrderValuePaise: Math.round(aovAgg[0]?.averageOrderValuePaise || 0),
    recentOrders,
  };
}

export async function getVendorEarningsAnalytics(vendorProfile, query = {}) {
  const vendorId = assertVendorProfile(vendorProfile);
  const range = resolveDateRange(query);
  const dateMatch = buildCreatedAtMatch(range);

  const [agg] = await VendorOrder.aggregate([
    { $match: { vendorId, ...dateMatch } },
    {
      $group: {
        _id: null,
        grossItemRevenuePaise: {
          $sum: {
            $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$subtotalPaise", 0],
          },
        },
        commissionDeductedPaise: {
          $sum: {
            $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$commissionAmountPaise", 0],
          },
        },
        netVendorEarningsPaise: {
          $sum: {
            $cond: [{ $ne: ["$fulfilmentStatus", "Cancelled"] }, "$vendorEarningsPaise", 0],
          },
        },
        refundAdjustmentsPaise: {
          $sum: {
            $cond: [
              { $in: ["$fulfilmentStatus", ["Cancelled", "Returned"]] },
              "$vendorEarningsPaise",
              0,
            ],
          },
        },
      },
    },
  ]);

  return {
    range,
    earnings: {
      grossItemRevenuePaise: agg?.grossItemRevenuePaise || 0,
      commissionDeductedPaise: agg?.commissionDeductedPaise || 0,
      refundAdjustmentsPaise: agg?.refundAdjustmentsPaise || 0,
      netVendorEarningsPaise: agg?.netVendorEarningsPaise || 0,
    },
  };
}

/* ============================================================================
 * CUSTOMER ANALYTICS (Scoped strictly to authenticated customerId)
 * ============================================================================ */

export async function getCustomerOverviewAnalytics(customerId, query = {}) {
  const range = resolveDateRange(query);
  const userObjectId = new mongoose.Types.ObjectId(customerId);
  const dateMatch = buildCreatedAtMatch(range);

  const [orderAgg, wishlist, recentNotifications, recentOrders] = await Promise.all([
    Order.aggregate([
      { $match: { customerId: userObjectId, ...dateMatch } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pendingOrders: {
            $sum: {
              $cond: [{ $in: ["$orderStatus", ["Pending", "Confirmed", "Processing", "Shipped"]] }, 1, 0],
            },
          },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "Delivered"] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ["$orderStatus", "Cancelled"] }, 1, 0] },
          },
          totalCompletedPurchasesPaise: {
            $sum: {
              $cond: [{ $eq: ["$orderStatus", "Delivered"] }, "$totalAmountPaise", 0],
            },
          },
        },
      },
    ]),
    Wishlist.findOne({ customerId: userObjectId }).select("products").lean(),
    Notification.find({ userId: userObjectId }).sort({ createdAt: -1 }).limit(5).lean(),
    Order.find({ customerId: userObjectId })
      .select("orderNumber orderStatus paymentStatus totalAmountPaise createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const summary = orderAgg[0] || {};
  return {
    range,
    overview: {
      totalOrders: summary.totalOrders || 0,
      pendingOrders: summary.pendingOrders || 0,
      deliveredOrders: summary.deliveredOrders || 0,
      cancelledOrders: summary.cancelledOrders || 0,
      totalCompletedPurchasesPaise: summary.totalCompletedPurchasesPaise || 0,
      wishlistCount: wishlist?.products?.length || 0,
    },
    recentOrders,
    recentNotifications,
  };
}

export async function getCustomerOrderAnalytics(customerId, query = {}) {
  const range = resolveDateRange(query);
  const userObjectId = new mongoose.Types.ObjectId(customerId);
  const dateMatch = buildCreatedAtMatch(range);

  const [byStatus, purchaseHistory] = await Promise.all([
    Order.aggregate([
      { $match: { customerId: userObjectId, ...dateMatch } },
      { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
    Order.aggregate([
      {
        $match: {
          customerId: userObjectId,
          ...dateMatch,
          orderStatus: { $ne: "Cancelled" },
          paymentStatus: { $ne: "Failed" },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          spentPaise: { $sum: "$totalAmountPaise" },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          period: "$_id",
          spentPaise: 1,
          orderCount: 1,
        },
      },
    ]),
  ]);

  return { range, byStatus, purchaseHistory };
}
