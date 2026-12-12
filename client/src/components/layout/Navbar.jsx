import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, ShoppingBag, ShoppingCart, X } from "lucide-react";
import { useCart } from "../../context/CartContext.jsx";
import { getDefaultDashboardPath, useAuth } from "../../context/AuthContext.jsx";
import NotificationBell from "../notifications/NotificationBell.jsx";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/vendors", label: "Vendors" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { itemCount } = useCart();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const portalPath = isAuthenticated && user ? getDefaultDashboardPath(user.role) : "/customer/cart";

  async function handleLogout() {
    await logout();
    setMobileOpen(false);
    navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-950 text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">VendorSphere</span>
            <span className="hidden text-[11px] text-slate-300 sm:block">
              Multi-Vendor Marketplace
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-navy-800 text-white"
                    : "text-slate-300 hover:bg-navy-900 hover:text-white"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            to="/customer/cart"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-navy-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-navy-800 hover:text-white"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>Cart</span>
            <span
              aria-label={`${itemCount} items in cart`}
              className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[11px] font-bold text-white"
            >
              {itemCount}
            </span>
          </Link>

          {isAuthenticated && user ? (
            <>
              <NotificationBell variant="dark" />
              <Link
                to={portalPath}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-navy-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-navy-800 hover:text-white"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-navy-800 px-3 py-1.5 text-sm font-semibold text-white hover:bg-navy-700"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out ({user.name.split(" ")[0]})</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/register"
                className="inline-flex min-h-[38px] items-center rounded-lg border border-navy-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-navy-800 hover:text-white"
              >
                Register
              </Link>
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center rounded-lg bg-brand-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Sign In
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-navy-700 text-slate-200 hover:bg-navy-800 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-navy-800 bg-navy-900 px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? "bg-brand-600 text-white" : "text-slate-200 hover:bg-navy-800"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-navy-800 pt-3">
              <Link
                to="/customer/cart"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-navy-700 text-sm font-medium text-slate-200"
              >
                Cart ({itemCount})
              </Link>
              {isAuthenticated && user ? (
                <>
                  <Link
                    to={portalPath}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[40px] items-center justify-center rounded-lg border border-navy-700 text-sm font-medium text-slate-200"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="col-span-2 flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-brand-600 text-sm font-semibold text-white"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[40px] items-center justify-center rounded-lg bg-brand-600 text-sm font-semibold text-white"
                >
                  Sign In
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
