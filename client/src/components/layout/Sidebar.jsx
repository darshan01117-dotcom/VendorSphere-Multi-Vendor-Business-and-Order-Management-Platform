import { Link, NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight, ShoppingBag, X } from "lucide-react";

export default function Sidebar({
  title = "Portal",
  links = [],
  collapsed = false,
  onToggleCollapse = () => {},
  mobileOpen = false,
  onCloseMobile = () => {},
}) {
  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex items-center justify-between border-b border-navy-800 px-4 py-3.5">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          </span>
          {(!collapsed || isMobile) && (
            <div className="leading-tight">
              <span className="block text-sm font-bold">VendorSphere</span>
              <span className="block text-[11px] text-slate-400">{title}</span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:inline-flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4" aria-label={`${title} navigation`}>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && onCloseMobile()}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-600 text-white"
                    : "text-slate-300 hover:bg-navy-800 hover:text-white"
                }`
              }
            >
              {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-navy-800 p-3">
        <Link
          to="/"
          className="flex items-center justify-center rounded-lg border border-navy-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-navy-800 hover:text-white"
        >
          {collapsed && !isMobile ? "Home" : "Back to Storefront"}
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-navy-800 transition-all duration-150 lg:block ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile dashboard navigation"
        >
          <div className="w-64 shrink-0 shadow-xl">{navContent(true)}</div>
          <div
            className="flex-1 bg-navy-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        </div>
      )}
    </>
  );
}
