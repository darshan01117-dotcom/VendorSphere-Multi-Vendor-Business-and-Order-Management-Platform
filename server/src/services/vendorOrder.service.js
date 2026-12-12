import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  canVendorTransitionOrder,
  deriveParentOrderStatus,
} from "../constants/orderWorkflow.js";
import { Order } from "../models/Order.model.js";
import { Payment } from "../models/Payment.model.js";
import { Review } from "../models/Review.model.js";
import { VendorOrder } from "../models/VendorOrder.model.js";
import { restoreStockForItems } from "./order.service.js";
import { createPersistentNotification } from "./notification.service.js";
import { SOCKET_SERVER_EVENTS } from "../sockets/socketEvents.js";
import { ApiError } from "../utils/ApiError.js";

function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertValidObjectId(id, label = "vendor order") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

export async function listMyVendorOrders(vendorProfileId, query = {}) {
  const { status, search, page = 1, limit = 10 } = query;
  const filter = { vendorId: vendorProfileId };

  if (status && status !== "all") {
    filter.fulfilmentStatus = status;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ vendorOrderNumber: safeRegex }];
  }

  const skip = (page - 1) * limit;

  const [vendorOrders, total, totalEarningsAgg] = await Promise.all([
    VendorOrder.find(filter)
      .populate("orderId", "orderNumber paymentStatus paymentMethod orderStatus createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    VendorOrder.countDocuments(filter),
    VendorOrder.aggregate([
      {
        $match: {
          vendorId: new mongoose.Types.ObjectId(vendorProfileId),
          fulfilmentStatus: { $nin: ["Cancelled", "Returned"] },
        },
      },
      {
        $group: {
          _id: null,
          totalSubtotalPaise: { $sum: "$subtotalPaise" },
          totalCommissionPaise: { $sum: "$commissionAmountPaise" },
          totalEarningsPaise: { $sum: "$vendorEarningsPaise" },
        },
      },
    ]),
  ]);

  const metrics = totalEarningsAgg[0] || {
    totalSubtotalPaise: 0,
    totalCommissionPaise: 0,
    totalEarningsPaise: 0,
  };

  return {
    vendorOrders,
    summary: {
      totalSubtotalPaise: metrics.totalSubtotalPaise,
      totalCommissionPaise: metrics.totalCommissionPaise,
      totalEarningsPaise: metrics.totalEarningsPaise,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getVendorOrderById(vendorOrderId, vendorProfileId) {
  assertValidObjectId(vendorOrderId, "vendor order");

  const vendorOrder = await VendorOrder.findById(vendorOrderId)
    .populate("orderId", "orderNumber paymentStatus paymentMethod orderStatus createdAt")
    .lean();

  if (!vendorOrder) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor order not found.");
  }

  if (String(vendorOrder.vendorId) !== String(vendorProfileId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only view your own vendor sub-orders."
    );
  }

  return { vendorOrder };
}

export async function updateVendorOrderStatus(
  vendorOrderId,
  actorUser,
  vendorProfileId,
  payload
) {
  assertValidObjectId(vendorOrderId, "vendor order");

  const sub = await VendorOrder.findById(vendorOrderId);
  if (!sub) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Vendor order not found.");
  }

  if (String(sub.vendorId) !== String(vendorProfileId)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you cannot update another vendor's sub-order."
    );
  }

  const parentOrder = await Order.findById(sub.orderId);
  if (!parentOrder) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Parent order not found.");
  }

  const nextStatus = payload.status;
  if (
    parentOrder.paymentStatus === "Failed" &&
    nextStatus !== "Cancelled"
  ) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Cannot advance fulfilment while the order payment status is Failed."
    );
  }

  if (!canVendorTransitionOrder(sub.fulfilmentStatus, nextStatus)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Invalid status transition from "${sub.fulfilmentStatus}" to "${nextStatus}".`
    );
  }

  // Handle stock restoration when vendor cancels before dispatch
  if (nextStatus === "Cancelled" && sub.stockDeducted && !sub.stockRestored) {
    await restoreStockForItems(
      sub.productSnapshots.map((s) => ({ productId: s.productId, quantity: s.quantity })),
      `Vendor cancelled sub-order ${sub.vendorOrderNumber}`,
      actorUser._id
    );
    sub.stockRestored = true;
  }

  if (payload.trackingInfo) {
    sub.trackingInfo = {
      ...(sub.trackingInfo?.toObject?.() || sub.trackingInfo || {}),
      ...payload.trackingInfo,
      dispatchedAt:
        nextStatus === "Shipped"
          ? sub.trackingInfo?.dispatchedAt || new Date()
          : sub.trackingInfo?.dispatchedAt || null,
    };
  } else if (nextStatus === "Shipped" && !sub.trackingInfo?.dispatchedAt) {
    sub.trackingInfo = {
      ...(sub.trackingInfo?.toObject?.() || sub.trackingInfo || {}),
      dispatchedAt: new Date(),
    };
  }

  sub.fulfilmentStatus = nextStatus;
  sub.statusHistory.push({
    status: nextStatus,
    updatedBy: actorUser._id,
    note: payload.note?.trim() || `Vendor marked sub-order as ${nextStatus}`,
    changedAt: new Date(),
  });
  await sub.save();

  // Recompute parent Order aggregate status from all child VendorOrders
  const allSubOrders = await VendorOrder.find({ orderId: parentOrder._id });
  parentOrder.orderStatus = deriveParentOrderStatus(allSubOrders);

  if (nextStatus === "Delivered") {
    // Enable verified-purchase review badge eligibility for delivered items
    const deliveredProductIds = sub.productSnapshots.map((item) => item.productId);
    await Review.updateMany(
      { customerId: sub.customerId, productId: { $in: deliveredProductIds } },
      { $set: { isVerifiedPurchase: true } }
    );
  }

  // If COD payment was Pending and all active sub-orders are Delivered, settle payment to Paid
  const activeSubs = allSubOrders.filter((s) => s.fulfilmentStatus !== "Cancelled");
  if (
    parentOrder.paymentMethod === "cash_on_delivery" &&
    parentOrder.paymentStatus === "Pending" &&
    activeSubs.length > 0 &&
    activeSubs.every((s) => s.fulfilmentStatus === "Delivered")
  ) {
    parentOrder.paymentStatus = "Paid";
    if (parentOrder.paymentId) {
      await Payment.updateOne(
        { _id: parentOrder.paymentId },
        { $set: { paymentStatus: "Paid", paidAt: new Date() } }
      );
    }
  }

  // If all sub-orders ended up Cancelled or Returned while Paid -> simulate refund
  if (
    parentOrder.paymentStatus === "Paid" &&
    (parentOrder.orderStatus === "Cancelled" || parentOrder.orderStatus === "Returned") &&
    parentOrder.paymentId
  ) {
    parentOrder.paymentStatus = "Refunded";
    await Payment.updateOne(
      { _id: parentOrder.paymentId },
      { $set: { paymentStatus: "Refunded" } }
    );
  }

  await parentOrder.save();

  // Persist customer notification for significant milestones
  const notifTitles = {
    Confirmed: "Vendor confirmed your order",
    Processing: "Order is being processed",
    Shipped: "Order shipped",
    Delivered: "Order delivered",
    Cancelled: "Vendor cancelled sub-order",
    Returned: "Return processed",
  };
  if (notifTitles[nextStatus]) {
    await createPersistentNotification({
      userId: sub.customerId,
      title: notifTitles[nextStatus],
      message: `${sub.vendorName || "Vendor"} updated sub-order ${sub.vendorOrderNumber} inside ${parentOrder.orderNumber} to "${nextStatus}".`,
      type: "order",
      relatedEntityType: "Order",
      relatedEntityId: parentOrder._id,
      relatedOrderId: parentOrder._id,
      metadata: {
        orderNumber: parentOrder.orderNumber,
        vendorOrderNumber: sub.vendorOrderNumber,
        fulfilmentStatus: nextStatus,
      },
      socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
      eventPayload: {
        orderId: String(parentOrder._id),
        vendorOrderId: String(sub._id),
        fulfilmentStatus: nextStatus,
        parentOrderStatus: parentOrder.orderStatus,
      },
    });
  }

  const refreshed = await VendorOrder.findById(sub._id)
    .populate("orderId", "orderNumber paymentStatus paymentMethod orderStatus createdAt")
    .lean();

  return {
    vendorOrder: refreshed,
    parentOrderStatus: parentOrder.orderStatus,
  };
}
