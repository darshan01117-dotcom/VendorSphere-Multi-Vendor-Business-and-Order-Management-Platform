import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  canAdminOverrideOrder,
  deriveParentOrderStatus,
} from "../constants/orderWorkflow.js";
import { ActivityLog } from "../models/ActivityLog.model.js";
import { Order } from "../models/Order.model.js";
import { Payment } from "../models/Payment.model.js";
import { User } from "../models/User.model.js";
import { VendorOrder } from "../models/VendorOrder.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { recordActivityLog } from "./audit.service.js";
import { createPersistentNotification } from "./notification.service.js";
import { restoreStockForItems } from "./order.service.js";
import { ApiError } from "../utils/ApiError.js";

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "order") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

export async function listAdminOrders(query = {}) {
  const { search, orderStatus, paymentStatus, page = 1, limit = 12 } = query;
  const filter = {};

  if (orderStatus && orderStatus !== "all") {
    filter.orderStatus = orderStatus;
  }
  if (paymentStatus && paymentStatus !== "all") {
    filter.paymentStatus = paymentStatus;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    const matchedUsers = await User.find({
      $or: [{ name: safeRegex }, { email: safeRegex }],
    })
      .select("_id")
      .lean();
    const matchedUserIds = matchedUsers.map((u) => u._id);

    filter.$or = [
      { orderNumber: safeRegex },
      ...(matchedUserIds.length > 0 ? [{ customerId: { $in: matchedUserIds } }] : []),
    ];
  }

  const skip = (page - 1) * limit;

  const [
    orders,
    total,
    totalOrdersCount,
    pendingCount,
    deliveredCount,
    cancelledCount,
    paidRevenueAgg,
  ] = await Promise.all([
    Order.find(filter)
      .populate("customerId", "name email")
      .populate({
        path: "subOrders",
        select:
          "vendorOrderNumber vendorId vendorName fulfilmentStatus subtotalPaise commissionAmountPaise vendorEarningsPaise",
      })
      .populate("paymentId", "paymentStatus paymentMethod transactionReference isSimulated amountPaise")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: { $in: ["Pending", "Confirmed", "Processing", "Shipped"] } }),
    Order.countDocuments({ orderStatus: "Delivered" }),
    Order.countDocuments({ orderStatus: "Cancelled" }),
    Order.aggregate([
      { $match: { paymentStatus: "Paid" } },
      { $group: { _id: null, totalPaidPaise: { $sum: "$totalAmountPaise" } } },
    ]),
  ]);

  return {
    orders,
    summary: {
      totalOrders: totalOrdersCount,
      activeOrders: pendingCount,
      deliveredOrders: deliveredCount,
      cancelledOrders: cancelledCount,
      paidGrossPaise: paidRevenueAgg[0]?.totalPaidPaise || 0,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminOrderById(orderId) {
  assertValidObjectId(orderId, "order");

  const order = await Order.findById(orderId)
    .populate("customerId", "name email accountStatus")
    .populate({
      path: "subOrders",
      populate: { path: "vendorId", select: "businessName slug approvalStatus commissionRate" },
    })
    .populate("paymentId")
    .lean();

  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found.");
  }

  const auditLogs = await ActivityLog.find({
    entityType: "Order",
    entityId: order._id,
  })
    .populate("userId", "name email role")
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  return { order, auditLogs };
}

export async function overrideAdminOrderStatus(actorAdmin, orderId, payload) {
  assertValidObjectId(orderId, "order");

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found.");
  }

  const previousOrderStatus = order.orderStatus;
  const previousPaymentStatus = order.paymentStatus;
  const cleanReason = payload.reason.trim();

  if (payload.orderStatus) {
    if (payload.vendorOrderId) {
      assertValidObjectId(payload.vendorOrderId, "vendorOrder");
      const sub = await VendorOrder.findOne({
        _id: payload.vendorOrderId,
        orderId: order._id,
      });
      if (!sub) {
        throw new ApiError(HTTP_STATUS.NOT_FOUND, "Target vendor sub-order not found inside order.");
      }

      if (!canAdminOverrideOrder(sub.fulfilmentStatus, payload.orderStatus)) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Admin override blocked from "${sub.fulfilmentStatus}" to "${payload.orderStatus}".`
        );
      }

      if (
        (payload.orderStatus === "Cancelled" || payload.orderStatus === "Returned") &&
        sub.stockDeducted &&
        !sub.stockRestored
      ) {
        await restoreStockForItems(
          sub.productSnapshots.map((s) => ({ productId: s.productId, quantity: s.quantity })),
          `Admin override (${payload.orderStatus}) on ${sub.vendorOrderNumber}: ${cleanReason}`,
          actorAdmin._id
        );
        sub.stockRestored = true;
      }

      sub.fulfilmentStatus = payload.orderStatus;
      sub.statusHistory.push({
        status: payload.orderStatus,
        updatedBy: actorAdmin._id,
        note: `Admin override: ${cleanReason}`,
        changedAt: new Date(),
      });
      await sub.save();

      const allSubs = await VendorOrder.find({ orderId: order._id });
      order.orderStatus = deriveParentOrderStatus(allSubs);
    } else {
      if (!canAdminOverrideOrder(order.orderStatus, payload.orderStatus)) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Admin override blocked from "${order.orderStatus}" to "${payload.orderStatus}".`
        );
      }

      const subOrders = await VendorOrder.find({ orderId: order._id });
      for (const sub of subOrders) {
        if (
          (payload.orderStatus === "Cancelled" || payload.orderStatus === "Returned") &&
          sub.stockDeducted &&
          !sub.stockRestored
        ) {
          await restoreStockForItems(
            sub.productSnapshots.map((s) => ({ productId: s.productId, quantity: s.quantity })),
            `Admin parent override (${payload.orderStatus}) on ${order.orderNumber}`,
            actorAdmin._id
          );
          sub.stockRestored = true;
        }
        if (sub.fulfilmentStatus !== "Cancelled" && sub.fulfilmentStatus !== "Returned") {
          sub.fulfilmentStatus = payload.orderStatus;
          sub.statusHistory.push({
            status: payload.orderStatus,
            updatedBy: actorAdmin._id,
            note: `Admin order override: ${cleanReason}`,
            changedAt: new Date(),
          });
          await sub.save();
        }
      }
      order.orderStatus = deriveParentOrderStatus(subOrders);
    }
  }

  if (payload.paymentStatus) {
    order.paymentStatus = payload.paymentStatus;
    if (order.paymentId) {
      await Payment.updateOne(
        { _id: order.paymentId },
        {
          $set: {
            paymentStatus: payload.paymentStatus,
            ...(payload.paymentStatus === "Paid" ? { paidAt: new Date() } : {}),
          },
        }
      );
    }
  }

  await order.save();

  await recordActivityLog({
    userId: actorAdmin._id,
    action: "ADMIN_ORDER_OVERRIDE",
    entityType: "Order",
    entityId: order._id,
    description: `Admin overrode Order ${order.orderNumber} (${previousOrderStatus}/${previousPaymentStatus} -> ${order.orderStatus}/${order.paymentStatus}).`,
    metadata: {
      previousOrderStatus,
      nextOrderStatus: order.orderStatus,
      previousPaymentStatus,
      nextPaymentStatus: order.paymentStatus,
      vendorOrderId: payload.vendorOrderId || null,
      reason: cleanReason,
    },
  });

  await createPersistentNotification({
    userId: order.customerId,
    title: "Order updated by administrator",
    message: `Order ${order.orderNumber} status updated to "${order.orderStatus}" (Payment: ${order.paymentStatus}). Reason: ${cleanReason}`,
    type: "order",
    relatedOrderId: order._id,
  });

  const subOrdersList = await VendorOrder.find({ orderId: order._id }).select("vendorId").lean();
  const vendorProfiles = await VendorProfile.find({
    _id: { $in: subOrdersList.map((s) => s.vendorId) },
  })
    .select("userId")
    .lean();
  for (const vp of vendorProfiles) {
    await createPersistentNotification({
      userId: vp.userId,
      title: "Admin order override notice",
      message: `Administrator updated Order ${order.orderNumber} status to "${order.orderStatus}".`,
      type: "order",
      relatedOrderId: order._id,
    });
  }

  return getAdminOrderById(order._id);
}
