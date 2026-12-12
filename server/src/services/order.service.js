import crypto from "node:crypto";
import mongoose from "mongoose";
import { checkTransactionSupport } from "../config/db.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import {
  canCustomerCancelOrder,
  canCustomerRequestReturn,
  deriveParentOrderStatus,
} from "../constants/orderWorkflow.js";
import { Address } from "../models/Address.model.js";
import { Cart } from "../models/Cart.model.js";
import { Coupon } from "../models/Coupon.model.js";
import { Order } from "../models/Order.model.js";
import { Payment } from "../models/Payment.model.js";
import { Product } from "../models/Product.model.js";
import { VendorOrder } from "../models/VendorOrder.model.js";
import { VendorProfile } from "../models/VendorProfile.model.js";
import { recordActivityLog } from "./audit.service.js";
import { createPersistentNotification } from "./notification.service.js";
import {
  getUserRoom,
  getVendorRoom,
  SOCKET_SERVER_EVENTS,
} from "../sockets/socketEvents.js";
import { ApiError } from "../utils/ApiError.js";
import {
  calculateCouponDiscountPaise,
  calculateShippingFeePaise,
  calculateVendorCommissionPaise,
} from "../utils/money.js";

const inFlightCheckoutKeys = new Map();

function assertValidObjectId(id, label = "record") {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid ${label} ID format.`);
  }
}

function generateOrderNumber() {
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `VS-${Date.now().toString().slice(-6)}-${rand}`;
}

function generateTransactionReference(method = "simulated") {
  const prefix = method === "cash_on_delivery" ? "COD" : "SIM";
  return `${prefix}-${Date.now().toString().slice(-6)}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

function getChannelSummary(paymentMethod, simulationHint) {
  const labels = {
    simulated: "Simulated Academic Gateway",
    simulated_upi: "Simulated UPI",
    simulated_card: "Simulated Test Card",
    cash_on_delivery: "Cash on Delivery (Simulated)",
  };
  return {
    channelLabel: labels[paymentMethod] || "Simulated Academic Gateway",
    referenceHint: simulationHint?.trim() || "Academic Simulation Only (No Real Money)",
  };
}

/**
 * Restores stock atomically across a list of deducted { productId, quantity, orderNumber } records
 * when a standalone MongoDB checkout or cancellation reverses an inventory change.
 */
export async function restoreStockForItems(items = [], reason = "Order rollback/cancellation", actorUserId = null) {
  for (const entry of items) {
    const prod = await Product.findOneAndUpdate(
      { _id: entry.productId },
      {
        $inc: { stock: entry.quantity, salesCount: -entry.quantity },
      },
      { returnDocument: "after" }
    );
    if (prod) {
      if (prod.salesCount < 0) {
        prod.salesCount = 0;
      }
      prod.inventoryHistory.push({
        previousStock: prod.stock - entry.quantity,
        newStock: prod.stock,
        delta: entry.quantity,
        reason,
        updatedBy: actorUserId,
        changedAt: new Date(),
      });
      await prod.save();
    }
  }
}

async function resolveShippingAddressSnapshot(customerId, payload) {
  if (payload.addressId) {
    assertValidObjectId(payload.addressId, "address");
    const addr = await Address.findOne({ _id: payload.addressId, customerId }).lean();
    if (!addr) {
      throw new ApiError(
        HTTP_STATUS.NOT_FOUND,
        "Selected delivery address was not found in your address book."
      );
    }
    return {
      label: addr.label || "Home",
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine: addr.addressLine,
      addressLine2: addr.addressLine2 || "",
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || "India",
    };
  }

  const raw = payload.shippingAddress;
  return {
    label: raw.label || "Home",
    fullName: raw.fullName,
    phone: raw.phone,
    addressLine: raw.addressLine,
    addressLine2: raw.addressLine2 || "",
    city: raw.city,
    state: raw.state,
    postalCode: raw.postalCode,
    country: raw.country || "India",
  };
}

async function resolveCoupon(couponCode, subtotalPaise, session = null) {
  if (!couponCode || !couponCode.trim()) {
    return { coupon: null, discountPaise: 0 };
  }
  const normalizedCode = couponCode.trim().toUpperCase();
  const query = Coupon.findOne({ code: normalizedCode });
  if (session) query.session(session);
  const coupon = await query.lean();

  if (!coupon || !coupon.isActive) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Coupon "${normalizedCode}" is invalid or inactive.`);
  }
  if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date()) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Coupon "${normalizedCode}" has expired.`);
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Coupon "${normalizedCode}" usage limit reached.`);
  }
  if (subtotalPaise < (coupon.minimumOrderAmountPaise || 0)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Coupon "${normalizedCode}" requires a minimum order subtotal of ₹${Math.ceil(
        coupon.minimumOrderAmountPaise / 100
      )}.`
    );
  }

  const discountPaise = calculateCouponDiscountPaise(coupon, subtotalPaise);
  return { coupon, discountPaise };
}

async function loadPopulatedOrder(orderId) {
  return Order.findById(orderId)
    .populate({
      path: "subOrders",
      populate: { path: "vendorId", select: "businessName slug approvalStatus commissionRate" },
    })
    .populate("paymentId")
    .lean();
}

/**
 * Multi-vendor checkout engine supporting both MongoDB replica-set ACID transactions
 * and standalone Windows MongoDB compensating atomic updates + idempotency.
 */
async function executeMultiVendorCheckout(customerUser, payload) {
  const customerId = customerUser._id;
  const idempotencyKey = payload.idempotencyKey?.trim() || undefined;

  // Step 0: Idempotent replay verification
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({ customerId, idempotencyKey }).lean();
    if (existingOrder) {
      const populated = await loadPopulatedOrder(existingOrder._id);
      if (populated.paymentStatus === "Failed") {
        throw new ApiError(
          HTTP_STATUS.PAYMENT_REQUIRED,
          "Simulated payment was declined for this checkout request. Retry payment to complete the order.",
          [],
          {
            order: populated,
            vendorOrders: populated.subOrders || [],
            payment: populated.paymentId || null,
            idempotentReplay: true,
          }
        );
      }
      return {
        order: populated,
        vendorOrders: populated.subOrders || [],
        payment: populated.paymentId || null,
        idempotentReplay: true,
      };
    }
  }

  // Step 1: Resolve authoritative shipping address snapshot & read MongoDB Cart
  const shippingAddress = await resolveShippingAddressSnapshot(customerId, payload);
  const cart = await Cart.findOne({ customerId }).lean();

  if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Your shopping cart is empty.");
  }

  // Step 2: Fetch fresh Product and VendorProfile records (never trust client price/vendorId)
  const productIds = cart.items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } })
    .populate("vendorId", "userId businessName slug approvalStatus isActive commissionRate")
    .lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const vendorGroupMap = new Map();
  const parentProductSnapshots = [];
  const purchaseLines = [];

  for (const cartItem of cart.items) {
    const product = productMap.get(String(cartItem.productId));
    if (!product) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        "A product in your cart no longer exists. Refresh and update your cart."
      );
    }

    if (
      product.approvalStatus !== "Approved" ||
      !product.isActive ||
      product.productStatus === "Draft" ||
      product.productStatus === "Archived"
    ) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `"${product.productName}" is currently inactive or unapproved for purchase.`
      );
    }

    const vendor = product.vendorId;
    if (!vendor || vendor.approvalStatus !== "Approved" || !vendor.isActive) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Vendor for "${product.productName}" is not approved to accept orders.`
      );
    }

    if (!Number.isInteger(cartItem.quantity) || cartItem.quantity < 1) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Invalid quantity for "${product.productName}".`);
    }

    if (product.stock < cartItem.quantity) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Insufficient stock for "${product.productName}" (${product.stock} available, ${cartItem.quantity} requested).`
      );
    }

    const unitPricePaise = Number(product.pricePaise);
    const lineTotalPaise = unitPricePaise * cartItem.quantity;
    const vendorIdStr = String(vendor._id);
    const imageUrl = product.primaryImage || product.images?.[0] || null;

    purchaseLines.push({
      productId: product._id,
      productName: product.productName,
      quantity: cartItem.quantity,
      previousStock: product.stock,
    });

    parentProductSnapshots.push({
      productId: product._id,
      vendorId: vendor._id,
      vendorName: vendor.businessName,
      productName: product.productName,
      sku: product.sku || "",
      unitPricePaise,
      quantity: cartItem.quantity,
      lineTotalPaise,
      image: imageUrl,
    });

    const existingGroup = vendorGroupMap.get(vendorIdStr) || {
      vendorId: vendor._id,
      vendorUserId: vendor.userId,
      vendorName: vendor.businessName,
      commissionRate: vendor.commissionRate ?? 5,
      productSnapshots: [],
      subtotalPaise: 0,
    };

    existingGroup.productSnapshots.push({
      productId: product._id,
      productName: product.productName,
      sku: product.sku || "",
      unitPricePaise,
      quantity: cartItem.quantity,
      lineTotalPaise,
      image: imageUrl,
    });
    existingGroup.subtotalPaise += lineTotalPaise;
    vendorGroupMap.set(vendorIdStr, existingGroup);
  }

  const vendorGroups = Array.from(vendorGroupMap.values()).map((group) => {
    const commission = calculateVendorCommissionPaise(
      group.subtotalPaise,
      group.commissionRate
    );
    return {
      ...group,
      ...commission,
    };
  });

  // Step 3: Calculate authoritative financial totals in whole paise
  const subtotalPaise = vendorGroups.reduce((sum, g) => sum + g.subtotalPaise, 0);
  const shippingFeePaise = calculateShippingFeePaise(subtotalPaise);
  const { coupon, discountPaise } = await resolveCoupon(payload.couponCode, subtotalPaise);
  const totalAmountPaise = Math.max(0, subtotalPaise + shippingFeePaise - discountPaise);

  const paymentMethod = payload.paymentMethod || "simulated";
  const isCod = paymentMethod === "cash_on_delivery";
  const isSimulatedFailure = !isCod && payload.paymentOutcome === "failure";
  const orderNumber = generateOrderNumber();
  const txReference = generateTransactionReference(paymentMethod);
  const channelSummary = getChannelSummary(paymentMethod, payload.simulationHint);

  // Step 4: Simulated Payment Failure Path (Persist failed payment + Order cleanly without stock deduction)
  if (isSimulatedFailure) {
    let failedOrderId = null;
    try {
      const failedOrder = await Order.create({
        customerId,
        orderNumber,
        shippingAddress,
        productSnapshots: parentProductSnapshots,
        subtotalPaise,
        shippingFeePaise,
        discountPaise,
        couponCode: coupon?.code || null,
        totalAmountPaise,
        paymentMethod,
        paymentStatus: "Failed",
        orderStatus: "Pending",
        stockDeducted: false,
        idempotencyKey,
      });
      failedOrderId = failedOrder._id;

      const failedVendorOrders = await VendorOrder.insertMany(
        vendorGroups.map((group) => ({
          orderId: failedOrder._id,
          vendorId: group.vendorId,
          vendorName: group.vendorName,
          customerId,
          shippingAddress,
          productSnapshots: group.productSnapshots,
          subtotalPaise: group.subtotalPaise,
          commissionRate: group.commissionRate,
          commissionAmountPaise: group.commissionAmountPaise,
          vendorEarningsPaise: group.vendorEarningsPaise,
          fulfilmentStatus: "Pending",
          stockDeducted: false,
          statusHistory: [
            {
              status: "Pending",
              updatedBy: customerId,
              note: "Created with simulated failed payment; awaiting retry.",
              changedAt: new Date(),
            },
          ],
        }))
      );

      const failedPayment = await Payment.create({
        orderId: failedOrder._id,
        customerId,
        amountPaise: totalAmountPaise,
        paymentStatus: "Failed",
        paymentMethod,
        providerType: "academic_simulator",
        transactionReference: txReference,
        isSimulated: true,
        failureReason: "Simulated payment declined by academic test gateway.",
        paymentDetailsSummary: channelSummary,
        failedAt: new Date(),
      });

      failedOrder.subOrders = failedVendorOrders.map((vo) => vo._id);
      failedOrder.paymentId = failedPayment._id;
      await failedOrder.save();

      await createPersistentNotification({
        userId: customerId,
        title: "Payment failed",
        message: `Simulated payment failed for Order ${failedOrder.orderNumber}. Stock was not deducted; you can retry payment anytime.`,
        type: "order",
        relatedOrderId: failedOrder._id,
      });

      const populatedFailed = await loadPopulatedOrder(failedOrder._id);
      throw new ApiError(
        HTTP_STATUS.PAYMENT_REQUIRED,
        `Simulated payment failed for Order ${failedOrder.orderNumber}. Stock was not deducted and your cart remains preserved.`,
        [],
        {
          order: populatedFailed,
          vendorOrders: populatedFailed.subOrders || [],
          payment: populatedFailed.paymentId || failedPayment.toObject(),
          idempotentReplay: false,
        }
      );
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === HTTP_STATUS.PAYMENT_REQUIRED) {
        throw err;
      }
      if (failedOrderId && err?.code !== 11000) {
        await Promise.all([
          VendorOrder.deleteMany({ orderId: failedOrderId }),
          Payment.deleteMany({ orderId: failedOrderId }),
          Order.deleteOne({ _id: failedOrderId }),
        ]);
      }
      throw err;
    }
  }

  // Step 5: Successful / COD Checkout Execution (Replica-Set ACID Tx OR Standalone Compensating Atomic Writes)
  const { supportsTransactions, mode: dbTopologyMode } = await checkTransactionSupport();
  const initialPaymentStatus = isCod ? "Pending" : "Paid";
  const providerType = isCod ? "cod_simulator" : "academic_simulator";

  let committedOrderId = null;

  if (supportsTransactions) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        for (const line of purchaseLines) {
          const updatedProd = await Product.findOneAndUpdate(
            {
              _id: line.productId,
              isActive: true,
              approvalStatus: "Approved",
              productStatus: { $nin: ["Draft", "Archived"] },
              stock: { $gte: line.quantity },
            },
            {
              $inc: { stock: -line.quantity, salesCount: line.quantity },
              $push: {
                inventoryHistory: {
                  previousStock: line.previousStock,
                  newStock: line.previousStock - line.quantity,
                  delta: -line.quantity,
                  reason: `Checkout order ${orderNumber}`,
                  updatedBy: customerId,
                  changedAt: new Date(),
                },
              },
            },
            { session, returnDocument: "after" }
          );

          if (!updatedProd) {
            throw new ApiError(
              HTTP_STATUS.CONFLICT,
              `Insufficient concurrent stock for "${line.productName}". Transaction aborted safely.`
            );
          }
        }

        if (coupon) {
          const updatedCoupon = await Coupon.findOneAndUpdate(
            {
              _id: coupon._id,
              isActive: true,
              $expr: { $lt: ["$usedCount", "$usageLimit"] },
            },
            { $inc: { usedCount: 1 } },
            { session, returnDocument: "after" }
          );
          if (!updatedCoupon) {
            throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Coupon usage limit reached during checkout.");
          }
        }

        const [orderDoc] = await Order.create(
          [
            {
              customerId,
              orderNumber,
              shippingAddress,
              productSnapshots: parentProductSnapshots,
              subtotalPaise,
              shippingFeePaise,
              discountPaise,
              couponCode: coupon?.code || null,
              totalAmountPaise,
              paymentMethod,
              paymentStatus: initialPaymentStatus,
              orderStatus: "Pending",
              stockDeducted: true,
              idempotencyKey,
            },
          ],
          { session }
        );
        committedOrderId = orderDoc._id;

        const vendorOrders = await VendorOrder.insertMany(
          vendorGroups.map((group) => ({
            orderId: orderDoc._id,
            vendorId: group.vendorId,
            vendorName: group.vendorName,
            customerId,
            shippingAddress,
            productSnapshots: group.productSnapshots,
            subtotalPaise: group.subtotalPaise,
            commissionRate: group.commissionRate,
            commissionAmountPaise: group.commissionAmountPaise,
            vendorEarningsPaise: group.vendorEarningsPaise,
            fulfilmentStatus: "Pending",
            stockDeducted: true,
            statusHistory: [
              {
                status: "Pending",
                updatedBy: customerId,
                note: "Suborder created via multi-vendor checkout.",
                changedAt: new Date(),
              },
            ],
          })),
          { session }
        );

        const [paymentDoc] = await Payment.create(
          [
            {
              orderId: orderDoc._id,
              customerId,
              amountPaise: totalAmountPaise,
              paymentStatus: initialPaymentStatus,
              paymentMethod,
              providerType,
              transactionReference: txReference,
              isSimulated: true,
              paymentDetailsSummary: channelSummary,
              paidAt: initialPaymentStatus === "Paid" ? new Date() : null,
            },
          ],
          { session }
        );

        orderDoc.subOrders = vendorOrders.map((vo) => vo._id);
        orderDoc.paymentId = paymentDoc._id;
        await orderDoc.save({ session });

        await Cart.updateOne({ customerId }, { $set: { items: [] } }, { session });
      });
    } finally {
      await session.endSession();
    }
  } else {
    // Standalone Windows MongoDB safe path: Atomic conditional stock updates + compensating rollback
    const deductedStock = [];
    let couponIncremented = false;
    let createdOrderId = null;

    try {
      for (const line of purchaseLines) {
        const updatedProd = await Product.findOneAndUpdate(
          {
            _id: line.productId,
            isActive: true,
            approvalStatus: "Approved",
            productStatus: { $nin: ["Draft", "Archived"] },
            stock: { $gte: line.quantity },
          },
          {
            $inc: { stock: -line.quantity, salesCount: line.quantity },
            $push: {
              inventoryHistory: {
                previousStock: line.previousStock,
                newStock: line.previousStock - line.quantity,
                delta: -line.quantity,
                reason: `Checkout order ${orderNumber}`,
                updatedBy: customerId,
                changedAt: new Date(),
              },
            },
          },
          { returnDocument: "after" }
        );

        if (!updatedProd) {
          throw new ApiError(
            HTTP_STATUS.CONFLICT,
            `Insufficient stock for "${line.productName}" (concurrent update or unavailable). No order placed.`
          );
        }

        deductedStock.push({
          productId: line.productId,
          quantity: line.quantity,
        });
      }

      if (coupon) {
        const updatedCoupon = await Coupon.findOneAndUpdate(
          {
            _id: coupon._id,
            isActive: true,
            $expr: { $lt: ["$usedCount", "$usageLimit"] },
          },
          { $inc: { usedCount: 1 } },
          { returnDocument: "after" }
        );
        if (!updatedCoupon) {
          throw new ApiError(HTTP_STATUS.BAD_REQUEST, "Coupon usage limit reached during checkout.");
        }
        couponIncremented = true;
      }

      const orderDoc = await Order.create({
        customerId,
        orderNumber,
        shippingAddress,
        productSnapshots: parentProductSnapshots,
        subtotalPaise,
        shippingFeePaise,
        discountPaise,
        couponCode: coupon?.code || null,
        totalAmountPaise,
        paymentMethod,
        paymentStatus: initialPaymentStatus,
        orderStatus: "Pending",
        stockDeducted: true,
        idempotencyKey,
      });
      createdOrderId = orderDoc._id;

      const vendorOrders = await VendorOrder.insertMany(
        vendorGroups.map((group) => ({
          orderId: orderDoc._id,
          vendorId: group.vendorId,
          vendorName: group.vendorName,
          customerId,
          shippingAddress,
          productSnapshots: group.productSnapshots,
          subtotalPaise: group.subtotalPaise,
          commissionRate: group.commissionRate,
          commissionAmountPaise: group.commissionAmountPaise,
          vendorEarningsPaise: group.vendorEarningsPaise,
          fulfilmentStatus: "Pending",
          stockDeducted: true,
          statusHistory: [
            {
              status: "Pending",
              updatedBy: customerId,
              note: "Suborder created via multi-vendor checkout.",
              changedAt: new Date(),
            },
          ],
        }))
      );

      const paymentDoc = await Payment.create({
        orderId: orderDoc._id,
        customerId,
        amountPaise: totalAmountPaise,
        paymentStatus: initialPaymentStatus,
        paymentMethod,
        providerType,
        transactionReference: txReference,
        isSimulated: true,
        paymentDetailsSummary: channelSummary,
        paidAt: initialPaymentStatus === "Paid" ? new Date() : null,
      });

      orderDoc.subOrders = vendorOrders.map((vo) => vo._id);
      orderDoc.paymentId = paymentDoc._id;
      await orderDoc.save();

      // Clear customer cart ONLY AFTER order, vendorOrders, payment, and inventory updates succeed
      await Cart.updateOne({ customerId }, { $set: { items: [] } });
      committedOrderId = orderDoc._id;
    } catch (error) {
      // Compensating recovery ledger (Cart intentionally NOT cleared on error)
      await restoreStockForItems(
        deductedStock,
        `Compensating rollback for failed checkout (${orderNumber})`,
        customerId
      );
      if (couponIncremented && coupon) {
        await Coupon.updateOne({ _id: coupon._id, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
      }
      if (createdOrderId) {
        await Promise.all([
          Payment.deleteMany({ orderId: createdOrderId }),
          VendorOrder.deleteMany({ orderId: createdOrderId }),
          Order.deleteOne({ _id: createdOrderId }),
        ]);
      }

      // If another concurrent request won the idempotency unique index race, return the saved order cleanly
      if (error?.code === 11000 && idempotencyKey) {
        const winner = await Order.findOne({ customerId, idempotencyKey }).lean();
        if (winner) {
          const populated = await loadPopulatedOrder(winner._id);
          return {
            order: populated,
            vendorOrders: populated.subOrders || [],
            payment: populated.paymentId || null,
            idempotentReplay: true,
          };
        }
      }

      throw error;
    }
  }

  // Step 6: Persist Customer & Vendor Notifications cleanly (persist first, emit second)
  const populatedOrder = await loadPopulatedOrder(committedOrderId);
  await createPersistentNotification({
    userId: customerId,
    title: "Order placed successfully",
    message: `Order ${populatedOrder.orderNumber} (${vendorGroups.length} vendor sub-order(s)) has been placed.`,
    type: "order",
    relatedEntityType: "Order",
    relatedEntityId: populatedOrder._id,
    relatedOrderId: populatedOrder._id,
    metadata: {
      orderNumber: populatedOrder.orderNumber,
      orderStatus: populatedOrder.orderStatus,
    },
    socketEvent: SOCKET_SERVER_EVENTS.ORDER_PLACED,
    eventPayload: { orderId: String(populatedOrder._id), orderNumber: populatedOrder.orderNumber },
  });

  if (initialPaymentStatus === "Paid") {
    await createPersistentNotification({
      userId: customerId,
      title: "Simulated payment successful",
      message: `Simulated payment (${channelSummary.channelLabel}) recorded for Order ${populatedOrder.orderNumber}.`,
      type: "order",
      relatedEntityType: "Order",
      relatedEntityId: populatedOrder._id,
      relatedOrderId: populatedOrder._id,
      metadata: { orderNumber: populatedOrder.orderNumber, paymentStatus: "Paid" },
      socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
      eventPayload: { orderId: String(populatedOrder._id), paymentStatus: "Paid" },
    });
  }

  for (const group of vendorGroups) {
    if (group.vendorUserId) {
      await createPersistentNotification({
        userId: group.vendorUserId,
        title: "New vendor sub-order received",
        message: `You received a new sub-order inside ${populatedOrder.orderNumber} for "${group.vendorName}".`,
        type: "order",
        relatedEntityType: "VendorOrder",
        relatedEntityId: populatedOrder._id,
        relatedOrderId: populatedOrder._id,
        metadata: { orderNumber: populatedOrder.orderNumber, vendorId: String(group.vendorId) },
        socketEvent: SOCKET_SERVER_EVENTS.VENDOR_ORDER_RECEIVED,
        extraRooms: [getVendorRoom(group.vendorId)],
        eventPayload: { orderId: String(populatedOrder._id), orderNumber: populatedOrder.orderNumber },
      });
    }
  }

  // Trigger low-stock inventory alerts if checkout drove stock at or below threshold
  const updatedProducts = await Product.find({
    _id: { $in: purchaseLines.map((l) => l.productId) },
  })
    .select("productName sku stock lowStockThreshold vendorId")
    .lean();
  const groupVendorUserMap = new Map(
    vendorGroups.map((g) => [String(g.vendorId), g.vendorUserId])
  );
  for (const prod of updatedProducts) {
    const threshold = Number.isInteger(prod.lowStockThreshold) ? prod.lowStockThreshold : 5;
    const vendorUserId = groupVendorUserMap.get(String(prod.vendorId));
    if (vendorUserId && prod.stock <= threshold) {
      await createPersistentNotification({
        userId: vendorUserId,
        title: prod.stock === 0 ? "Product out of stock" : "Product stock running low",
        message: `"${prod.productName}" (SKU: ${prod.sku}) now has ${prod.stock} unit(s) remaining (threshold: ${threshold}).`,
        type: "inventory",
        relatedEntityType: "Product",
        relatedEntityId: prod._id,
        metadata: { stock: prod.stock, lowStockThreshold: threshold, sku: prod.sku },
        socketEvent: SOCKET_SERVER_EVENTS.PRODUCT_STOCK_LOW,
        extraRooms: [getVendorRoom(prod.vendorId)],
        eventPayload: { productId: String(prod._id), stock: prod.stock },
      });
    }
  }

  return {
    order: populatedOrder,
    vendorOrders: populatedOrder.subOrders || [],
    payment: populatedOrder.paymentId || null,
    topologyMode: dbTopologyMode,
    idempotentReplay: false,
  };
}

export async function checkoutFromCart(customerUser, payload) {
  const lockKey = payload.idempotencyKey
    ? `${customerUser._id}:${payload.idempotencyKey.trim()}`
    : null;

  if (lockKey && inFlightCheckoutKeys.has(lockKey)) {
    return inFlightCheckoutKeys.get(lockKey);
  }

  const runPromise = executeMultiVendorCheckout(customerUser, payload);
  if (lockKey) {
    inFlightCheckoutKeys.set(lockKey, runPromise);
  }

  try {
    return await runPromise;
  } finally {
    if (lockKey) {
      inFlightCheckoutKeys.delete(lockKey);
    }
  }
}

export async function createOrder(customerUser, payload) {
  return checkoutFromCart(customerUser, payload);
}

/**
 * Lists customer orders strictly scoped to req.user._id unless caller is Admin.
 */
export async function listOrders(user, query = {}) {
  const page = Number(query.page) || 1;
  const limit = Math.min(Number(query.limit) || 10, 50);
  const skip = (page - 1) * limit;
  const filter = user.role === "admin" ? {} : { customerId: user._id };

  if (query.orderStatus && query.orderStatus !== "all") {
    filter.orderStatus = query.orderStatus;
  }
  if (query.paymentStatus && query.paymentStatus !== "all") {
    filter.paymentStatus = query.paymentStatus;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate({
        path: "subOrders",
        select:
          "vendorOrderNumber vendorId vendorName fulfilmentStatus subtotalPaise commissionAmountPaise vendorEarningsPaise productSnapshots trackingInfo",
      })
      .populate("paymentId", "paymentStatus paymentMethod transactionReference amountPaise isSimulated paidAt failureReason")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

/**
 * Enforces customer ownership: only owning customer or Admin may read order details.
 */
export async function getOrderById(orderId, user) {
  assertValidObjectId(orderId, "order");

  const order = await loadPopulatedOrder(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found.");
  }

  if (user.role !== "admin" && String(order.customerId) !== String(user._id)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only access your own orders."
    );
  }

  const subOrders = order.subOrders || [];
  return {
    order,
    permissions: {
      canCancel: canCustomerCancelOrder(subOrders),
      canRequestReturn: canCustomerRequestReturn(subOrders),
    },
  };
}

/**
 * Customer cancels eligible Pending/Confirmed order; restores stock atomically if deducted
 * and simulates refund when payment was Paid.
 */
export async function cancelOrder(orderId, customerUser, payload = {}) {
  assertValidObjectId(orderId, "order");

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found.");
  }
  if (String(order.customerId) !== String(customerUser._id)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only cancel your own orders."
    );
  }

  const subOrders = await VendorOrder.find({ orderId: order._id });
  if (!canCustomerCancelOrder(subOrders)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `Order ${order.orderNumber} can no longer be cancelled because one or more sub-orders are already ${order.orderStatus}.`
    );
  }

  const reason = payload.reason?.trim() || "Cancelled by customer prior to dispatch.";
  const vendorIds = new Set();

  for (const sub of subOrders) {
    if (sub.stockDeducted && !sub.stockRestored) {
      await restoreStockForItems(
        sub.productSnapshots.map((s) => ({ productId: s.productId, quantity: s.quantity })),
        `Customer cancelled order ${order.orderNumber}`,
        customerUser._id
      );
      sub.stockRestored = true;
    }
    sub.fulfilmentStatus = "Cancelled";
    sub.statusHistory.push({
      status: "Cancelled",
      updatedBy: customerUser._id,
      note: reason,
      changedAt: new Date(),
    });
    await sub.save();
    vendorIds.add(String(sub.vendorId));
  }

  order.orderStatus = "Cancelled";
  order.cancellationReason = reason;

  if (order.paymentStatus === "Paid" && order.paymentId) {
    await Payment.updateOne(
      { _id: order.paymentId },
      { $set: { paymentStatus: "Refunded" } }
    );
    order.paymentStatus = "Refunded";
  }

  await order.save();

  await createPersistentNotification({
    userId: customerUser._id,
    title: "Order cancelled",
    message: `Order ${order.orderNumber} was cancelled cleanly.${
      order.paymentStatus === "Refunded" ? " Simulated payment refund recorded." : ""
    }`,
    type: "order",
    relatedEntityType: "Order",
    relatedEntityId: order._id,
    relatedOrderId: order._id,
    metadata: { orderNumber: order.orderNumber, orderStatus: "Cancelled" },
    socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
    eventPayload: { orderId: String(order._id), orderStatus: "Cancelled" },
  });

  const vendorProfiles = await VendorProfile.find({ _id: { $in: [...vendorIds] } })
    .select("userId businessName")
    .lean();
  for (const vp of vendorProfiles) {
    await createPersistentNotification({
      userId: vp.userId,
      title: "Customer cancelled order",
      message: `Customer cancelled Order ${order.orderNumber}. Reserved stock was restored.`,
      type: "order",
      relatedEntityType: "Order",
      relatedEntityId: order._id,
      relatedOrderId: order._id,
      metadata: { orderNumber: order.orderNumber, orderStatus: "Cancelled" },
      socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
      extraRooms: [getVendorRoom(vp._id)],
      eventPayload: { orderId: String(order._id), orderStatus: "Cancelled" },
    });
  }

  const populated = await loadPopulatedOrder(order._id);
  return { order: populated };
}

/**
 * Customer requests return on Delivered order/sub-orders cleanly.
 */
export async function requestOrderReturn(orderId, customerUser, payload) {
  assertValidObjectId(orderId, "order");

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, "Order not found.");
  }
  if (String(order.customerId) !== String(customerUser._id)) {
    throw new ApiError(
      HTTP_STATUS.FORBIDDEN,
      "Ownership check failed: you may only request returns on your own orders."
    );
  }

  const subOrders = await VendorOrder.find({ orderId: order._id });
  if (!canCustomerRequestReturn(subOrders)) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      "Returns can only be requested once at least one vendor sub-order has been Delivered."
    );
  }

  const vendorIds = new Set();
  for (const sub of subOrders) {
    if (sub.fulfilmentStatus === "Delivered") {
      sub.fulfilmentStatus = "Return Requested";
      sub.statusHistory.push({
        status: "Return Requested",
        updatedBy: customerUser._id,
        note: payload.reason,
        changedAt: new Date(),
      });
      await sub.save();
      vendorIds.add(String(sub.vendorId));
    }
  }

  order.orderStatus = deriveParentOrderStatus(subOrders);
  order.returnReason = payload.reason;
  await order.save();

  await createPersistentNotification({
    userId: customerUser._id,
    title: "Return requested",
    message: `Return request submitted for Order ${order.orderNumber}.`,
    type: "order",
    relatedEntityType: "Order",
    relatedEntityId: order._id,
    relatedOrderId: order._id,
    metadata: { orderNumber: order.orderNumber, orderStatus: order.orderStatus },
    socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
    eventPayload: { orderId: String(order._id), orderStatus: order.orderStatus },
  });

  const vendorProfiles = await VendorProfile.find({ _id: { $in: [...vendorIds] } })
    .select("userId")
    .lean();
  for (const vp of vendorProfiles) {
    await createPersistentNotification({
      userId: vp.userId,
      title: "Return requested on sub-order",
      message: `Customer requested a return on Order ${order.orderNumber}: "${payload.reason}".`,
      type: "order",
      relatedEntityType: "Order",
      relatedEntityId: order._id,
      relatedOrderId: order._id,
      metadata: { orderNumber: order.orderNumber, orderStatus: "Return Requested" },
      socketEvent: SOCKET_SERVER_EVENTS.ORDER_STATUS_UPDATED,
      extraRooms: [getVendorRoom(vp._id)],
      eventPayload: { orderId: String(order._id), orderStatus: "Return Requested" },
    });
  }

  await recordActivityLog({
    userId: customerUser._id,
    action: "ORDER_RETURN_REQUESTED",
    entityType: "Order",
    entityId: order._id,
    description: `Customer requested return for Order ${order.orderNumber}.`,
    metadata: { reason: payload.reason },
  });

  const populated = await loadPopulatedOrder(order._id);
  return { order: populated };
}
