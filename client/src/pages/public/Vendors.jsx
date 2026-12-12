import { useCallback, useEffect, useState } from "react";
import PageHeader from "../../components/common/PageHeader.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import VendorCard from "../../components/products/VendorCard.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { Store } from "lucide-react";
import { useDebounce } from "../../hooks/useDebounce.js";
import { vendorService } from "../../services/vendor.service.js";
import { normalizeVendor } from "../../utils/normalizers.js";

export default function Vendors() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  const loadVendors = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await vendorService.getVendors(
          { search: debouncedSearch || undefined, page, limit: 12 },
          signal
        );
        const list = (res?.data?.vendors || []).map(normalizeVendor).filter(Boolean);
        setVendors(list);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 12, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load verified marketplace vendors.");
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadVendors(controller.signal);
    return () => controller.abort();
  }, [loadVendors]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Verified Storefronts"
        description="Explore approved independent businesses operating across VendorSphere."
        actions={
          <div className="w-full sm:w-72">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search business name or category..."
              label="Search verified vendors"
            />
          </div>
        }
      />

      {loading ? (
        <SkeletonLoader variant="card" count={6} />
      ) : error ? (
        <ErrorState
          title="Could not load vendors"
          message={error}
          onRetry={() => loadVendors()}
        />
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No matching approved vendors"
          description="Try a different search keyword to discover active marketplace stores."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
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
