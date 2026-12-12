import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Package, Store } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Select from "../../components/common/Select.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import Button from "../../components/common/Button.jsx";
import { orderService } from "../../services/order.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

const ORDER_STATUS_FILTERS = [
  { value: "all", label: "All Order Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Processing", label: "Processing" },
  { value: "Shipped", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Return Requested", label: "Return Requested" },
  { value: "Returned", label: "Returned" },
];

const PAYMENT_STATUS_FILTERS = [
  { value: "all", label: "All Payment States" },
  { value: "Paid", label: "Paid" },
  { value: "Pending", label: "Pending (COD)" },
  { value: "Failed", label: "Failed" },
  { value: "Refunded", label: "Refunded" },
];

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 8, totalPages: 1 });
  const [orderStatus, setOrderStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await orderService.getMyOrders(
          { orderStatus, paymentStatus, page, limit: 8 },
          signal
        );
        const list = res?.data?.orders || [];
        setOrders(list);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 8, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load your order history.");
        }
      } finally {
        setLoading(false);
      }
    },
    [orderStatus, paymentStatus, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Orders & Tracking"
        description="View your MongoDB multi-vendor parent orders, per-vendor suborder progress, and simulated payment records."
        actions={
          <Link to="/products">
            <Button size="sm" variant="outline">
              Shop Products
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2">
        <Select
          aria-label="Filter by order status"
          value={orderStatus}
          onChange={(e) => {
            setOrderStatus(e.target.value);
            setPage(1);
          }}
          options={ORDER_STATUS_FILTERS}
        />
        <Select
          aria-label="Filter by payment status"
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          options={PAYMENT_STATUS_FILTERS}
        />
      </div>

      {loading ? (
        <SkeletonLoader variant="card" count={3} />
      ) : error ? (
        <ErrorState
          title="Could not load orders"
          message={error}
          onRetry={() => loadOrders()}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders found"
          description="Orders placed from your multi-vendor shopping cart will appear here cleanly."
          action={
            <Link to="/products">
              <Button>Browse Marketplace</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const subOrders = order.subOrders || [];
            return (
              <section
                key={order._id}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-navy-950">
                        Order {order.orderNumber}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleString()} &bull; {subOrders.length}{" "}
                        vendor sub-order(s) &bull; Total:{" "}
                        <strong className="text-navy-950">
                          {formatINRFromPaise(order.totalAmountPaise)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.paymentStatus} />
                    <StatusBadge status={order.orderStatus} />
                    <Link to={`/customer/orders/${order._id}`}>
                      <Button size="sm" variant="outline">
                        Order Details & Track
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {subOrders.map((sub) => (
                    <div
                      key={sub._id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-navy-950">
                          <Store className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                          {sub.vendorName || "Vendor Store"}
                        </div>
                        <StatusBadge status={sub.fulfilmentStatus} />
                      </div>
                      <ul className="space-y-2">
                        {(sub.productSnapshots || []).slice(0, 2).map((line, idx) => (
                          <li
                            key={`${line.productId}-${idx}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ProductImage
                                src={line.image}
                                alt={line.productName}
                                aspectClass="h-10 w-10 shrink-0"
                                paddingClass="p-0.5"
                                containerClassName="rounded border border-slate-100"
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-navy-950">
                                  {line.productName}
                                </p>
                                <p className="text-[11px] text-slate-500">Qty: {line.quantity}</p>
                              </div>
                            </div>
                            <span className="shrink-0 font-bold text-navy-950">
                              {formatINRFromPaise(line.lineTotalPaise)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
