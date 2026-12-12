import { useState } from "react";
import { Bell } from "lucide-react";
import { useNotifications } from "../../hooks/useNotifications.js";
import NotificationBadge from "../notifications/NotificationBadge.jsx";
import NotificationPanel from "../notifications/NotificationPanel.jsx";

export default function NotificationBell({ variant = "light" }) {
  const { unreadCount, refreshNotifications } = useNotifications();
  const [open, setOpen] = useState(false);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      refreshNotifications();
    }
  }

  const buttonClasses =
    variant === "dark"
      ? "relative flex h-10 w-10 items-center justify-center rounded-lg border border-navy-700 bg-navy-900 text-slate-200 hover:bg-navy-800 hover:text-white"
      : "relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Toggle real-time notifications"
        aria-expanded={open}
        className={buttonClasses}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        <NotificationBadge count={unreadCount} />
      </button>

      {open && <NotificationPanel onClose={() => setOpen(false)} />}
    </div>
  );
}
