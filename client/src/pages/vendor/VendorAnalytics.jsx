import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, IndianRupee, Package, ShoppingBag } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import DateRangeFilter from "../../components/analytics/DateRangeFilter.jsx";
import ChartContainer from "../../components/analytics/ChartContainer.jsx";
import {
  OrderStatusPieChart,
  ProductPerformanceChart,
  SalesLineChart,
} from "../../components/analytics/AnalyticsCharts.jsx";
import { analyticsService } from "../../services/analytics.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";

export default function VendorAnalytics() {
  const [filters, setFilters] = useState({
    preset: "30d",
    startDate: "",
    endDate: "",
    granularity: "daily",
  });
  const [data, setData] = useState({
    overview: null,
    sales: [],
    products: null,
    orders: null,
    earnings: null,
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

      const [ov, sa, pr, or, ea] = await Promise.all([
        analyticsService.getVendorOverview(params, signal),
        analyticsService.getVendorSales(params, signal),
        analyticsService.getVendorProducts(params, signal),
        analyticsService.getVendorOrders(params, signal),
        analyticsService.getVendorEarnings(params, signal),
      ]);

      setData({
        overview: ov?.data?.overview || null,
        sales: sa?.data?.series || [],
        products: pr?.data || null,
        orders: or?.data || null,
        earnings: ea?.data?.earnings || null,
      });
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Failed to load vendor analytics.");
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
  const ea = data.earnings || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales, Commission & Estimated Earnings"
        description="Vendor-scoped MongoDB aggregations for your sub-orders, inventory alerts, and net earnings."
      />

      <DateRangeFilter
        preset={filters.preset}
        startDate={filters.startDate}
        endDate={filters.endDate}
        granularity={filters.granularity}
        onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
      />

      {error && <ErrorState title="Vendor Analytics Error" message={error} />}

      {loading ? (
        <SkeletonLoader variant="stat" count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Gross Sales"
            value={formatINRFromPaise(ov.grossSalesPaise || 0)}
            hint={`${ov.totalOrders || 0} sub-orders`}
            icon={IndianRupee}
            tone="navy"
          />
          <StatCard
            label="Net Vendor Earnings"
            value={formatINRFromPaise(ov.netVendorEarningsPaise || 0)}
            hint={`Commission: ${formatINRFromPaise(ov.platformCommissionPaise || 0)}`}
            icon={ShoppingBag}
            tone="green"
          />
          <StatCard
            label="Active Products"
            value={ov.activeProducts || 0}
            hint={`${ov.totalProducts || 0} total listed`}
            icon={Package}
            tone="blue"
          />
          <StatCard
            label="Stock Alerts"
            value={`${ov.lowStockProducts || 0} Low / ${ov.outOfStockProducts || 0} Out`}
            hint="Products needing restock"
            icon={AlertTriangle}
            tone="amber"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartContainer
          title="Vendor Sales Trend"
          subtitle="Gross sub-order revenue over time"
          loading={loading}
          error={error}
          isEmpty={data.sales.length === 0}
        >
          <SalesLineChart data={data.sales} dataKey="salesPaise" name="Gross Sales (INR)" />
        </ChartContainer>

        <ChartContainer
          title="Orders by Fulfilment Status"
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
          title="Product Sales vs Stock"
          subtitle="Your top products by units sold"
          loading={loading}
          error={error}
          isEmpty={(data.products?.bestSellingProducts || []).length === 0}
        >
          <ProductPerformanceChart data={data.products?.bestSellingProducts || []} />
        </ChartContainer>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h3 className="text-base font-semibold text-navy-950">Earnings Summary</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Calculated in integer paise from persisted VendorOrder snapshots.
          </p>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-600">Gross Item Revenue</dt>
              <dd className="font-semibold text-navy-950">
                {formatINRFromPaise(ea.grossItemRevenuePaise || 0)}
              </dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-600">Platform Commission Deducted</dt>
              <dd className="font-semibold text-rose-600">
                -{formatINRFromPaise(ea.commissionDeductedPaise || 0)}
              </dd>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-600">Cancelled / Returned Adjustments</dt>
              <dd className="font-semibold text-amber-700">
                {formatINRFromPaise(ea.refundAdjustmentsPaise || 0)}
              </dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-bold text-emerald-700">
              <dt>Net Vendor Earnings</dt>
              <dd>{formatINRFromPaise(ea.netVendorEarningsPaise || 0)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
