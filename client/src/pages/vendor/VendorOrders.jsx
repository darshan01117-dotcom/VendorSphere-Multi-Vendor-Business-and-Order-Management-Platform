import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  MapPin,
  Package,
  Truck,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../context/ToastContext.jsx";
import { orderService } from "../../services/order.service.js";
import { vendorService } from "../../services/vendor.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Sub-Order Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Processing", label: "Processing" },
  { value: "Shipped", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Return Requested", label: "Return Requested" },
  { value: "Returned", label: "Returned" },
];

const NEXT_ACTIONS_BY_STATUS = {
  Pending: [
    { status: "Confirmed", label: "Confirm Order", variant: "primary" },
    { status: "Cancelled", label: "Cancel Sub-Order", variant: "danger" },
  ],
  Confirmed: [
    { status: "Processing", label: "Start Processing", variant: "primary" },
    { status: "Cancelled", label: "Cancel Sub-Order", variant: "danger" },
  ],
  Processing: [
    { status: "Shipped", label: "Mark Shipped", variant: "primary" },
    { status: "Cancelled", label: "Cancel Sub-Order", variant: "danger" },
  ],
  Shipped: [{ status: "Delivered", label: "Mark Delivered", variant: "primary" }],
  "Return Requested": [{ status: "Returned", label: "Approve Return", variant: "outline" }],
};

export default function VendorOrders() {
  const toast = useToast();

  const [vendorProfile, setVendorProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [vendorOrders, setVendorOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalSubtotalPaise: 0,
    totalCommissionPaise: 0,
    totalEarningsPaise: 0,
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  // Confirm / Ship Dialog state
  const [confirmTransition, setConfirmTransition] = useState({
    open: false,
    subOrder: null,
    targetStatus: "",
  });
  const [carrierInput, setCarrierInput] = useState("");
  const [trackingNumberInput, setTrackingNumberInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [submittingStatus, setSubmittingStatus] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setProfileLoading(true);
    vendorService
      .getMyVendorProfile(controller.signal)
      .then((res) => setVendorProfile(res?.data?.vendorProfile || null))
      .catch((err) => {
        if (!err?.isCanceled) setError(err?.message || "Failed to verify vendor status.");
      })
      .finally(() => setProfileLoading(false));
    return () => controller.abort();
  }, []);

  const isApprovedVendor =
    vendorProfile?.approvalStatus === "Approved" && vendorProfile?.isActive !== false;

  const loadOrders = useCallback(
    async (signal) => {
      if (!isApprovedVendor) return;
      setLoading(true);
      setError("");
      try {
        const res = await orderService.getVendorOrders(
          { status: statusFilter, search: debouncedSearch || undefined, page, limit: 10 },
          signal
        );
        const list = res?.data?.vendorOrders || [];
        setVendorOrders(list);
        if (res?.data?.summary) setSummary(res.data.summary);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 10, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load incoming vendor orders.");
        }
      } finally {
        setLoading(false);
      }
    },
    [isApprovedVendor, statusFilter, debouncedSearch, page]
  );

  useEffect(() => {
    if (!isApprovedVendor) return undefined;
    const controller = new AbortController();
    loadOrders(controller.signal);
    return () => controller.abort();
  }, [isApprovedVendor, loadOrders]);

  function initiateTransition(subOrder, targetStatus) {
    setCarrierInput(subOrder.trackingInfo?.carrier || "");
    setTrackingNumberInput(subOrder.trackingInfo?.trackingNumber || "");
    setNoteInput("");
    setConfirmTransition({ open: true, subOrder, targetStatus });
  }

  async function submitStatusUpdate() {
    const { subOrder, targetStatus } = confirmTransition;
    if (!subOrder || !targetStatus) return;
    setSubmittingStatus(true);
    try {
      await orderService.updateVendorOrderStatus(subOrder._id, {
        status: targetStatus,
        ...(noteInput.trim() ? { note: noteInput.trim() } : {}),
        ...(targetStatus === "Shipped"
          ? {
              trackingInfo: {
                carrier: carrierInput.trim(),
                trackingNumber: trackingNumberInput.trim(),
              },
            }
          : {}),
      });
      toast.success(
        `Sub-order ${subOrder.vendorOrderNumber} transitioned to "${targetStatus}".`
      );
      setConfirmTransition({ open: false, subOrder: null, targetStatus: "" });
      await loadOrders();
    } catch (err) {
      toast.error(err?.message || "Unable to update sub-order status.");
    } finally {
      setSubmittingStatus(false);
    }
  }

  if (profileLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Vendor Orders & Fulfilment" />
        <SkeletonLoader variant="stat" count={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Orders & Fulfilment"
        description="Manage only your storefront's assigned vendor sub-orders, delivery details, commissions, and shipping milestones."
      />

      {!isApprovedVendor ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-700" aria-hidden="true" />
                <h2 className="text-base font-bold text-navy-950">
                  Approved Vendor Verification Required
                </h2>
              </div>
              <p className="max-w-2xl text-sm text-slate-700">
                Your store status is currently{" "}
                <strong>{vendorProfile?.approvalStatus || "Pending"}</strong>. Order management
                unlocks automatically once an Administrator approves your business profile.
              </p>
            </div>
            <Link to="/vendor/profile">
              <Button size="sm">Open Business Profile</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Sub-Orders"
              value={pagination.total}
              hint="Assigned strictly to your store"
              icon={ClipboardList}
              tone="navy"
            />
            <StatCard
              label="Gross Store Sales"
              value={formatINRFromPaise(summary.totalSubtotalPaise)}
              hint="Excl. cancelled & returned"
              icon={Package}
              tone="blue"
            />
            <StatCard
              label="Platform Commission"
              value={formatINRFromPaise(summary.totalCommissionPaise)}
              hint={`${vendorProfile?.commissionRate ?? 5}% agreed rate`}
              icon={IndianRupee}
              tone="navy"
            />
            <StatCard
              label="Estimated Earnings"
              value={formatINRFromPaise(summary.totalEarningsPaise)}
              hint="Net seller earnings"
              icon={CheckCircle2}
              tone="green"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search sub-order # (VO-...)..."
              label="Search vendor orders"
            />
            <Select
              aria-label="Filter by fulfilment status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={STATUS_FILTER_OPTIONS}
            />
          </div>

          {loading ? (
            <SkeletonLoader variant="card" count={2} />
          ) : error ? (
            <ErrorState
              title="Could not load vendor orders"
              message={error}
              onRetry={() => loadOrders()}
            />
          ) : vendorOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No vendor sub-orders found"
              description="Customer purchases containing products from your store will appear here."
            />
          ) : (
            <div className="space-y-4">
              {vendorOrders.map((sub) => {
                const parentOrder = sub.orderId || {};
                const addr = sub.shippingAddress || {};
                const actions = NEXT_ACTIONS_BY_STATUS[sub.fulfilmentStatus] || [];
                const blockedByPayment = parentOrder.paymentStatus === "Failed";

                return (
                  <section
                    key={sub._id}
                    className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-navy-950">
                            {sub.vendorOrderNumber}
                          </h2>
                          <span className="font-mono text-xs text-slate-500">
                            Parent: {parentOrder.orderNumber || "—"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Placed: {new Date(sub.createdAt).toLocaleString()} · Payment Method:{" "}
                          {parentOrder.paymentMethod || "simulated"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={parentOrder.paymentStatus || "Pending"} />
                        <StatusBadge status={sub.fulfilmentStatus} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      {/* Items */}
                      <ul className="divide-y divide-slate-100 lg:col-span-2">
                        {(sub.productSnapshots || []).map((line, idx) => (
                          <li
                            key={`${line.productId}-${idx}`}
                            className="flex items-center justify-between gap-3 py-2.5"
                          >
                            <div className="flex items-center gap-3">
                              <ProductImage
                                src={line.image}
                                alt={line.productName}
                                aspectClass="h-12 w-14 shrink-0"
                                paddingClass="p-1"
                                containerClassName="rounded border border-slate-200"
                              />
                              <div>
                                <p className="text-sm font-semibold text-navy-950">
                                  {line.productName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  SKU: {line.sku || "—"} · Qty: {line.quantity} &times;{" "}
                                  {formatINRFromPaise(line.unitPricePaise)}
                                </p>
                              </div>
                            </div>
                            <span className="text-sm font-bold text-navy-950">
                              {formatINRFromPaise(line.lineTotalPaise)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {/* Limited Fulfilment Delivery Info & Financial Summary */}
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                        <div>
                          <p className="flex items-center gap-1 font-bold text-navy-950">
                            <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                            Fulfilment Recipient
                          </p>
                          <p className="mt-1 text-slate-700">
                            <strong>{addr.fullName || "Customer"}</strong> ({addr.phone || "—"})
                          </p>
                          <p className="text-slate-600">
                            {addr.addressLine}
                            {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                          </p>
                          <p className="text-slate-600">
                            {addr.city}, {addr.state} - {addr.postalCode}
                          </p>
                        </div>

                        <dl className="space-y-1 border-t border-slate-200 pt-2">
                          <div className="flex justify-between">
                            <dt className="text-slate-600">Sub-Order Subtotal</dt>
                            <dd className="font-semibold text-navy-950">
                              {formatINRFromPaise(sub.subtotalPaise)}
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-slate-600">
                              Platform Commission ({sub.commissionRate}%)
                            </dt>
                            <dd className="font-semibold text-red-700">
                              -{formatINRFromPaise(sub.commissionAmountPaise)}
                            </dd>
                          </div>
                          <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-emerald-700">
                            <dt>Your Earnings</dt>
                            <dd>{formatINRFromPaise(sub.vendorEarningsPaise)}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    {sub.trackingInfo?.trackingNumber && (
                      <p className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Truck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                        Dispatched via <strong>{sub.trackingInfo.carrier || "Courier"}</strong> ·{" "}
                        <span className="font-mono">{sub.trackingInfo.trackingNumber}</span>
                      </p>
                    )}

                    {/* Action Controls */}
                    {actions.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        {blockedByPayment ? (
                          <span className="text-xs font-medium text-red-700">
                            Advancing order is paused because payment failed (may still cancel).
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">
                            Transition sub-order status cleanly:
                          </span>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {actions.map((act) => (
                            <Button
                              key={act.status}
                              size="sm"
                              variant={act.variant}
                              disabled={blockedByPayment && act.status !== "Cancelled"}
                              onClick={() => initiateTransition(sub, act.status)}
                            >
                              {act.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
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
        </>
      )}

      {/* Shipping Tracking Input Modal (when marking Shipped) or ConfirmationDialog */}
      {confirmTransition.targetStatus === "Shipped" ? (
        <Modal
          isOpen={confirmTransition.open}
          onClose={() =>
            !submittingStatus &&
            setConfirmTransition({ open: false, subOrder: null, targetStatus: "" })
          }
          title={`Mark Shipped — ${confirmTransition.subOrder?.vendorOrderNumber}`}
        >
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-950">
                Shipping Carrier (Optional)
              </label>
              <input
                type="text"
                value={carrierInput}
                onChange={(e) => setCarrierInput(e.target.value)}
                placeholder="e.g., BlueDart / Delhivery"
                className="min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-950">
                Tracking Number (Optional)
              </label>
              <input
                type="text"
                value={trackingNumberInput}
                onChange={(e) => setTrackingNumberInput(e.target.value)}
                placeholder="e.g., VS-TRK-882910"
                className="min-h-[38px] w-full rounded-lg border border-slate-300 px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-950">
                Fulfilment Note (Optional)
              </label>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Dispatched from Bengaluru hub"
                className="min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                disabled={submittingStatus}
                onClick={() =>
                  setConfirmTransition({ open: false, subOrder: null, targetStatus: "" })
                }
              >
                Cancel
              </Button>
              <Button disabled={submittingStatus} onClick={submitStatusUpdate}>
                {submittingStatus ? "Updating..." : "Confirm Mark Shipped"}
              </Button>
            </div>
          </div>
        </Modal>
      ) : (
        <ConfirmationDialog
          isOpen={confirmTransition.open}
          onCancel={() =>
            setConfirmTransition({ open: false, subOrder: null, targetStatus: "" })
          }
          onConfirm={submitStatusUpdate}
          confirmLabel={
            submittingStatus
              ? "Updating..."
              : `Confirm ${confirmTransition.targetStatus}`
          }
          variant={confirmTransition.targetStatus === "Cancelled" ? "danger" : "primary"}
          title={`Update Sub-Order to "${confirmTransition.targetStatus}"?`}
          message={
            confirmTransition.targetStatus === "Cancelled"
              ? `Cancelling ${confirmTransition.subOrder?.vendorOrderNumber} will restore stock for these items and recalculate the parent order state.`
              : `Update ${confirmTransition.subOrder?.vendorOrderNumber} to "${confirmTransition.targetStatus}" and notify the customer?`
          }
        />
      )}
    </div>
  );
}
