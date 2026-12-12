import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  CreditCard,
  Eye,
  Package,
  ShieldAlert,
  ShoppingCart,
  Store,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../context/ToastContext.jsx";
import { adminService } from "../../services/admin.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

const ORDER_STATUS_OPTIONS = [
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

const PAYMENT_STATUS_OPTIONS = [
  { value: "all", label: "All Payment Statuses" },
  { value: "Paid", label: "Paid" },
  { value: "Pending", label: "Pending" },
  { value: "Failed", label: "Failed" },
  { value: "Refunded", label: "Refunded" },
];

const OVERRIDE_STATUS_CHOICES = ORDER_STATUS_OPTIONS.filter((o) => o.value !== "all");
const OVERRIDE_PAY_CHOICES = [
  { value: "", label: "Keep Current Payment Status" },
  ...PAYMENT_STATUS_OPTIONS.filter((o) => o.value !== "all"),
];

export default function AdminOrders() {
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    activeOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    paidGrossPaise: 0,
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  // Detail & Override Modal State
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [targetVendorOrderId, setTargetVendorOrderId] = useState("");
  const [overrideOrderStatus, setOverrideOrderStatus] = useState("Delivered");
  const [overridePayStatus, setOverridePayStatus] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submittingOverride, setSubmittingOverride] = useState(false);

  const loadOrders = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await adminService.getOrders(
          { search: debouncedSearch || undefined, orderStatus, paymentStatus, page, limit: 12 },
          signal
        );
        const list = res?.data?.orders || [];
        setOrders(list);
        if (res?.data?.summary) setSummary(res.data.summary);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 12, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load marketplace orders.");
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, orderStatus, paymentStatus, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [loadOrders]);

  async function openInspectModal(orderId) {
    setDetailLoading(true);
    setTargetVendorOrderId("");
    setOverrideOrderStatus("Processing");
    setOverridePayStatus("");
    setOverrideReason("");
    setDetailData({ loadingPlaceholder: true });
    try {
      const res = await adminService.getOrderById(orderId);
      setDetailData(res?.data || null);
      if (res?.data?.order?.orderStatus) {
        setOverrideOrderStatus(res.data.order.orderStatus);
      }
    } catch (err) {
      toast.error(err?.message || "Unable to fetch order details.");
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  }

  function handlePreSubmitOverride(e) {
    e.preventDefault();
    if (overrideReason.trim().length < 5) {
      toast.error("Administrative override reason must be at least 5 characters.");
      return;
    }
    setConfirmOpen(true);
  }

  async function executeOverride() {
    if (!detailData?.order?._id) return;
    setSubmittingOverride(true);
    try {
      const payload = {
        orderStatus: overrideOrderStatus,
        ...(overridePayStatus ? { paymentStatus: overridePayStatus } : {}),
        ...(targetVendorOrderId ? { vendorOrderId: targetVendorOrderId } : {}),
        reason: overrideReason.trim(),
      };
      const res = await adminService.overrideOrderStatus(detailData.order._id, payload);
      setDetailData(res?.data || null);
      setConfirmOpen(false);
      setOverrideReason("");
      toast.success("Admin order override saved & recorded in ActivityLog.");
      await loadOrders();
    } catch (err) {
      toast.error(err?.message || "Admin override failed.");
      setConfirmOpen(false);
    } finally {
      setSubmittingOverride(false);
    }
  }

  const columns = [
    {
      key: "orderNumber",
      label: "Parent Order #",
      render: (row) => (
        <div>
          <p className="font-mono font-bold text-navy-950">{row.orderNumber}</p>
          <p className="text-[11px] text-slate-500">
            {new Date(row.createdAt).toLocaleDateString()}
          </p>
        </div>
      ),
    },
    {
      key: "customerId",
      label: "Customer",
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.customerId?.name || "Customer"}</p>
          <p className="text-xs text-slate-500">{row.customerId?.email || "—"}</p>
        </div>
      ),
    },
    {
      key: "subOrders",
      label: "Vendors",
      render: (row) => (
        <span className="text-xs font-semibold text-navy-900">
          {row.subOrders?.length || 0} sub-order(s)
        </span>
      ),
    },
    {
      key: "totalAmountPaise",
      label: "Grand Total",
      render: (row) => (
        <span className="font-bold text-navy-950">
          {formatINRFromPaise(row.totalAmountPaise)}
        </span>
      ),
    },
    {
      key: "paymentStatus",
      label: "Payment",
      render: (row) => <StatusBadge status={row.paymentStatus} />,
    },
    {
      key: "orderStatus",
      label: "Overall Status",
      render: (row) => <StatusBadge status={row.orderStatus} />,
    },
    {
      key: "actions",
      label: "Manage",
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => openInspectModal(row._id)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Inspect
        </Button>
      ),
    },
  ];

  const inspectedOrder = detailData?.order || null;
  const inspectedLogs = detailData?.auditLogs || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Marketplace Orders & Sub-Orders"
        description="Inspect multi-vendor parent orders, linked vendor sub-orders, simulated payment records, and execute audited overrides."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Orders"
          value={summary.totalOrders}
          hint={`${summary.cancelledOrders} cancelled`}
          icon={ShoppingCart}
          tone="navy"
        />
        <StatCard
          label="In-Flight Orders"
          value={summary.activeOrders}
          hint="Pending to Shipped"
          icon={Package}
          tone="blue"
        />
        <StatCard
          label="Delivered Orders"
          value={summary.deliveredOrders}
          hint="Fulfilled across vendors"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Simulated Paid Gross"
          value={formatINRFromPaise(summary.paidGrossPaise)}
          hint="Academic test settlements"
          icon={CreditCard}
          tone="green"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search order # or customer name/email..."
          label="Search marketplace orders"
        />
        <Select
          aria-label="Filter by order status"
          value={orderStatus}
          onChange={(e) => {
            setOrderStatus(e.target.value);
            setPage(1);
          }}
          options={ORDER_STATUS_OPTIONS}
        />
        <Select
          aria-label="Filter by payment status"
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          options={PAYMENT_STATUS_OPTIONS}
        />
      </div>

      {loading ? (
        <SkeletonLoader variant="table" count={5} />
      ) : error ? (
        <ErrorState
          title="Could not load marketplace orders"
          message={error}
          onRetry={() => loadOrders()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={orders}
          rowKey="_id"
          emptyTitle="No marketplace orders yet"
          emptyDescription="Completed multi-vendor customer checkouts appear here cleanly."
        />
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}

      {/* Inspect & Override Modal */}
      <Modal
        isOpen={Boolean(detailData)}
        onClose={() => !submittingOverride && setDetailData(null)}
        title={
          inspectedOrder
            ? `Order Oversight — ${inspectedOrder.orderNumber}`
            : "Loading Order..."
        }
        maxWidthClass="max-w-4xl"
      >
        {detailLoading || !inspectedOrder ? (
          <SkeletonLoader variant="card" count={2} />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="font-bold text-navy-950">Customer</p>
                <p className="mt-1">{inspectedOrder.customerId?.name}</p>
                <p className="text-slate-500">{inspectedOrder.customerId?.email}</p>
              </div>
              <div>
                <p className="font-bold text-navy-950">Payment Simulation</p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={inspectedOrder.paymentStatus} />
                  <span>{inspectedOrder.paymentMethod}</span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {inspectedOrder.paymentId?.transactionReference || "No payment tx"}
                </p>
              </div>
              <div>
                <p className="font-bold text-navy-950">Order Total & State</p>
                <p className="mt-1 text-sm font-bold text-navy-950">
                  {formatINRFromPaise(inspectedOrder.totalAmountPaise)}
                </p>
                <StatusBadge status={inspectedOrder.orderStatus} />
              </div>
            </div>

            {/* Child Vendor Sub-Orders */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-navy-900">
                Vendor Sub-Orders ({inspectedOrder.subOrders?.length || 0})
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {(inspectedOrder.subOrders || []).map((sub) => (
                  <div
                    key={sub._id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-navy-950">
                        <Store className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                        {sub.vendorName || sub.vendorId?.businessName}
                      </span>
                      <StatusBadge status={sub.fulfilmentStatus} />
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      {sub.vendorOrderNumber} · Comm: {formatINRFromPaise(sub.commissionAmountPaise)}{" "}
                      · Earn: {formatINRFromPaise(sub.vendorEarningsPaise)}
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {(sub.productSnapshots || []).map((line, i) => (
                        <li key={`${line.productId}-${i}`} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ProductImage
                              src={line.image}
                              alt={line.productName}
                              aspectClass="h-9 w-9 shrink-0"
                              paddingClass="p-0.5"
                              containerClassName="rounded border border-slate-200"
                            />
                            <span className="truncate font-medium text-navy-950">
                              {line.productName} × {line.quantity}
                            </span>
                          </div>
                          <span className="shrink-0 font-semibold">
                            {formatINRFromPaise(line.lineTotalPaise)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Audited Admin Override Form */}
            <form
              onSubmit={handlePreSubmitOverride}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-brand-600" aria-hidden="true" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-navy-950">
                  Admin Status Override (Recorded in ActivityLog)
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Scope
                  </label>
                  <select
                    value={targetVendorOrderId}
                    onChange={(e) => setTargetVendorOrderId(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    <option value="">Entire Parent Order</option>
                    {(inspectedOrder.subOrders || []).map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.vendorOrderNumber} ({sub.vendorName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Target Order Status
                  </label>
                  <select
                    value={overrideOrderStatus}
                    onChange={(e) => setOverrideOrderStatus(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    {OVERRIDE_STATUS_CHOICES.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Payment Override (Optional)
                  </label>
                  <select
                    value={overridePayStatus}
                    onChange={(e) => setOverridePayStatus(e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                  >
                    {OVERRIDE_PAY_CHOICES.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <textarea
                rows={2}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Required audit reason (at least 5 characters)..."
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
              />

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={submittingOverride}>
                  Apply Audited Override
                </Button>
              </div>
            </form>

            {inspectedLogs.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 pt-3">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-900">
                  <Activity className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  Order Audit Trail
                </p>
                <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
                  {inspectedLogs.map((log) => (
                    <li
                      key={log._id}
                      className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 text-slate-600"
                    >
                      <span>{log.description}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(log.createdAt).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={executeOverride}
        confirmLabel={submittingOverride ? "Applying..." : "Confirm Admin Override"}
        variant="primary"
        title="Confirm Administrative Order Override?"
        message={`Set ${
          targetVendorOrderId ? "selected sub-order" : "parent order"
        } to "${overrideOrderStatus}"? This action is logged permanently in ActivityLog.`}
      />
    </div>
  );
}
