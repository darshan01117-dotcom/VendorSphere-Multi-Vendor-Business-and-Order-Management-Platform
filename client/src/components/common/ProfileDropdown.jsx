import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";
import { getDefaultDashboardPath, useAuth } from "../../context/AuthContext.jsx";

export default function ProfileDropdown({ currentRoleLabel = "Account" }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = getDefaultDashboardPath(user?.role);

  async function handleSignOut() {
    setOpen(false);
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
      >
        <User className="h-4 w-4 text-brand-600" aria-hidden="true" />
        <span className="hidden sm:inline">{user?.name || currentRoleLabel}</span>
        <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          {user && (
            <div className="border-b border-slate-100 px-3 py-2">
              <p className="truncate text-xs font-semibold text-navy-950">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
              <p className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                {user.role}
              </p>
            </div>
          )}

          <div className="mt-1 space-y-0.5">
            <Link
              to={dashboardPath}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              <LayoutDashboard className="h-4 w-4 text-brand-600" aria-hidden="true" />
              My Dashboard
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
