import { useEffect, useRef } from "react";
import { CheckCheck } from "lucide-react";
import { useNotifications } from "../../hooks/useNotifications.js";
import NotificationItem from "./NotificationItem.jsx";

export default function NotificationPanel({ onClose }) {
  const {
    notifications,
    unreadCount,
    pagination,
    unreadOnly,
    setUnreadOnly,
    loading,
    error,
    socketConnected,
    loadMore,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const panelRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Notifications panel"
      className="fixed inset-x-3 top-16 z-50 rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-navy-950">Notifications</span>
          <span
            className={`h-2 w-2 rounded-full ${
              socketConnected ? "bg-emerald-500" : "bg-slate-300"
            }`}
            title={socketConnected ? "Live updates connected" : "Connecting..."}
          />
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all read
          </button>
        )}
      </div>

      <div className="mt-2 flex gap-2 border-b border-slate-100 pb-2 text-xs">
        <button
          type="button"
          onClick={() => setUnreadOnly(false)}
          className={`rounded-md px-2.5 py-1 font-medium ${
            !unreadOnly ? "bg-navy-950 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setUnreadOnly(true)}
          className={`rounded-md px-2.5 py-1 font-medium ${
            unreadOnly ? "bg-navy-950 text-white" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      <div className="mt-2 max-h-80 space-y-2 overflow-y-auto pr-0.5">
        {error ? (
          <p className="py-4 text-center text-xs text-rose-600">{error}</p>
        ) : loading && notifications.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading alerts...</p>
        ) : notifications.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            {unreadOnly ? "No unread notifications." : "No notifications yet."}
          </p>
        ) : (
          notifications.map((note) => (
            <NotificationItem
              key={note._id}
              notification={note}
              onMarkRead={markAsRead}
              onClose={onClose}
            />
          ))
        )}
      </div>

      {pagination.page < pagination.totalPages && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="mt-2 w-full rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Load older notifications"}
        </button>
      )}
    </div>
  );
}
