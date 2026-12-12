import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2 text-white">
            <ShoppingBag className="h-5 w-5 text-brand-500" aria-hidden="true" />
            <span className="text-base font-bold">VendorSphere</span>
          </Link>
          <p className="mt-3 text-sm text-slate-400">
            Multi-Vendor Business and Order Management Platform built with the MERN stack.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Marketplace</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/products" className="hover:text-white">
                Browse Products
              </Link>
            </li>
            <li>
              <Link to="/vendors" className="hover:text-white">
                Explore Vendors
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white">
                About Platform
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white">Portals</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/customer/dashboard" className="hover:text-white">
                Customer Dashboard
              </Link>
            </li>
            <li>
              <Link to="/vendor/dashboard" className="hover:text-white">
                Vendor Dashboard
              </Link>
            </li>
            <li>
              <Link to="/admin/dashboard" className="hover:text-white">
                Admin Dashboard
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white">
                Sign In / Register
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
            Learning References
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href="/foundations/index.html" className="hover:text-white">
                Phase 1 HTML/CSS/JS Foundation
              </a>
            </li>
            <li>
              <a href="/labs.html" className="hover:text-white">
                Day 4 &amp; Day 5 React Labs
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-navy-800 px-4 py-4 text-center text-xs text-slate-400">
        VendorSphere &bull; Phase 2 React Foundation &bull; MERN Stack Academic Project
      </div>
    </footer>
  );
}
