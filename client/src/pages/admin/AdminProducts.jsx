import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Eye,
  Package,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import StatCard from "../../components/common/StatCard.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../context/ToastContext.jsx";
import { adminService } from "../../services/admin.service.js";
import { categoryService } from "../../services/category.service.js";
import { productService } from "../../services/product.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { normalizeCategory, normalizeProduct } from "../../utils/normalizers.js";
import { getProductImageGallery } from "../../utils/productImages.js";

const APPROVAL_OPTIONS = [
  { value: "all", label: "All Approval States" },
  { value: "Pending", label: "Pending Review" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
  { value: "Suspended", label: "Suspended" },
];

const STOCK_OPTIONS = [
  { value: "all", label: "All Stock States" },
  { value: "in_stock", label: "In Stock" },
  { value: "low_stock", label: "Low Stock" },
  { value: "out_of_stock", label: "Out of Stock" },
];

export default function AdminProducts() {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    lowStock: 0,
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  // Moderation & Inspect modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reasonInput, setReasonInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      categoryService.getCategories({ limit: 50 }, controller.signal),
      adminService.getVendors({ limit: 50 }, controller.signal),
    ])
      .then(([catRes, vendRes]) => {
        setCategories((catRes?.data?.categories || []).map(normalizeCategory).filter(Boolean));
        setVendors(vendRes?.data?.vendors || []);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadProducts = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await adminService.getProducts(
          {
            search: debouncedSearch || undefined,
            category: categoryFilter !== "all" ? categoryFilter : undefined,
            vendorId: vendorFilter !== "all" ? vendorFilter : undefined,
            approvalStatus: approvalFilter,
            stockState: stockFilter,
            page,
            limit: 12,
          },
          signal
        );
        const list = (res?.data?.products || []).map(normalizeProduct).filter(Boolean);
        setProducts(list);
        if (res?.data?.counts) setCounts(res.data.counts);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 12, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load admin product moderation queue.");
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, categoryFilter, vendorFilter, approvalFilter, stockFilter, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProducts(controller.signal);
    return () => controller.abort();
  }, [loadProducts]);

  function openModerationModal(product) {
    setSelectedProduct(product);
    setReasonInput(product.rejectionReason || "");
  }

  async function handleModerationAction(payload) {
    if (!selectedProduct) return;
    if (
      (payload.approvalStatus === "Rejected" || payload.approvalStatus === "Suspended") &&
      reasonInput.trim().length < 5
    ) {
      toast.error(
        `Provide a clear reason (at least 5 characters) before marking product ${payload.approvalStatus}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await productService.moderateProduct(selectedProduct.id, {
        ...payload,
        ...(payload.approvalStatus === "Rejected" || payload.approvalStatus === "Suspended"
          ? { rejectionReason: reasonInput.trim() }
          : {}),
      });
      const updated = normalizeProduct(res?.data?.product);
      setSelectedProduct(updated);
      toast.success("Product moderation settings updated.");
      await loadProducts();
    } catch (err) {
      toast.error(err?.message || "Failed to update product moderation.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteProduct() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productService.deleteProduct(deleteTarget.id);
      toast.success(`Removed "${deleteTarget.productName}" from marketplace.`);
      if (selectedProduct?.id === deleteTarget.id) setSelectedProduct(null);
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      toast.error(err?.message || "Unable to delete product.");
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: "productName",
      label: "Product",
      render: (row) => (
        <div className="flex items-center gap-3">
          <ProductImage
            src={row.primaryImage || row.images?.[0]}
            alt={row.productName}
            aspectClass="h-12 w-12 shrink-0"
            paddingClass="p-1"
            containerClassName="rounded-lg border border-slate-200"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-semibold text-navy-950">{row.productName}</p>
              {row.isFeatured && (
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Featured" />
              )}
            </div>
            <p className="text-xs text-slate-500">
              SKU: <span className="font-mono">{row.sku}</span> · {row.category}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "vendorName",
      label: "Vendor",
      render: (row) => (
        <div>
          <p className="font-medium text-navy-950">{row.vendorName}</p>
          <p className="text-[11px] text-slate-500">Store: {row.vendorApprovalStatus}</p>
        </div>
      ),
    },
    {
      key: "pricePaise",
      label: "Price & Stock",
      render: (row) => (
        <div className="space-y-1">
          <p className="font-semibold text-navy-950">{formatINRFromPaise(row.pricePaise)}</p>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-600">{row.stock} qty</span>
            <StatusBadge status={row.stockState} />
          </div>
        </div>
      ),
    },
    {
      key: "approvalStatus",
      label: "Status",
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={row.approvalStatus} />
          <StatusBadge status={row.productStatus} />
        </div>
      ),
    },
    {
      key: "actions",
      label: "Review",
      render: (row) => (
        <div className="flex gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openModerationModal(row)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Moderate
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(row)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  const selectedGallery = selectedProduct ? getProductImageGallery(selectedProduct) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Product Moderation & Catalog"
        description="Inspect vendor listings, verify imagery and SKUs, and approve, reject, feature, or suspend products."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Products"
          value={counts.total}
          hint={`${counts.approved} approved live`}
          icon={Package}
          tone="navy"
        />
        <StatCard
          label="Pending Review"
          value={counts.pending}
          hint="Awaiting admin approval"
          icon={ShieldAlert}
          tone="blue"
        />
        <StatCard
          label="Approved Live"
          value={counts.approved}
          hint="Visible on storefront"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Rejected / Low Stock"
          value={`${counts.rejected} / ${counts.lowStock}`}
          hint={`${counts.suspended} suspended items`}
          icon={Ban}
          tone="navy"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search product, SKU, or vendor..."
          label="Search admin products"
        />
        <Select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All Categories" },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <Select
          aria-label="Filter by vendor"
          value={vendorFilter}
          onChange={(e) => {
            setVendorFilter(e.target.value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All Vendors" },
            ...vendors.map((v) => ({ value: v._id, label: v.businessName })),
          ]}
        />
        <Select
          aria-label="Filter by approval status"
          value={approvalFilter}
          onChange={(e) => {
            setApprovalFilter(e.target.value);
            setPage(1);
          }}
          options={APPROVAL_OPTIONS}
        />
        <Select
          aria-label="Filter by stock status"
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value);
            setPage(1);
          }}
          options={STOCK_OPTIONS}
        />
      </div>

      {loading ? (
        <SkeletonLoader variant="table" count={5} />
      ) : error ? (
        <ErrorState
          title="Could not load product queue"
          message={error}
          onRetry={() => loadProducts()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={products}
          rowKey="id"
          emptyTitle="No products match filters"
          emptyDescription="Adjust filters or await vendor submissions."
        />
      )}

      {!loading && !error && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={Boolean(selectedProduct)}
        onClose={() => !submitting && setSelectedProduct(null)}
        title={selectedProduct ? `Moderate Product — ${selectedProduct.productName}` : "Moderate"}
        maxWidthClass="max-w-3xl"
      >
        {selectedProduct && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="grid grid-cols-2 gap-2">
                {selectedGallery.map((url, idx) => (
                  <ProductImage
                    key={`${url}-${idx}`}
                    src={url}
                    alt={`${selectedProduct.productName} view ${idx + 1}`}
                    aspectClass="aspect-square w-full"
                    paddingClass="p-1.5"
                    containerClassName="rounded-lg border border-slate-200"
                  />
                ))}
              </div>

              <div className="space-y-2 text-xs sm:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedProduct.approvalStatus} />
                  <StatusBadge status={selectedProduct.productStatus} />
                  <StatusBadge status={selectedProduct.stockState} />
                </div>
                <p className="text-sm font-bold text-navy-950">{selectedProduct.productName}</p>
                <p className="text-slate-600">
                  Vendor: <strong>{selectedProduct.vendorName}</strong> (
                  {selectedProduct.vendorApprovalStatus}) · SKU:{" "}
                  <span className="font-mono">{selectedProduct.sku}</span>
                </p>
                <p className="text-base font-bold text-navy-950">
                  {formatINRFromPaise(selectedProduct.pricePaise)}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({selectedProduct.stock} units available)
                  </span>
                </p>
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-700">
                  {selectedProduct.description}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4">
              <label
                htmlFor="admin-moderation-reason"
                className="block text-xs font-semibold text-navy-950"
              >
                Moderation Reason / Vendor Feedback (Required for Reject or Suspend)
              </label>
              <textarea
                id="admin-moderation-reason"
                rows={2}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Explain required corrections or policy violation details..."
                className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={
                      submitting || selectedProduct.vendorApprovalStatus !== "Approved"
                    }
                    onClick={() => handleModerationAction({ approvalStatus: "Approved" })}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Approve Product
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={submitting}
                    onClick={() => handleModerationAction({ approvalStatus: "Rejected" })}
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => handleModerationAction({ approvalStatus: "Suspended" })}
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    Suspend
                  </Button>
                </div>

                <Button
                  size="sm"
                  variant="secondary"
                  disabled={submitting}
                  onClick={() =>
                    handleModerationAction({ isFeatured: !selectedProduct.isFeatured })
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {selectedProduct.isFeatured ? "Unfeature" : "Mark Featured"}
                </Button>
              </div>

              {selectedProduct.vendorApprovalStatus !== "Approved" && (
                <p className="text-xs font-medium text-amber-700">
                  Note: Product approval is disabled because its owning vendor is currently{" "}
                  {selectedProduct.vendorApprovalStatus}.
                </p>
              )}
            </div>

            {selectedProduct.moderationHistory?.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 pt-3">
                <p className="text-xs font-bold uppercase tracking-wide text-navy-900">
                  Moderation Audit History
                </p>
                <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
                  {[...selectedProduct.moderationHistory].reverse().map((item, idx) => (
                    <li
                      key={item._id || idx}
                      className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 text-slate-600"
                    >
                      <span>
                        <strong>{item.toStatus}</strong> — {item.remark || "Status updated"}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(item.changedAt).toLocaleDateString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteProduct}
        confirmLabel={deleting ? "Deleting..." : "Delete Product"}
        variant="danger"
        title="Delete Product?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.productName}" (${deleteTarget.sku}) from the marketplace?`
            : ""
        }
      />
    </div>
  );
}
