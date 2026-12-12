import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Heart, MapPin, Package, ShoppingCart } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import Button from "../../components/common/Button.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useNotifications } from "../../hooks/useNotifications.js";
import { addressService } from "../../services/address.service.js";
import { orderService } from "../../services/order.service.js";
import { analyticsService } from "../../services/analytics.service.js";
import { wishlistService } from "../../services/wishlist.service.js";
import ChartContainer from "../../components/analytics/ChartContainer.jsx";
import {
  OrderStatusPieChart,
  SalesLineChart,
} from "../../components/analytics/AnalyticsCharts.jsx";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { getPrimaryProductImage } from "../../utils/productImages.js";

export default function CustomerDashboard() {
  const { itemCount, subtotalPaise, vendorCount } = useCart();
  const { notifications: liveNotifications } = useNotifications();

  const [wishlistItems, setWishlistItems] = useState([]);
  const [addressCount, setAddressCount] = useState(0);
  const [recentOrders, setRecentOrders] = useState([]);
  const [totalOrdersCount, setTotalOrdersCount] = useState(0);
  const [orderAnalytics, setOrderAnalytics] = useState({ byStatus: [], purchaseHistory: [] });
  const [loading, setLoading] = useState(true);

  const notifications = liveNotifications.slice(0, 5);

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    try {
      const [wishRes, addrRes, ordRes, analyticsRes] = await Promise.all([
        wishlistService.getWishlist(signal).catch(() => null),
        addressService.getAddresses(signal).catch(() => null),
        orderService.getMyOrders({ limit: 4 }, signal).catch(() => null),
        analyticsService.getCustomerOrders({ preset: "90d" }, signal).catch(() => null),
      ]);
      setWishlistItems(wishRes?.data?.wishlist?.items || []);
      setAddressCount(addrRes?.data?.count ?? 0);
      setRecentOrders(ordRes?.data?.orders || []);
      setTotalOrdersCount(ordRes?.data?.pagination?.total ?? 0);
      setOrderAnalytics({
        byStatus: analyticsRes?.data?.byStatus || [],
        purchaseHistory: analyticsRes?.data?.purchaseHistory || [],
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Dashboard"
        description="Live MongoDB orders, multi-vendor cart summary, saved wishlist products, delivery addresses, and notifications."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/customer/orders">
              <Button size="sm" variant="outline">
                My Orders ({totalOrdersCount})
              </Button>
            </Link>
            <Link to="/customer/cart">
              <Button size="sm" variant="outline">
                Cart ({itemCount})
              </Button>
            </Link>
            <Link to="/products">
              <Button size="sm">Browse Products</Button>
            </Link>
          </div>
        }
      />

      {loading ? (
        <SkeletonLoader variant="stat" count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Orders"
            value={totalOrdersCount}
            hint="Multi-vendor parent orders"
            icon={Package}
            tone="navy"
          />
          <StatCard
            label="MongoDB Cart Items"
            value={itemCount}
            hint={`${vendorCount} vendor(s) · ${formatINRFromPaise(subtotalPaise)}`}
            icon={ShoppingCart}
            tone="blue"
          />
          <StatCard
            label="Saved Wishlist"
            value={wishlistItems.length}
            hint="Tracked across approved stores"
            icon={Heart}
            tone="navy"
          />
          <StatCard
            label="Delivery Addresses"
            value={addressCount}
            hint="Managed under Profile"
            icon={MapPin}
            tone="green"
          />
        </div>
      )}

      {/* Recent Orders + Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-950">Recent Orders</h2>
              <Link
                to="/customer/orders"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                View All Orders →
              </Link>
            </div>

            {loading ? (
              <SkeletonLoader variant="card" count={1} />
            ) : recentOrders.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No orders placed yet"
                description="Checkout your multi-vendor cart to track vendor shipments here."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentOrders.map((ord) => (
                  <li
                    key={ord._id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <Link
                        to={`/customer/orders/${ord._id}`}
                        className="font-bold text-navy-950 hover:text-brand-600 hover:underline"
                      >
                        {ord.orderNumber}
                      </Link>
                      <p className="text-slate-500">
                        {new Date(ord.createdAt).toLocaleDateString()} ·{" "}
                        {ord.subOrders?.length || 1} vendor(s) ·{" "}
                        <strong>{formatINRFromPaise(ord.totalAmountPaise)}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={ord.paymentStatus} />
                      <StatusBadge status={ord.orderStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-950">Saved Wishlist Highlights</h2>
              <Link
                to="/customer/wishlist"
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                Manage Wishlist →
              </Link>
            </div>

            {loading ? (
              <SkeletonLoader variant="card" count={2} />
            ) : wishlistItems.length === 0 ? (
              <EmptyState
                icon={Heart}
                title="No saved wishlist products"
                description="Click 'Add to Wishlist' on any product detail page to bookmark favorites."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {wishlistItems.slice(0, 3).map((product) => (
                  <Link
                    key={product.id}
                    to={`/products/${product.id}`}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-card transition-colors hover:border-brand-500"
                  >
                    <ProductImage
                      src={getPrimaryProductImage(product)}
                      alt={product.productName}
                      aspectClass="aspect-[4/3] w-full"
                      paddingClass="p-2"
                    />
                    <p className="mt-2 truncate text-xs font-semibold text-navy-950">
                      {product.productName}
                    </p>
                    <p className="text-xs font-bold text-brand-600">
                      {formatINRFromPaise(product.pricePaise)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-semibold text-navy-950">Notifications</h2>
          </div>
          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="Order confirmations and shipment milestones persist here cleanly."
            />
          ) : (
            <ul className="space-y-2">
              {notifications.map((note) => (
                <li
                  key={note._id}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                >
                  <p className="font-semibold text-navy-950">{note.title}</p>
                  <p className="mt-0.5 text-slate-600">{note.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartContainer
          title="My Orders by Status"
          subtitle="Last 90 days order distribution"
          loading={loading}
          isEmpty={orderAnalytics.byStatus.length === 0}
        >
          <OrderStatusPieChart data={orderAnalytics.byStatus} />
        </ChartContainer>

        <ChartContainer
          title="Purchase History"
          subtitle="Completed and active spending over time"
          loading={loading}
          isEmpty={orderAnalytics.purchaseHistory.length === 0}
        >
          <SalesLineChart
            data={orderAnalytics.purchaseHistory}
            dataKey="spentPaise"
            name="Spent (INR)"
          />
        </ChartContainer>
      </div>
    </div>
  );
}
