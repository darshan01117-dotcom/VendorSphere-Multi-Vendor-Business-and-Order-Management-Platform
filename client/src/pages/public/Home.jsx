import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
} from "lucide-react";
import Button from "../../components/common/Button.jsx";
import ProductCard from "../../components/products/ProductCard.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { categoryService } from "../../services/category.service.js";
import { productService } from "../../services/product.service.js";
import { normalizeCategory, normalizeProduct } from "../../utils/normalizers.js";

const PLATFORM_BENEFITS = [
  {
    icon: ShoppingBag,
    title: "Multi-Vendor Cart, Single Checkout",
    text: "Buy electronics, ergonomics, and studio hardware from independent stores cleanly split into vendor suborders.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Sellers & Moderated Catalog",
    text: "Every vendor passes 6-state document verification and administrators moderate product listings before publishing.",
  },
  {
    icon: TrendingUp,
    title: "Real-Time Inventory & Transparency",
    text: "Accurate stock thresholds, verified SKU tracking, and auditable platform activity history.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Discover Approved Vendors",
    description: "Explore curated categories and verified stores across VendorSphere.",
  },
  {
    step: "02",
    title: "Combine Items Across Stores",
    description: "Review specifications, stock availability, and vendor details in one cart.",
  },
  {
    step: "03",
    title: "Unified Order Tracking",
    description: "One parent order orchestrates per-vendor fulfillment and transparent status updates.",
  },
];

export default function Home() {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHomeData = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const [prodRes, catRes] = await Promise.all([
        productService.getProducts({ limit: 4, sort: "popularity" }, signal),
        categoryService.getCategories({ isActive: "true", limit: 12 }, signal),
      ]);
      const rawProducts = prodRes?.data?.products || [];
      const rawCats = catRes?.data?.categories || [];
      setFeaturedProducts(rawProducts.map(normalizeProduct).filter(Boolean));
      setCategories(rawCats.map(normalizeCategory).filter(Boolean));
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Unable to load live marketplace highlights.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadHomeData(controller.signal);
    return () => controller.abort();
  }, [loadHomeData]);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Banner */}
      <section className="bg-navy-950 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Multi-Vendor Commerce Platform
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Discover trusted independent businesses in one unified marketplace.
            </h1>
            <p className="max-w-2xl text-base text-slate-300">
              VendorSphere connects verified independent sellers and modern customers on a shared,
              moderated platform with real inventory controls, clear pricing in INR, and transparent
              multi-vendor fulfillment.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/products">
                <Button size="lg" variant="primary">
                  Shop Now
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/register">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                >
                  <Store className="h-4 w-4" aria-hidden="true" />
                  Become a Vendor
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
            {PLATFORM_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm last:sm:col-span-2"
                >
                  <Icon className="h-6 w-6 text-brand-400" aria-hidden="true" />
                  <h2 className="mt-3 text-sm font-semibold text-white">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-navy-950">Browse Marketplace Categories</h2>
            <p className="mt-1 text-sm text-slate-600">
              Active catalog categories synchronized with MongoDB product inventory.
            </p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-brand-600 hover:underline">
            Explore full catalog →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
                />
              ))
            : categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-card transition-colors hover:border-brand-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Layers className="h-5 w-5 text-brand-600" aria-hidden="true" />
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {cat.approvedProductCount}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-navy-950 group-hover:text-brand-600">
                    {cat.name}
                  </p>
                </Link>
              ))}
        </div>
      </section>

      {/* Featured Approved Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-navy-950">Featured Marketplace Products</h2>
            <p className="mt-1 text-sm text-slate-600">
              Admin-approved inventory listed directly by verified VendorSphere merchants.
            </p>
          </div>
          <Link to="/products" className="text-sm font-semibold text-brand-600 hover:underline">
            View all products →
          </Link>
        </div>

        <div className="mt-6">
          {loading ? (
            <SkeletonLoader variant="card" count={4} />
          ) : error ? (
            <ErrorState
              title="Marketplace highlights unavailable"
              message={error}
              onRetry={() => loadHomeData()}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-10">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-navy-950">How VendorSphere Works</h2>
            <p className="mt-1 text-sm text-slate-600">
              Built for transparent multi-vendor commerce from discovery to fulfillment.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                  Step {item.step}
                </span>
                <h3 className="mt-2 text-base font-semibold text-navy-950">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Benefits */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <h2 className="text-xl font-bold text-navy-950">For Customers</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>• Browse only admin-approved listings from verified independent businesses.</li>
              <li>• Filter across categories, verified vendors, price ranges, and stock status.</li>
              <li>• Enjoy reliable multi-vendor order tracking and authentic pricing in INR.</li>
            </ul>
            <Link to="/products" className="mt-6 inline-block">
              <Button variant="primary" size="sm">
                Explore Catalog
              </Button>
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <h2 className="text-xl font-bold text-navy-950">For Verified Vendors</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>• Submit business documents securely for fast 6-state verification onboarding.</li>
              <li>• Publish rich multi-image listings, specifications, and live inventory controls.</li>
              <li>• Receive real notifications when admin reviews or moderates your products.</li>
            </ul>
            <Link to="/register" className="mt-6 inline-block">
              <Button variant="outline" size="sm">
                Apply as Vendor
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
