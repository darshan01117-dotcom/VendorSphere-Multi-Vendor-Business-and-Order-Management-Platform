import { Menu } from "lucide-react";
import NotificationBell from "../common/NotificationBell.jsx";
import ProfileDropdown from "../common/ProfileDropdown.jsx";
import StatusBadge from "../common/StatusBadge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function DashboardHeader({
  roleLabel = "Portal",
  onOpenMobileSidebar = () => {},
}) {
  const { user, vendorProfile } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open sidebar menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-navy-950">{roleLabel}</span>
          {user?.role === "vendor" && vendorProfile?.approvalStatus ? (
            <StatusBadge status={vendorProfile.approvalStatus} />
          ) : (
            <span className="hidden rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 sm:inline-block">
              Authenticated
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <NotificationBell />
        <ProfileDropdown currentRoleLabel={roleLabel} />
      </div>
    </header>
  );
}
