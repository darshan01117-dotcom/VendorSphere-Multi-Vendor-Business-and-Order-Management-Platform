import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, Store } from "lucide-react";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import ProductGrid from "../../components/products/ProductGrid.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { vendorService } from "../../services/vendor.service.js";
import { normalizeProduct, normalizeVendor } from "../../utils/normalizers.js";
import { getInitials } from "../../utils/formatters.js";

const STORE_SORT_OPTIONS = [
  { value: "newest", label: "Newest Added" },
  { value: "popularity", label: "Most Popular" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating_desc", label: "Highest Rated" },
];

export default function VendorStore() {
  const { id } = useParams();
  const [vendor, setVendor] = useState(null);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  const loadStorefront = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await vendorService.getVendorProducts(
          id,
          {
            search: debouncedSearch || undefined,
            sort,
            page,
            limit: 12,
          },
          signal
        );
        setVendor(normalizeVendor(res?.data?.vendor));
        setProducts((res?.data?.products || []).map(normalizeProduct).filter(Boolean));
        setPagination(
          res?.data?.pagination || {
            total: 0,
            page: 1,
            limit: 12,
            totalPages: 1,
          }
        );
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Vendor storefront not found or unavailable.");
        }
      } finally {
        setLoading(false);
      }
    },
    [id, debouncedSearch, sort, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadStorefront(controller.signal);
    return () => controller.abort();
  }, [loadStorefront]);

  if (loading && !vendor) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <SkeletonLoader variant="card" count={4} />
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          title="Storefront unavailable"
          message={error || "This vendor storefront could not be found."}
          onRetry={() => loadStorefront()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/vendors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All Verified Vendors
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-950 text-lg font-bold text-white">
              {getInitials(vendor.businessName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-navy-950">{vendor.businessName}</h1>
                <StatusBadge status={vendor.approvalStatus} />
              </div>
              <p className="mt-1 text-sm text-slate-600">{vendor.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Store className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  Category: {vendor.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                  {vendor.location}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Approved Products
            </p>
            <p className="mt-0.5 text-2xl font-bold text-navy-950">{pagination.total}</p>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-xl font-bold text-navy-950">Store Catalog</h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="w-full sm:w-64">
              <SearchBar
                value={search}
                onChange={(val) => {
                  setSearch(val);
                  setPage(1);
                }}
                placeholder="Search in this store..."
                label="Search store products"
              />
            </div>
            <Select
              aria-label="Sort store products"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              options={STORE_SORT_OPTIONS}
            />
          </div>
        </div>

        {loading ? (
          <SkeletonLoader variant="card" count={4} />
        ) : (
          <ProductGrid
            products={products}
            onResetFilters={() => {
              setSearch("");
              setSort("newest");
              setPage(1);
            }}
          />
        )}

        {!loading && pagination.totalPages > 1 && (
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        )}
      </section>
    </div>
  );
}
