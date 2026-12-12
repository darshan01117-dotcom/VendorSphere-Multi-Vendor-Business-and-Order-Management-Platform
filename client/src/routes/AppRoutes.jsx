import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
  Activity,
  BarChart3,
  ClipboardList,
  FolderTree,
  Heart,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Store,
  User,
  Users,
} from "lucide-react";
import PublicLayout from "../components/layout/PublicLayout.jsx";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import DashboardLayout from "../components/layout/DashboardLayout.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";
import RoleBasedRoute from "./RoleBasedRoute.jsx";

import Home from "../pages/public/Home.jsx";
import Products from "../pages/public/Products.jsx";
import ProductDetails from "../pages/public/ProductDetails.jsx";
import Vendors from "../pages/public/Vendors.jsx";
import VendorStore from "../pages/public/VendorStore.jsx";
import About from "../pages/public/About.jsx";
import Contact from "../pages/public/Contact.jsx";
import NotFound from "../pages/public/NotFound.jsx";

import Login from "../pages/auth/Login.jsx";
import Register from "../pages/auth/Register.jsx";
import ForgotPassword from "../pages/auth/ForgotPassword.jsx";
import ResetPassword from "../pages/auth/ResetPassword.jsx";
import AccessDenied from "../pages/auth/AccessDenied.jsx";

import CustomerDashboard from "../pages/customer/CustomerDashboard.jsx";
import CustomerProfile from "../pages/customer/CustomerProfile.jsx";
import CustomerCart from "../pages/customer/CustomerCart.jsx";
import CustomerCheckout from "../pages/customer/CustomerCheckout.jsx";
import CustomerOrders from "../pages/customer/CustomerOrders.jsx";
import CustomerOrderDetail from "../pages/customer/CustomerOrderDetail.jsx";
import CustomerOrderConfirmation from "../pages/customer/CustomerOrderConfirmation.jsx";
import CustomerWishlist from "../pages/customer/CustomerWishlist.jsx";

import VendorDashboard from "../pages/vendor/VendorDashboard.jsx";
import VendorProfile from "../pages/vendor/VendorProfile.jsx";
import VendorProducts from "../pages/vendor/VendorProducts.jsx";
import VendorOrders from "../pages/vendor/VendorOrders.jsx";
import VendorAnalytics from "../pages/vendor/VendorAnalytics.jsx";

import AdminDashboard from "../pages/admin/AdminDashboard.jsx";
import AdminUsers from "../pages/admin/AdminUsers.jsx";
import AdminVendors from "../pages/admin/AdminVendors.jsx";
import AdminCategories from "../pages/admin/AdminCategories.jsx";
import AdminProducts from "../pages/admin/AdminProducts.jsx";
import AdminOrders from "../pages/admin/AdminOrders.jsx";
import AdminAnalytics from "../pages/admin/AdminAnalytics.jsx";
import AdminActivityLogs from "../pages/admin/AdminActivityLogs.jsx";

const CUSTOMER_LINKS = [
  { to: "/customer/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/customer/profile", label: "Profile", icon: User },
  { to: "/customer/cart", label: "Cart", icon: ShoppingCart },
  { to: "/customer/orders", label: "My Orders", icon: Package },
  { to: "/customer/wishlist", label: "Wishlist", icon: Heart },
];

const VENDOR_LINKS = [
  { to: "/vendor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/vendor/profile", label: "Business Profile", icon: Store },
  { to: "/vendor/products", label: "Products", icon: Package },
  { to: "/vendor/orders", label: "Vendor Orders", icon: ClipboardList },
  { to: "/vendor/analytics", label: "Analytics", icon: BarChart3 },
];

const ADMIN_LINKS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/vendors", label: "Vendors", icon: Store },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/activity-logs", label: "Activity Logs", icon: Activity },
];

function PortalLayoutWrapper({ roleLabel, links, basePath }) {
  const { pathname } = useLocation();
  const activeLink = links.find((l) => l.to === pathname);
  const breadcrumbs = [
    { label: "Home", to: "/" },
    { label: roleLabel, to: `${basePath}/dashboard` },
    ...(activeLink ? [{ label: activeLink.label }] : []),
  ];

  return <DashboardLayout roleLabel={roleLabel} links={links} breadcrumbs={breadcrumbs} />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetails />} />
        <Route path="/vendors" element={<Vendors />} />
        <Route path="/vendors/:id" element={<VendorStore />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/access-denied" element={<AccessDenied />} />
      </Route>

      {/* Customer Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleBasedRoute allowedRoles={["customer"]} />}>
          <Route
            path="/customer"
            element={
              <PortalLayoutWrapper
                roleLabel="Customer Portal"
                links={CUSTOMER_LINKS}
                basePath="/customer"
              />
            }
          >
            <Route index element={<Navigate to="/customer/dashboard" replace />} />
            <Route path="dashboard" element={<CustomerDashboard />} />
            <Route path="profile" element={<CustomerProfile />} />
            <Route path="cart" element={<CustomerCart />} />
            <Route path="checkout" element={<CustomerCheckout />} />
            <Route path="orders" element={<CustomerOrders />} />
            <Route path="orders/:id" element={<CustomerOrderDetail />} />
            <Route path="orders/:id/confirmation" element={<CustomerOrderConfirmation />} />
            <Route path="wishlist" element={<CustomerWishlist />} />
          </Route>
        </Route>

        {/* Vendor Protected Routes */}
        <Route element={<RoleBasedRoute allowedRoles={["vendor"]} />}>
          <Route
            path="/vendor"
            element={
              <PortalLayoutWrapper
                roleLabel="Vendor Portal"
                links={VENDOR_LINKS}
                basePath="/vendor"
              />
            }
          >
            <Route index element={<Navigate to="/vendor/dashboard" replace />} />
            <Route path="dashboard" element={<VendorDashboard />} />
            <Route path="profile" element={<VendorProfile />} />
            <Route path="products" element={<VendorProducts />} />
            <Route path="orders" element={<VendorOrders />} />
            <Route path="analytics" element={<VendorAnalytics />} />
          </Route>
        </Route>

        {/* Admin Protected Routes */}
        <Route element={<RoleBasedRoute allowedRoles={["admin"]} />}>
          <Route
            path="/admin"
            element={
              <PortalLayoutWrapper
                roleLabel="Admin Portal"
                links={ADMIN_LINKS}
                basePath="/admin"
              />
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="vendors" element={<AdminVendors />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="activity-logs" element={<AdminActivityLogs />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
