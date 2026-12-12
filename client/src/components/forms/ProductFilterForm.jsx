import { LayoutGrid, List, RotateCcw, Search } from "lucide-react";
import Button from "../common/Button.jsx";

export default function ProductFilterForm({
  search = "",
  onSearchChange,
  category = "all",
  onCategoryChange,
  categories = [],
  vendorId = "",
  onVendorChange,
  vendors = [],
  minPriceRupees = "",
  onMinPriceChange,
  maxPriceRupees = "",
  onMaxPriceChange,
  minRating = "",
  onMinRatingChange,
  inStockOnly = false,
  onInStockChange,
  sortBy = "newest",
  onSortChange,
  viewMode = "grid",
  onViewModeChange,
  onClear,
}) {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        <div className="md:col-span-4">
          <label
            htmlFor="catalog-search"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Search Marketplace
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="catalog-search"
              type="search"
              value={search}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Search products or verified sellers..."
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="catalog-category"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Category
          </label>
          <select
            id="catalog-category"
            value={category}
            onChange={(e) => onCategoryChange?.(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.slug || cat.id} value={cat.slug || cat.id}>
                {cat.name}
                {typeof cat.approvedProductCount === "number"
                  ? ` (${cat.approvedProductCount})`
                  : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="catalog-vendor"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Verified Vendor
          </label>
          <select
            id="catalog-vendor"
            value={vendorId}
            onChange={(e) => onVendorChange?.(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <option value="">All Approved Vendors</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.businessName}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="catalog-sort"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Sort By
          </label>
          <select
            id="catalog-sort"
            value={sortBy}
            onChange={(e) => onSortChange?.(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
          >
            <option value="newest">Newest Added</option>
            <option value="popularity">Popular Sellers</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="catalog-min-price"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Min Price (₹)
            </label>
            <input
              id="catalog-min-price"
              type="number"
              min="0"
              step="100"
              value={minPriceRupees}
              onChange={(e) => onMinPriceChange?.(e.target.value)}
              placeholder="0"
              className="min-h-[36px] w-28 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label
              htmlFor="catalog-max-price"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Max Price (₹)
            </label>
            <input
              id="catalog-max-price"
              type="number"
              min="0"
              step="100"
              value={maxPriceRupees}
              onChange={(e) => onMaxPriceChange?.(e.target.value)}
              placeholder="Any"
              className="min-h-[36px] w-28 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label
              htmlFor="catalog-rating"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Min Rating
            </label>
            <select
              id="catalog-rating"
              value={minRating}
              onChange={(e) => onMinRatingChange?.(e.target.value)}
              className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="">Any Rating</option>
              <option value="4">4.0★ & up</option>
              <option value="3">3.0★ & up</option>
            </select>
          </div>

          <label className="flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => onInStockChange?.(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
            />
            In Stock Only
          </label>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange?.("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === "grid"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-slate-500 hover:text-navy-950"
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange?.("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === "list"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-slate-500 hover:text-navy-950"
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <Button size="sm" variant="outline" onClick={onClear}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Filters
          </Button>
        </div>
      </div>
    </div>
  );
}
