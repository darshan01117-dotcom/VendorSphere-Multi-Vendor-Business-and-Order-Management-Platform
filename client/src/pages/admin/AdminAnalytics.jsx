import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  IndianRupee,
  Package,
  ShoppingCart,
  Store,
  Users,
  XCircle,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import DateRangeFilter from "../../components/analytics/DateRangeFilter.jsx";
import ChartContainer from "../../components/analytics/ChartContainer.jsx";
import {
  OrdersBarChart,
  OrderStatusPieChart,
  ProductPerformanceChart,
  RevenueAreaChart,
  SalesLineChart,
  VendorComparisonChart,
} from "../../components/analytics/AnalyticsCharts.jsx";
import { analyticsService } from "../../services/analytics.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

export default function AdminAnalytics() {
  const [filters, setFilters] = useState({
    preset: "30d",
    startDate: "",
    endDate: "",
    granularity: "daily",
  });
  const [data, setData] = useState({
    overview: null,
    sales: [],
    orders: null,
    vendors: null,
    products: null,
    revenue: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const params = { preset: filters.preset, granularity: filters.granularity };
      if (filters.preset === "custom") {
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;
      }

      const [ov, sa, or, ve, pr, re] = await Promise.all([
        analyticsService.getAdminOverview(params, signal),
        analyticsService.getAdminSales(params, signal),
        analyticsService.getAdminOrders(params, signal),
        analyticsService.getAdminVendors(params, signal),
        analyticsService.getAdminProducts(params, signal),
        analyticsService.getAdminRevenue(params, signal),
      ]);

      setData({
        overview: ov?.data?.overview || null,
        sales: sa?.data?.series || [],
        orders: or?.data || null,
        vendors: ve?.data || null,
        products: pr?.data || null,
        revenue: re?.data || null,
      });
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Failed to load marketplace analytics.");
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const controller = new AbortController();
    loadAnalytics(controller.signal);
    return () => controller.abort();
  }, [loadAnalytics]);

  const ov = data.overview || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketplace Analytics & Reports"
        description="Real-time MongoDB aggregations across platform orders, GMV, commissions, vendors, and inventory."
      />

      <DateRangeFilter
        preset={filters.preset}
        startDate={filters.startDate}
        endDate={filters.endDate}
        granularity={filters.granularity}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
      />

      {error && <ErrorState title="Analytics Error" message={error} />}

      {loading ? (
        <SkeletonLoader variant="stat" count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Gross Sales (GMV)"
            value={formatINRFromPaise(ov.grossSalesPaise || 0)}
            hint={`${ov.totalOrders || 0} total orders`}
            icon={IndianRupee}
            tone="navy"
          />
          <StatCard
            label="Platform Commission"
            value={formatINRFromPaise(ov.platformCommissionPaise || 0)}
            hint={`Vendor earnings: ${formatINRFromPaise(ov.vendorEarningsPaise || 0)}`}
            icon={ShoppingCart}
            tone="green"
          />
          <StatCard
            label="Delivered / Cancelled"
            value={`${ov.deliveredOrders || 0} / ${ov.cancelledOrders || 0}`}
            hint={`${ov.pendingPayments || 0} pending payment(s)`}
            icon={CheckCircle2}
            tone="blue"
          />
          <StatCard
            label="Users & Vendors"
            value={`${ov.totalUsers || 0} / ${ov.approvedVendors || 0}`}
            hint={`${ov.pendingVendorApplications || 0} pending vendor app(s)`}
            icon={Users}
            tone="amber"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartContainer
          title="Sales Trend"
          subtitle="Non-cancelled, non-failed order totals in INR"
          loading={loading}
          error={error}
          isEmpty={data.sales.length === 0}
        >
          <SalesLineChart data={data.sales} />
        </ChartContainer>

        <ChartContainer
          title="Platform Revenue & Commission"
          subtitle="GMV vs platform commission from VendorOrders"
          loading={loading}
          error={error}
          isEmpty={(data.revenue?.revenueTrend || []).length === 0}
        >
          <RevenueAreaChart data={data.revenue?.revenueTrend || []} />
        </ChartContainer>

        <ChartContainer
          title="Orders by Status"
          subtitle={`Average Order Value: ${formatINRFromPaise(
            data.orders?.averageOrderValuePaise || 0
          )}`}
          loading={loading}
          error={error}
          isEmpty={(data.orders?.byStatus || []).length === 0}
        >
          <OrderStatusPieChart data={data.orders?.byStatus || []} />
        </ChartContainer>

        <ChartContainer
          title="Delivered vs Cancelled Orders"
          subtitle="Daily order completion comparison"
          loading={loading}
          error={error}
          isEmpty={(data.orders?.ordersOverTime || []).length === 0}
        >
          <OrdersBarChart data={data.orders?.ordersOverTime || []} />
        </ChartContainer>

        <ChartContainer
          title="Top Performing Vendors"
          subtitle="Gross sales vs net vendor earnings"
          loading={loading}
          error={error}
          isEmpty={(data.vendors?.topVendors || []).length === 0}
        >
          <VendorComparisonChart data={data.vendors?.topVendors || []} />
        </ChartContainer>

        <ChartContainer
          title="Best-Selling Products"
          subtitle={`Active: ${data.products?.inventorySummary?.activeCount || 0} | Low Stock: ${
            data.products?.inventorySummary?.lowStockCount || 0
          } | Out of Stock: ${data.products?.inventorySummary?.outOfStockCount || 0}`}
          loading={loading}
          error={error}
          isEmpty={(data.products?.bestSellingProducts || []).length === 0}
        >
          <ProductPerformanceChart data={data.products?.bestSellingProducts || []} />
        </ChartContainer>
      </div>

      {!loading && (data.revenue?.paymentBreakdown || []).length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-brand-600" />
            <h3 className="text-base font-semibold text-navy-950">
              Simulated Payment Status Breakdown
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {data.revenue.paymentBreakdown.map((item) => (
              <div
                key={item.status}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <p className="font-semibold text-navy-950">{item.status}</p>
                <p className="mt-1 text-slate-600">{item.count} payment(s)</p>
                <p className="font-bold text-brand-700">{formatINRFromPaise(item.amountPaise)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
