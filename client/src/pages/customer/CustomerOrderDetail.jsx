import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  RotateCcw,
  Store,
  Truck,
  XCircle,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { orderService } from "../../services/order.service.js";
import { paymentService } from "../../services/payment.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

const TIMELINE_STEPS = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

function getStepIndex(status) {
  const idx = TIMELINE_STEPS.indexOf(status);
  if (idx >= 0) return idx;
  if (status === "Return Requested" || status === "Returned") return 4;
  return -1;
}

export default function CustomerOrderDetail() {
  const { id } = useParams();
  const { refreshCart } = useCart();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [permissions, setPermissions] = useState({ canCancel: false, canRequestReturn: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const [retryingPay, setRetryingPay] = useState(false);

  const loadOrder = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await orderService.getOrderById(id, signal);
        setOrder(res?.data?.order || null);
        setPermissions(res?.data?.permissions || { canCancel: false, canRequestReturn: false });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load order details.");
        }
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrder(controller.signal);
    return () => controller.abort();
  }, [loadOrder]);

  async function handleCancelOrder() {
    setCancelling(true);
    try {
      await orderService.cancelOrder(order._id, {
        ...(cancelReason.trim().length >= 5 ? { reason: cancelReason.trim() } : {}),
      });
      toast.success(`Order ${order.orderNumber} cancelled and reserved inventory restored.`);
      setCancelConfirmOpen(false);
      await loadOrder();
    } catch (err) {
      toast.error(err?.message || "Unable to cancel order.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleRequestReturn(e) {
    e.preventDefault();
    if (returnReason.trim().length < 5) {
      toast.error("Please enter a return reason of at least 5 characters.");
      return;
    }
    setSubmittingReturn(true);
    try {
      await orderService.requestReturn(order._id, { reason: returnReason.trim() });
      toast.success("Return request submitted cleanly.");
      setReturnModalOpen(false);
      setReturnReason("");
      await loadOrder();
    } catch (err) {
      toast.error(err?.message || "Unable to submit return request.");
    } finally {
      setSubmittingReturn(false);
    }
  }

  async function handleSimulatePaymentRetry() {
    setRetryingPay(true);
    try {
      await paymentService.simulatePayment({
        orderId: order._id,
        paymentMethod: "simulated_upi",
        paymentOutcome: "success",
      });
      await refreshCart({ silent: true });
      toast.success("Simulated payment succeeded cleanly.");
      await loadOrder();
    } catch (err) {
      toast.error(err?.message || "Simulated payment declined.");
      await loadOrder();
    } finally {
      setRetryingPay(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Order Details" />
        <SkeletonLoader variant="card" count={2} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <ErrorState
        title="Could not load order"
        message={error || "Order not found."}
        onRetry={() => loadOrder()}
      />
    );
  }

  const subOrders = order.subOrders || [];
  const payment = order.paymentId || {};
  const addr = order.shippingAddress || {};

  return (
    <div className="space-y-6">
      <Link
        to="/customer/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to My Orders
      </Link>

      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed on ${new Date(order.createdAt).toLocaleString()} · ${subOrders.length} vendor sub-order(s)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.paymentStatus} />
            <StatusBadge status={order.orderStatus} />
            {permissions.canCancel && (
              <Button size="sm" variant="danger" onClick={() => setCancelConfirmOpen(true)}>
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel Order
              </Button>
            )}
            {permissions.canRequestReturn && (
              <Button size="sm" variant="outline" onClick={() => setReturnModalOpen(true)}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Request Return
              </Button>
            )}
          </div>
        }
      />

      {/* Info Row: Delivery Address, Payment, Financials */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Delivery Address Snapshot
          </div>
          <div className="mt-2.5 space-y-0.5 text-xs text-slate-700">
            <p className="font-bold text-navy-950">{addr.fullName}</p>
            <p>{addr.addressLine}</p>
            {addr.addressLine2 && <p>{addr.addressLine2}</p>}
            <p>
              {addr.city}, {addr.state} - {addr.postalCode}
            </p>
            <p className="text-slate-500">Phone: {addr.phone}</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <CreditCard className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Simulated Payment
            </div>
            <StatusBadge status={order.paymentStatus} />
          </div>
          <div className="mt-2.5 space-y-1 text-xs text-slate-700">
            <p>
              Method: <strong>{payment.paymentMethod || order.paymentMethod}</strong> (Academic Demo)
            </p>
            {payment.transactionReference && (
              <p className="font-mono text-[11px] text-slate-500">
                Ref: {payment.transactionReference}
              </p>
            )}
            {payment.failureReason && (
              <p className="font-medium text-red-700">{payment.failureReason}</p>
            )}
            {(order.paymentStatus === "Failed" || order.paymentStatus === "Pending") &&
              order.orderStatus !== "Cancelled" && (
                <Button
                  size="sm"
                  className="mt-2"
                  disabled={retryingPay}
                  onClick={handleSimulatePaymentRetry}
                >
                  {retryingPay ? "Processing..." : "Complete Simulated Payment"}
                </Button>
              )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Parent Order Breakdown
          </p>
          <dl className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd className="font-semibold text-navy-950">
                {formatINRFromPaise(order.subtotalPaise)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Shipping</dt>
              <dd className="font-semibold text-navy-950">
                {order.shippingFeePaise === 0 ? "FREE" : formatINRFromPaise(order.shippingFeePaise)}
              </dd>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount ({order.couponCode || "Promo"})</dt>
                <dd className="font-semibold">-{formatINRFromPaise(order.discountPaise)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-1.5 text-sm font-bold text-navy-950">
              <dt>Grand Total</dt>
              <dd>{formatINRFromPaise(order.totalAmountPaise)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Vendor Sub-Orders & Visual Timelines */}
      <section className="space-y-4">
        <h2 className="text-base font-bold text-navy-950">
          Vendor-Specific Sub-Orders & Tracking
        </h2>
        {subOrders.map((sub) => {
          const activeIdx = getStepIndex(sub.fulfilmentStatus);
          const vendorName = sub.vendorName || sub.vendorId?.businessName || "Verified Store";
          const vendorId = sub.vendorId?._id || sub.vendorId;
          return (
            <div
              key={sub._id}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Store className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <Link
                    to={`/vendors/${vendorId}`}
                    className="text-sm font-bold text-navy-950 hover:text-brand-600 hover:underline"
                  >
                    {vendorName}
                  </Link>
                  <span className="font-mono text-xs text-slate-500">
                    ({sub.vendorOrderNumber})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Subtotal: {formatINRFromPaise(sub.subtotalPaise)}
                  </span>
                  <StatusBadge status={sub.fulfilmentStatus} />
                </div>
              </div>

              {sub.fulfilmentStatus !== "Cancelled" ? (
                <ol
                  className="grid grid-cols-2 gap-2 sm:grid-cols-5"
                  aria-label={`${vendorName} tracking steps`}
                >
                  {TIMELINE_STEPS.map((label, idx) => {
                    const done = idx <= activeIdx;
                    return (
                      <li
                        key={label}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                          done
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  Sub-order was Cancelled.
                </p>
              )}

              {sub.trackingInfo?.trackingNumber && (
                <div className="flex items-center gap-2 rounded-lg border border-brand-100 bg-brand-50/50 px-3 py-2 text-xs text-navy-950">
                  <Truck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <span>
                    Carrier: <strong>{sub.trackingInfo.carrier || "Courier"}</strong> · Tracking #:{" "}
                    <span className="font-mono">{sub.trackingInfo.trackingNumber}</span>
                  </span>
                </div>
              )}

              <ul className="divide-y divide-slate-100">
                {(sub.productSnapshots || []).map((item, idx) => (
                  <li
                    key={`${item.productId}-${idx}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <Link to={`/products/${item.productId}`} className="shrink-0">
                        <ProductImage
                          src={item.image}
                          alt={item.productName}
                          aspectClass="h-12 w-14"
                          paddingClass="p-1"
                          containerClassName="rounded border border-slate-200"
                        />
                      </Link>
                      <div>
                        <Link
                          to={`/products/${item.productId}`}
                          className="text-sm font-semibold text-navy-950 hover:text-brand-600"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          SKU: {item.sku || "—"} · Qty: {item.quantity} &times;{" "}
                          {formatINRFromPaise(item.unitPricePaise)}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-navy-950">
                      {formatINRFromPaise(item.lineTotalPaise)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <ConfirmationDialog
        isOpen={cancelConfirmOpen}
        onCancel={() => setCancelConfirmOpen(false)}
        onConfirm={handleCancelOrder}
        confirmLabel={cancelling ? "Cancelling..." : "Confirm Cancel Order"}
        variant="danger"
        title="Cancel Entire Order?"
        message="This will cancel all vendor sub-orders, restore inventory, and mark any paid simulated payment as Refunded."
      />

      <Modal
        isOpen={returnModalOpen}
        onClose={() => !submittingReturn && setReturnModalOpen(false)}
        title={`Request Return — ${order.orderNumber}`}
      >
        <form onSubmit={handleRequestReturn} className="space-y-4">
          <p className="text-xs text-slate-600">
            Delivered vendor sub-orders will move to <strong>Return Requested</strong> for vendor/admin
            review.
          </p>
          <textarea
            rows={3}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="Describe reason for return (min 5 characters)..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={submittingReturn}
              onClick={() => setReturnModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submittingReturn}>
              {submittingReturn ? "Submitting..." : "Submit Return Request"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
