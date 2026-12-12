import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Ban,
  ClipboardCheck,
  Package,
  ShieldAlert,
  ShoppingCart,
  Store,
  UserCheck,
  Users,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Button from "../../components/common/Button.jsx";
import { adminService } from "../../services/admin.service.js";

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await adminService.getDashboard(signal);
      setDashboard(res?.data || null);
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Failed to load admin dashboard statistics.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboard(controller.signal);
    return () => controller.abort();
  }, [fetchDashboard]);

  const stats = dashboard?.stats || {};
  const recentApplications = dashboard?.recentApplications || [];
  const recentActivity = dashboard?.recentActivity || [];

  const applicationColumns = [
    {
      key: "businessName",
      label: "Business",
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.businessName}</p>
          <p className="text-xs text-slate-500">{row.ownerName}</p>
        </div>
      ),
    },
    { key: "category", label: "Category" },
    {
      key: "documentsCount",
      label: "Docs",
      render: (row) => (
        <span className="text-xs font-medium text-slate-600">{row.documentsCount} file(s)</span>
      ),
    },
    {
      key: "approvalStatus",
      label: "Status",
      render: (row) => <StatusBadge status={row.approvalStatus} />,
    },
    {
      key: "actions",
      label: "Review",
      render: () => (
        <Link to="/admin/vendors" className="text-xs font-semibold text-brand-600 hover:underline">
          Open Queue →
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Marketplace Dashboard"
        description="Live MongoDB marketplace counts, vendor verification queues, and recent audit activity."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/vendors">
              <Button size="sm">Review Vendor Queue</Button>
            </Link>
            <Link to="/admin/products">
              <Button size="sm" variant="outline">
                Moderate Products
              </Button>
            </Link>
            <Link to="/admin/categories">
              <Button size="sm" variant="outline">
                Categories
              </Button>
            </Link>
            <Link to="/admin/orders">
              <Button size="sm" variant="outline">
                Manage Orders
              </Button>
            </Link>
            <Link to="/admin/activity-logs">
              <Button size="sm" variant="outline">
                View Audit Logs
              </Button>
            </Link>
          </div>
        }
      />

      {loading ? (
        <SkeletonLoader variant="stat" count={4} />
      ) : error ? (
        <ErrorState
          title="Could not load admin dashboard"
          message={error}
          onRetry={() => fetchDashboard()}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Users"
              value={stats.totalUsers ?? 0}
              hint={`${stats.totalCustomers ?? 0} customers`}
              icon={Users}
              tone="navy"
            />
            <StatCard
              label="Total Vendors"
              value={stats.totalVendors ?? 0}
              hint={`${stats.approvedVendors ?? 0} approved sellers`}
              icon={Store}
              tone="blue"
            />
            <StatCard
              label="Verification Queue"
              value={stats.verificationQueueTotal ?? 0}
              hint={`${stats.pendingVendorApplications ?? 0} Pending · ${stats.underReviewVendors ?? 0} Review · ${stats.correctionRequiredVendors ?? 0} Fix`}
              icon={ClipboardCheck}
              tone="navy"
            />
            <StatCard
              label="Approved Vendors"
              value={stats.approvedVendors ?? 0}
              hint="Verified active storefronts"
              icon={UserCheck}
              tone="green"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Rejected Applications"
              value={stats.rejectedApplications ?? 0}
              hint="Applications declined w/ remarks"
              icon={ShieldAlert}
              tone="navy"
            />
            <StatCard
              label="Suspended Vendors"
              value={stats.suspendedVendors ?? 0}
              hint="Blocked from selling operations"
              icon={Ban}
              tone="navy"
            />
            <StatCard
              label="Total Products"
              value={stats.totalProducts ?? 0}
              hint="Stored across MongoDB catalog"
              icon={Package}
              tone="blue"
            />
            <StatCard
              label="Total Orders"
              value={stats.totalOrders ?? 0}
              hint="Split multi-vendor parent orders"
              icon={ShoppingCart}
              tone="green"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-navy-950">
                  Recent Vendor Applications
                </h2>
                <Link
                  to="/admin/vendors"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Manage All Vendors
                </Link>
              </div>
              <DataTable
                columns={applicationColumns}
                data={recentApplications}
                rowKey="_id"
                emptyTitle="No vendor applications yet"
                emptyDescription="Submitted vendor applications will appear here cleanly."
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-navy-950">Recent Audit Activity</h2>
                <Link
                  to="/admin/activity-logs"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Full Log
                </Link>
              </div>

              {recentActivity.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No recorded activity"
                  description="Admin reviews, uploads, and account actions appear here."
                />
              ) : (
                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-card">
                  {recentActivity.map((log) => (
                    <div key={log._id} className="space-y-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-navy-900">
                          {log.action}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700">{log.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
