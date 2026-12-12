import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Package,
  Store,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { orderService } from "../../services/order.service.js";
import { paymentService } from "../../services/payment.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

export default function CustomerOrderConfirmation() {
  const { id } = useParams();
  const { state } = useLocation();
  const { refreshCart } = useCart();
  const toast = useToast();

  const [order, setOrder] = useState(state?.order || null);
  const [loading, setLoading] = useState(!state?.order);
  const [error, setError] = useState("");
  const [retryingPay, setRetryingPay] = useState(false);

  const loadOrder = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await orderService.getOrderById(id, signal);
        setOrder(res?.data?.order || null);
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Unable to load order confirmation.");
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

  async function handleSimulateRetry(outcome = "success") {
    if (!order) return;
    setRetryingPay(true);
    try {
      const res = await paymentService.simulatePayment({
        orderId: order._id,
        paymentMethod: "simulated_upi",
        paymentOutcome: outcome,
        simulationHint:
          outcome === "success" ? "Simulated UPI Retry Success" : "Simulated Decline Retry",
      });
      setOrder(res?.data?.order || order);
      await refreshCart({ silent: true });
      toast.success("Simulated payment succeeded and stock was reserved cleanly.");
    } catch (err) {
      if (err?.status === 402 && err?.data?.order) {
        await loadOrder();
      }
      toast.error(err?.message || "Simulated payment declined.");
    } finally {
      setRetryingPay(false);
    }
  }

  if (loading && !order) {
    return (
      <div className="space-y-6">
        <PageHeader title="Order Confirmation" />
        <SkeletonLoader variant="card" count={2} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <ErrorState
        title="Order confirmation unavailable"
        message={error || "Order record not found."}
        onRetry={() => loadOrder()}
      />
    );
  }

  const payment = order.paymentId || state?.payment || {};
  const isPaid = order.paymentStatus === "Paid";
  const isFailed = order.paymentStatus === "Failed";
  const isPending = order.paymentStatus === "Pending";
  const subOrders = order.subOrders || [];

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description="Academic simulated payment confirmation and multi-vendor sub-order summary."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`/customer/orders/${order._id}`}>
              <Button size="sm">View Order Details & Tracking</Button>
            </Link>
            <Link to="/customer/orders">
              <Button size="sm" variant="outline">
                All Orders
              </Button>
            </Link>
          </div>
        }
      />

      {/* Payment Result Banner */}
      <div
        className={`rounded-xl border p-5 ${
          isPaid
            ? "border-emerald-200 bg-emerald-50"
            : isFailed
            ? "border-red-200 bg-red-50"
            : "border-brand-100 bg-brand-50"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {isPaid ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
            ) : isFailed ? (
              <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-700" />
            ) : (
              <Clock className="mt-0.5 h-6 w-6 shrink-0 text-brand-700" />
            )}
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {isPaid
                  ? "Order Confirmed & Simulated Payment Paid"
                  : isFailed
                  ? "Simulated Payment Failed — Action Required"
                  : "Order Placed (Cash on Delivery — Simulated Pending)"}
              </h2>
              <p className="mt-1 text-xs text-slate-700">
                {isFailed
                  ? payment.failureReason ||
                    "No inventory was deducted and your cart was preserved cleanly. You can retry simulated payment below."
                  : `Created 1 parent order split across ${subOrders.length} independent vendor sub-order(s). Academic payment simulation only (no real funds moved).`}
              </p>
              {payment.transactionReference && (
                <p className="mt-1.5 font-mono text-[11px] text-slate-600">
                  Tx Ref: {payment.transactionReference} · Simulated:{" "}
                  {String(payment.isSimulated !== false)}
                </p>
              )}
            </div>
          </div>

          {(isFailed || isPending) && order.orderStatus !== "Cancelled" && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={retryingPay}
                onClick={() => handleSimulateRetry("success")}
              >
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                {retryingPay ? "Simulating..." : "Complete Simulated Payment"}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Financials & Vendor Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
            Vendor Sub-Order Breakdown ({subOrders.length})
          </h3>
          {subOrders.map((sub) => (
            <div
              key={sub._id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Store className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <span className="text-sm font-bold text-navy-950">
                    {sub.vendorName || sub.vendorId?.businessName || "Vendor Store"}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    ({sub.vendorOrderNumber})
                  </span>
                </div>
                <StatusBadge status={sub.fulfilmentStatus} />
              </div>

              <ul className="divide-y divide-slate-100">
                {(sub.productSnapshots || []).map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <ProductImage
                        src={item.image}
                        alt={item.productName}
                        aspectClass="h-12 w-14 shrink-0"
                        paddingClass="p-1"
                        containerClassName="rounded border border-slate-200"
                      />
                      <div>
                        <p className="text-sm font-semibold text-navy-950">{item.productName}</p>
                        <p className="text-xs text-slate-500">
                          Qty: {item.quantity} &times; {formatINRFromPaise(item.unitPricePaise)}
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
          ))}
        </div>

        <aside className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <h3 className="text-base font-bold text-navy-950">Total Summary</h3>
          </div>
          <dl className="space-y-2 border-b border-slate-100 pb-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd className="font-semibold text-navy-950">
                {formatINRFromPaise(order.subtotalPaise)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Shipping</dt>
              <dd className="font-semibold text-navy-950">
                {order.shippingFeePaise === 0
                  ? "FREE"
                  : formatINRFromPaise(order.shippingFeePaise)}
              </dd>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount ({order.couponCode || "Promo"})</dt>
                <dd className="font-semibold">
                  -{formatINRFromPaise(order.discountPaise)}
                </dd>
              </div>
            )}
            <div className="flex justify-between pt-2 text-base font-bold text-navy-950">
              <dt>Grand Total</dt>
              <dd>{formatINRFromPaise(order.totalAmountPaise)}</dd>
            </div>
          </dl>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Payment Status:</span>
            <StatusBadge status={order.paymentStatus} />
          </div>
          <Link to="/products" className="block">
            <Button variant="outline" className="w-full" size="sm">
              Continue Shopping
            </Button>
          </Link>
        </aside>
      </div>
    </div>
  );
}
