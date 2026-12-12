import crypto from "node:crypto";
import mongoose from "mongoose";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import { Cart } from "../models/Cart.model.js";
import { Order } from "../models/Order.model.js";
import { Payment } from "../models/Payment.model.js";
import { Product } from "../models/Product.model.js";
import { VendorOrder } from "../models/VendorOrder.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { restoreStockForItems } from "./order.service.js";
import { createPersistentNotification } from "./notification.service.js";
import { getVendorRoom, SOCKET_SERVER_EVENTS } from "../sockets/socketEvents.js";
import { ApiError } from "../utils/ApiError.js";

function assertValidObjectId(id, label = "payment") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

export async function simulatePaymentForOrder(customerUser, payload) {
  assertValidObjectId(payload.orderId, "order");

  const order = await Order.findById(payload.orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found.");
  }

  if (String(order.customerId) !== String(customerUser._id)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only pay for your own orders."
    );
  }

  if (order.orderStatus === "Cancelled" || order.orderStatus === "Returned") {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Cannot process simulated payment on a ${order.orderStatus} order.`
    );
  }

  if (order.paymentStatus === "Paid" || order.paymentStatus === "Refunded") {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      `Payment is already marked as ${order.paymentStatus} for Order ${order.orderNumber}.`
    );
  }

  const payment =
    (order.paymentId ? await Payment.findById(order.paymentId) : null) ||
    (await Payment.findOne({ orderId: order._id }));

  const paymentMethod = payload.paymentMethod || order.paymentMethod || "simulated";
  const channelLabel =
    paymentMethod === "simulated_upi"
      ? "Simulated UPI"
      : paymentMethod === "simulated_card"
      ? "Simulated Test Card"
      : paymentMethod === "cash_on_delivery"
      ? "Cash on Delivery (Simulated)"
      : "Simulated Academic Gateway";

  const txRef = `SIM-${Date.now().toString().slice(-6)}-${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;

  if (payload.paymentOutcome === "failure") {
    const failureReason = "Simulated payment declined during retry attempt.";
    if (payment) {
      payment.paymentStatus = "Failed";
      payment.paymentMethod = paymentMethod;
      payment.transactionReference = txRef;
      payment.failureReason = failureReason;
      payment.failedAt = new Date();
      payment.paymentDetailsSummary = {
        channelLabel,
        referenceHint: payload.simulationHint?.trim() || "Academic Failure Test",
      };
      await payment.save();
    }
    order.paymentStatus = "Failed";
    order.paymentMethod = paymentMethod;
    await order.save();

    await createPersistentNotification({
      userId: customerUser._id,
      title: "Payment failed",
      message: `Simulated payment attempt failed for Order ${order.orderNumber}.`,
      type: "order",
      relatedOrderId: order._id,
    });

    throw new ApiError(
      HTTP_STATUS.PAYMENT_REQUIRED,
      `Simulated payment failed for Order ${order.orderNumber}. Stock remains untouched.`,
      [],
      {
        order: order.toObject(),
        payment: payment?.toObject() || null,
      }
    );
  }

  // Payment succeeded: if stock was NOT yet deducted (retrying an earlier Failed checkout), deduct safely now!
  if (!order.stockDeducted) {
    const deducted = [];
    try {
      for (const snap of order.productSnapshots) {
        const updatedProd = await Product.findOneAndUpdate(
          {
            _id: snap.productId,
            isActive: true,
            approvalStatus: "Approved",
            productStatus: { $nin: ["Draft", "Archived"] },
            stock: { $gte: snap.quantity },
          },
          {
            $inc: { stock: -snap.quantity, salesCount: snap.quantity },
            $push: {
              inventoryHistory: {
                previousStock: snap.quantity,
                newStock: 0,
                delta: -snap.quantity,
                reason: `Payment completed for Order ${order.orderNumber}`,
                updatedBy: customerUser._id,
                changedAt: new Date(),
              },
            },
          },
          { returnDocument: "after" }
        );
        if (!updatedProd) {
          throw new ApiError(
            HTTP_STATUS.CONFLICT,
            `Insufficient stock for "${snap.productName}" while settling failed payment.`
          );
        }
        deducted.push({ productId: snap.productId, quantity: snap.quantity });
      }
    } catch (err) {
      await restoreStockForItems(
        deducted,
        `Rollback on failed retry settlement (${order.orderNumber})`,
        customerUser._id
      );
      throw err;
    }

    order.stockDeducted = true;
    await VendorOrder.updateMany(
      { orderId: order._id },
      { $set: { stockDeducted: true } }
    );
    await Cart.updateOne({ customerId: customerUser._id }, { $set: { items: [] } });
  }

  let updatedPayment = payment;
  if (updatedPayment) {
    updatedPayment.paymentStatus = "Paid";
    updatedPayment.paymentMethod = paymentMethod;
    updatedPayment.providerType = "academic_simulator";
    updatedPayment.transactionReference = txRef;
    updatedPayment.failureReason = null;
    updatedPayment.paidAt = new Date();
    updatedPayment.paymentDetailsSummary = {
      channelLabel,
      referenceHint: payload.simulationHint?.trim() || "Academic Success Simulation",
    };
    await updatedPayment.save();
  } else {
    updatedPayment = await Payment.create({
      orderId: order._id,
      customerId: customerUser._id,
      amountPaise: order.totalAmountPaise,
      paymentStatus: "Paid",
      paymentMethod,
      providerType: "academic_simulator",
      transactionReference: txRef,
      isSimulated: true,
      paidAt: new Date(),
      paymentDetailsSummary: {
        channelLabel,
        referenceHint: payload.simulationHint?.trim() || "Academic Success Simulation",
      },
    });
    order.paymentId = updatedPayment._id;
  }

  order.paymentStatus = "Paid";
  order.paymentMethod = paymentMethod;
  await order.save();

  await createPersistentNotification({
    userId: customerUser._id,
    title: "Payment successful",
    message: `Simulated payment succeeded (${txRef}) for Order ${order.orderNumber}.`,
    type: "order",
    relatedEntityType: "Order",
    relatedEntityId: order._id,
    relatedOrderId: order._id,
    metadata: { orderNumber: order.orderNumber, paymentStatus: "Paid" },
    socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
    eventPayload: { orderId: String(order._id), paymentStatus: "Paid" },
  });

  const subOrders = await VendorOrder.find({ orderId: order._id }).select("vendorId").lean();
  const vendorIds = subOrders.map((s) => s.vendorId);
  const vendorProfiles = await VendorProfile.find({ _id: { $in: vendorIds } })
    .select("userId businessName")
    .lean();

  for (const vp of vendorProfiles) {
    await createPersistentNotification({
      userId: vp.userId,
      title: "Paid order ready for fulfilment",
      message: `Payment settled for Order ${order.orderNumber}. Sub-order is ready for confirmation.`,
      type: "order",
      relatedEntityType: "VendorOrder",
      relatedEntityId: order._id,
      relatedOrderId: order._id,
      metadata: { orderNumber: order.orderNumber, paymentStatus: "Paid" },
      socketEvent: SOCKET_SERVER_EVENTS.VENDOR_ORDER_RECEIVED,
      extraRooms: [getVendorRoom(vp._id)],
      eventPayload: { orderId: String(order._id), paymentStatus: "Paid" },
    });
  }

  const populatedOrder = await Order.findById(order._id)
    .populate("subOrders")
    .populate("paymentId")
    .lean();

  return {
    order: populatedOrder,
    payment: updatedPayment.toObject(),
  };
}

export async function getPaymentById(paymentId, actorUser) {
  assertValidObjectId(paymentId, "payment");

  const payment = await Payment.findById(paymentId)
    .populate("orderId", "orderNumber orderStatus totalAmountPaise paymentStatus")
    .lean();

  if (!payment) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Payment record not found.");
  }

  if (
    actorUser.role !== "admin" &&
    String(payment.customerId) !== String(actorUser._id)
  ) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only view your own payment records."
    );
  }

  return { payment };
}
