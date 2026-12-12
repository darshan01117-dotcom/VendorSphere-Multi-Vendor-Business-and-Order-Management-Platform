import { useNavigate } from "react-router-dom";
import { AlertTriangle, Bell, Package, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

function resolveTargetRoute(note, role) {
  const entityType = note?.relatedEntityType;
  const entityId = note?.relatedEntityId || note?.relatedOrderId;

  if (entityType === "Order" || note?.relatedOrderId) {
    if (role === "customer" && entityId) return `/customer/orders/${entityId}`;
    if (role === "vendor") return "/vendor/orders";
    if (role === "admin") return "/admin/orders";
  }
  if (entityType === "VendorOrder") {
    return role === "vendor" ? "/vendor/orders" : role === "admin" ? "/admin/orders" : null;
  }
  if (entityType === "Product") {
    if (role === "vendor") return "/vendor/products";
    if (role === "admin") return "/admin/products";
    if (role === "customer" && entityId) return `/products/${entityId}`;
  }
  if (entityType === "VendorProfile") {
    if (role === "vendor") return "/vendor/profile";
    if (role === "admin") return "/admin/vendors";
  }
  return null;
}

export default function NotificationItem({ notification, onMarkRead, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const targetRoute = resolveTargetRoute(notification, user?.role);

  const Icon =
    notification.type === "inventory"
      ? AlertTriangle
      : notification.type === "vendor"
      ? ShieldCheck
      : notification.type === "order"
      ? Package
      : Bell;

  async function handleClick() {
    if (!notification.isRead && onMarkRead) {
      await onMarkRead(notification._id);
    }
    if (targetRoute) {
      onClose?.();
      navigate(targetRoute);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
        notification.isRead
          ? "border-slate-100 bg-white text-slate-600 hover:bg-slate-50"
          : "border-brand-100 bg-brand-50/70 text-navy-950 hover:bg-brand-50"
      }`}
    >
      <div className="flex items-start gap-2">
        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold">{notification.title}</span>
            {!notification.isRead && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />
            )}
          </div>
          <p className="mt-0.5 text-xs leading-snug text-slate-600">{notification.message}</p>
          <p className="mt-1 text-[10px] text-slate-400">
            {notification.createdAt
              ? new Date(notification.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : "Just now"}
          </p>
        </div>
      </div>
    </button>
  );
}
