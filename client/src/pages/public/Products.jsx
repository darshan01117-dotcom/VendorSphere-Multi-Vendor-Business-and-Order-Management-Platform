import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "../../components/common/PageHeader.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import ProductGrid from "../../components/products/ProductGrid.jsx";
import ProductFilterForm from "../../components/forms/ProductFilterForm.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { categoryService } from "../../services/category.service.js";
import { productService } from "../../services/product.service.js";
import { vendorService } from "../../services/vendor.service.js";
import {
  normalizeCategory,
  normalizeProduct,
  normalizeVendor,
} from "../../utils/normalizers.js";

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [vendorId, setVendorId] = useState("");
  const [minPriceRupees, setMinPriceRupees] = useState("");
  const [maxPriceRupees, setMaxPriceRupees] = useState("");
  const [minRating, setMinRating] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 9, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  // Sync URL query params if navigating here from Home category cards
  useEffect(() => {
    const paramCat = searchParams.get("category");
    if (paramCat && paramCat !== category) {
      setCategory(paramCat);
      setPage(1);
    }
  }, [searchParams]);

  // Load filter dropdown options from MongoDB
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      categoryService.getCategories({ isActive: "true", limit: 50 }, controller.signal),
      vendorService.getVendors({ limit: 50 }, controller.signal),
    ])
      .then(([catRes, vendRes]) => {
        setCategories((catRes?.data?.categories || []).map(normalizeCategory).filter(Boolean));
        setVendors((vendRes?.data?.vendors || []).map(normalizeVendor).filter(Boolean));
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadProducts = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const minPaise =
          minPriceRupees !== "" && Number(minPriceRupees) >= 0
            ? Math.round(Number(minPriceRupees) * 100)
            : undefined;
        const maxPaise =
          maxPriceRupees !== "" && Number(maxPriceRupees) >= 0
            ? Math.round(Number(maxPriceRupees) * 100)
            : undefined;

        const res = await productService.getProducts(
          {
            search: debouncedSearch || undefined,
            category: category !== "all" ? category : undefined,
            vendorId: vendorId || undefined,
            minPrice: minPaise,
            maxPrice: maxPaise,
            minRating: minRating !== "" ? Number(minRating) : undefined,
            inStock: inStockOnly ? "true" : undefined,
            sort: sortBy,
            page,
            limit: 9,
          },
          signal
        );

        const list = (res?.data?.products || []).map(normalizeProduct).filter(Boolean);
        setProducts(list);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 9, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load marketplace products.");
        }
      } finally {
        setLoading(false);
      }
    },
    [
      debouncedSearch,
      category,
      vendorId,
      minPriceRupees,
      maxPriceRupees,
      minRating,
      inStockOnly,
      sortBy,
      page,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  function handleClearFilters() {
    setSearch("");
    setCategory("all");
    setVendorId("");
    setMinPriceRupees("");
    setMaxPriceRupees("");
    setMinRating("");
    setInStockOnly(false);
    setSortBy("newest");
    setPage(1);
    setSearchParams({});
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Marketplace Catalog"
        description="Showing admin-approved products from verified VendorSphere storefronts stored in MongoDB."
        actions={
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-navy-900">
            {pagination.total} approved item{pagination.total === 1 ? "" : "s"}
          </span>
        }
      />

      <ProductFilterForm
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        category={category}
        onCategoryChange={(val) => {
          setCategory(val);
          setPage(1);
          if (val === "all") {
            searchParams.delete("category");
            setSearchParams(searchParams);
          } else {
            setSearchParams({ category: val });
          }
        }}
        categories={categories}
        vendorId={vendorId}
        onVendorChange={(val) => {
          setVendorId(val);
          setPage(1);
        }}
        vendors={vendors}
        minPriceRupees={minPriceRupees}
        onMinPriceChange={(val) => {
          setMinPriceRupees(val);
          setPage(1);
        }}
        maxPriceRupees={maxPriceRupees}
        onMaxPriceChange={(val) => {
          setMaxPriceRupees(val);
          setPage(1);
        }}
        minRating={minRating}
        onMinRatingChange={(val) => {
          setMinRating(val);
          setPage(1);
        }}
        inStockOnly={inStockOnly}
        onInStockChange={(val) => {
          setInStockOnly(val);
          setPage(1);
        }}
        sortBy={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onClear={handleClearFilters}
      />

      {loading ? (
        <SkeletonLoader variant="card" count={6} />
      ) : error ? (
        <ErrorState
          title="Could not load marketplace catalog"
          message={error}
          onRetry={() => loadProducts()}
        />
      ) : (
        <ProductGrid products={products} layout={viewMode} onResetFilters={handleClearFilters} />
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
