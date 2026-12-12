import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  IndianRupee,
  Package,
  Store,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useNotifications } from "../../hooks/useNotifications.js";
import { vendorService } from "../../services/vendor.service.js";
import { productService } from "../../services/product.service.js";
import { orderService } from "../../services/order.service.js";

const STATUS_GUIDANCE = {
  Pending:
    "Your business application has been received and queued for review. Upload verification documents under Business Profile to speed up approval.",
  "Under Review":
    "An administrator is currently reviewing your business profile and uploaded verification documents.",
  "Correction Required":
    "Administrator requested corrections before approval. Review the remarks below, update your profile/documents, and click Resubmit.",
  Approved:
    "Your storefront is Verified & Approved. Approved-vendor selling operations are unlocked.",
  Rejected:
    "Your vendor application was declined. Address the remarks below and resubmit if eligible.",
  Suspended:
    "Your vendor account is suspended. Approved-vendor selling actions are disabled.",
};

export default function VendorDashboard() {
  const { vendorProfile: authVendor } = useAuth();
  const { notifications: liveNotifications } = useNotifications();
  const [profile, setProfile] = useState(authVendor || null);
  const [productMetrics, setProductMetrics] = useState({ total: 0, lowStock: 0 });
  const [orderMetrics, setOrderMetrics] = useState({ total: 0, earningsPaise: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notifications = liveNotifications.slice(0, 5);

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const profileRes = await vendorService.getMyVendorProfile(signal);
      const resolvedProfile = profileRes?.data?.vendorProfile || null;
      setProfile(resolvedProfile);

      if (resolvedProfile?.approvalStatus === "Approved") {
        const [prodRes, ordRes] = await Promise.all([
          productService.getMyProducts({ limit: 50 }, signal).catch(() => null),
          orderService.getVendorOrders({ limit: 5 }, signal).catch(() => null),
        ]);
        const list = prodRes?.data?.products || [];
        const low = list.filter((p) => p.stock <= (p.lowStockThreshold ?? 5)).length;
        setProductMetrics({
          total: prodRes?.data?.pagination?.total ?? list.length,
          lowStock: low,
        });
        setOrderMetrics({
          total: ordRes?.data?.pagination?.total ?? 0,
          earningsPaise: ordRes?.data?.summary?.totalEarningsPaise ?? 0,
        });
      }
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Failed to load vendor business profile.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const status = profile?.approvalStatus || "Pending";
  const isApproved = status === "Approved";
  const completion = profile?.completionPercent ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Business Dashboard"
        description="Track business verification progress, profile completion, remarks, and persisted notifications."
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={status} />
            <Link to="/vendor/profile">
              <Button size="sm">
                {status === "Correction Required" || status === "Rejected"
                  ? "Fix & Resubmit"
                  : "Business Profile & Docs"}
              </Button>
            </Link>
          </div>
        }
      />

      {loading ? (
        <SkeletonLoader variant="stat" count={4} />
      ) : error ? (
        <ErrorState
          title="Could not load vendor workspace"
          message={error}
          onRetry={() => loadDashboard()}
        />
      ) : (
        <>
          <div
            className={`rounded-xl border p-4 ${
              isApproved
                ? "border-emerald-200 bg-emerald-50"
                : status === "Rejected" || status === "Suspended"
                ? "border-red-200 bg-red-50"
                : "border-amber-200 bg-amber-50"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {isApproved ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-amber-700" />
                  )}
                  <h2 className="text-sm font-bold text-navy-950">
                    Verification Status: {status}
                  </h2>
                </div>
                <p className="text-xs text-slate-700">
                  {STATUS_GUIDANCE[status] || "Verification status tracked in MongoDB."}
                </p>
                {profile?.adminRemarks && (
                  <p className="mt-2 rounded-lg border border-white/70 bg-white px-3 py-2 text-xs text-navy-950">
                    <strong>Admin Remark:</strong> {profile.adminRemarks}
                  </p>
                )}
              </div>
              {!isApproved && (
                <Link to="/vendor/profile">
                  <Button size="sm" variant="outline">
                    Update Profile / Documents
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Verification Status"
              value={status}
              hint={isApproved ? "Approved seller unlocked" : "Approved status required to sell"}
              icon={ClipboardCheck}
              tone={isApproved ? "green" : "blue"}
            />
            <StatCard
              label="Profile Completion"
              value={`${completion}%`}
              hint="Business details + docs"
              icon={Store}
              tone="navy"
            />
            <StatCard
              label="Verification Docs"
              value={profile?.verificationDocuments?.length || 0}
              hint="Stored privately (max 5)"
              icon={FileText}
              tone="blue"
            />
            <StatCard
              label="Platform Commission"
              value={`${profile?.commissionRate ?? 5}%`}
              hint="Configured commission rate"
              icon={IndianRupee}
              tone="green"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-navy-950">Business Overview</h2>
                <Link
                  to="/vendor/profile"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Edit Profile & Upload Docs →
                </Link>
              </div>
              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-slate-500">Store Name</dt>
                  <dd className="mt-0.5 font-medium text-navy-950">
                    {profile?.businessName || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Primary Category</dt>
                  <dd className="mt-0.5 font-medium text-navy-950">
                    {profile?.category || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Contact Email & Phone</dt>
                  <dd className="mt-0.5 text-slate-700">
                    {profile?.contactInfo?.email || "Not set"} ·{" "}
                    {profile?.contactInfo?.phone || "No phone"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-500">Business Address</dt>
                  <dd className="mt-0.5 text-slate-700">
                    {profile?.businessAddress?.addressLine || "Not provided yet"}
                    {profile?.businessAddress?.city ? `, ${profile.businessAddress.city}` : ""}
                  </dd>
                </div>
              </dl>

              {!isApproved ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <Package className="h-4 w-4 shrink-0 text-brand-600" />
                  <span>
                    Product publishing and incoming order management unlock automatically once an
                    Administrator sets your account to <strong>Approved</strong>.
                  </span>
                </div>
              ) : (
                <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-navy-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-700" />
                      <span>
                        <strong>{productMetrics.total}</strong> catalog listing(s) ·{" "}
                        <strong>{productMetrics.lowStock}</strong> low-stock alert(s)
                      </span>
                    </div>
                    <Link
                      to="/vendor/products"
                      className="font-semibold text-brand-700 hover:underline"
                    >
                      Manage Products & Stock →
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/70 pt-2">
                    <span>
                      <strong>{orderMetrics.total}</strong> incoming sub-order(s) · Est. Net
                      Earnings: <strong>₹{Math.round(orderMetrics.earningsPaise / 100)}</strong>
                    </span>
                    <Link
                      to="/vendor/orders"
                      className="font-semibold text-brand-700 hover:underline"
                    >
                      Manage Vendor Orders →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-brand-600" />
                <h2 className="text-base font-semibold text-navy-950">Recent Notifications</h2>
              </div>

              {notifications.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="No notifications yet"
                  description="Verification status updates will persist here."
                />
              ) : (
                <ul className="space-y-2">
                  {notifications.map((note) => (
                    <li
                      key={note._id}
                      className={`rounded-lg border p-2.5 text-xs ${
                        note.isRead
                          ? "border-slate-100 bg-white text-slate-600"
                          : "border-brand-100 bg-brand-50/50 text-navy-950"
                      }`}
                    >
                      <p className="font-semibold">{note.title}</p>
                      <p className="mt-0.5 text-slate-600">{note.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
