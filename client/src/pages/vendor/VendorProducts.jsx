import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Boxes,
  Edit3,
  History,
  Package,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import Button from "../../components/common/Button.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import FormField from "../../components/common/FormField.jsx";
import ProductImageUploader from "../../components/forms/ProductImageUploader.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../context/ToastContext.jsx";
import { categoryService } from "../../services/category.service.js";
import { productService } from "../../services/product.service.js";
import { vendorService } from "../../services/vendor.service.js";
import { productFormSchema, stockUpdateSchema } from "../../schemas/product.schema.js";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { normalizeCategory, normalizeProduct } from "../../utils/normalizers.js";
import { resolveProductImageUrl } from "../../utils/productImages.js";

const APPROVAL_FILTER_OPTIONS = [
  { value: "all", label: "All Moderation States" },
  { value: "Pending", label: "Pending Review" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
  { value: "Suspended", label: "Suspended" },
];

const STOCK_FILTER_OPTIONS = [
  { value: "all", label: "All Stock States" },
  { value: "in_stock", label: "In Stock" },
  { value: "low_stock", label: "Low Stock" },
  { value: "out_of_stock", label: "Out of Stock" },
];

export default function VendorProducts() {
  const toast = useToast();

  const [vendorProfile, setVendorProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  // Add / Edit Product modal state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [galleryItems, setGalleryItems] = useState([]);
  const [specs, setSpecs] = useState([]);
  const [specLabel, setSpecLabel] = useState("");
  const [specValue, setSpecValue] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  // Quick Stock modal state
  const [stockProduct, setStockProduct] = useState(null);
  const [savingStock, setSavingStock] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      productName: "",
      categoryId: "",
      sku: "",
      shortDescription: "",
      priceRupees: "",
      compareAtPriceRupees: "",
      stock: 0,
      lowStockThreshold: 5,
      productStatus: "Active",
      description: "",
    },
  });

  const stockForm = useForm({
    resolver: zodResolver(stockUpdateSchema),
    defaultValues: { stock: 0, lowStockThreshold: 5, reason: "" },
  });

  useEffect(() => {
    const controller = new AbortController();
    setProfileLoading(true);
    Promise.all([
      vendorService.getMyVendorProfile(controller.signal),
      categoryService.getCategories({ isActive: "true", limit: 50 }, controller.signal),
    ])
      .then(([profRes, catRes]) => {
        setVendorProfile(profRes?.data?.vendorProfile || null);
        setCategories((catRes?.data?.categories || []).map(normalizeCategory).filter(Boolean));
      })
      .catch((err) => {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load vendor workspace profile.");
        }
      })
      .finally(() => setProfileLoading(false));

    return () => controller.abort();
  }, []);

  const isApprovedVendor =
    vendorProfile?.approvalStatus === "Approved" && vendorProfile?.isActive !== false;

  const loadMyProducts = useCallback(
    async (signal) => {
      if (!isApprovedVendor) return;
      setLoading(true);
      setError("");
      try {
        const res = await productService.getMyProducts(
          {
            search: debouncedSearch || undefined,
            category: categoryFilter !== "all" ? categoryFilter : undefined,
            approvalStatus: approvalFilter,
            stockState: stockFilter,
            page,
            limit: 10,
          },
          signal
        );
        const list = (res?.data?.products || []).map(normalizeProduct).filter(Boolean);
        setProducts(list);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 10, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to fetch your vendor catalog.");
        }
      } finally {
        setLoading(false);
      }
    },
    [isApprovedVendor, debouncedSearch, categoryFilter, approvalFilter, stockFilter, page]
  );

  useEffect(() => {
    if (!isApprovedVendor) return undefined;
    const controller = new AbortController();
    loadMyProducts(controller.signal);
    return () => controller.abort();
  }, [isApprovedVendor, loadMyProducts]);

  function openCreateModal() {
    setEditingProduct(null);
    reset({
      productName: "",
      categoryId: categories[0]?.id || "",
      sku: "",
      shortDescription: "",
      priceRupees: "",
      compareAtPriceRupees: "",
      stock: 10,
      lowStockThreshold: 5,
      productStatus: "Active",
      description: "",
    });
    setGalleryItems([]);
    setSpecs([]);
    setSpecLabel("");
    setSpecValue("");
    setFormModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    reset({
      productName: product.productName,
      categoryId: product.categoryId || categories[0]?.id || "",
      sku: product.sku || "",
      shortDescription: product.shortDescription || "",
      priceRupees: Math.round(product.pricePaise / 100),
      compareAtPriceRupees: product.compareAtPricePaise
        ? Math.round(product.compareAtPricePaise / 100)
        : "",
      stock: product.stock,
      lowStockThreshold: product.lowStockThreshold ?? 5,
      productStatus: product.productStatus || "Active",
      description: product.description || "",
    });

    const mappedMedia = (product.mediaGallery?.length
      ? product.mediaGallery
      : (product.images || []).map((url, idx) => ({
          _id: `legacy-${idx}`,
          url,
          isPrimary: idx === 0,
          storageProvider: "static",
        }))
    ).map((m, idx) => ({
      id: String(m._id || `existing-${idx}`),
      serverId: m._id && !String(m._id).startsWith("legacy-") ? String(m._id) : null,
      file: null,
      url: resolveProductImageUrl(m.url),
      rawUrl: m.url,
      name: m.originalName || m.url.split("/").pop() || `Image ${idx + 1}`,
      sizeBytes: m.sizeBytes || null,
      isPrimary: Boolean(m.isPrimary),
      sourceType: m.storageProvider === "local" ? "server" : "url",
    }));

    setGalleryItems(mappedMedia);
    setSpecs(Array.isArray(product.specifications) ? product.specifications : []);
    setSpecLabel("");
    setSpecValue("");
    setFormModalOpen(true);
  }

  function handleAddSpecification() {
    const cleanL = specLabel.trim();
    const cleanV = specValue.trim();
    if (!cleanL || !cleanV) return;
    if (specs.length >= 12) {
      toast.warning("Maximum 12 specification rows allowed per product.");
      return;
    }
    setSpecs((prev) => [...prev, { label: cleanL, value: cleanV }]);
    setSpecLabel("");
    setSpecValue("");
  }

  async function onSubmitProduct(values) {
    setSavingProduct(true);
    try {
      const payload = {
        productName: values.productName.trim(),
        categoryId: values.categoryId,
        ...(values.sku?.trim() ? { sku: values.sku.trim().toUpperCase() } : {}),
        shortDescription: values.shortDescription?.trim() || undefined,
        description: values.description.trim(),
        pricePaise: Math.round(Number(values.priceRupees) * 100),
        compareAtPricePaise:
          values.compareAtPriceRupees !== "" && values.compareAtPriceRupees !== undefined
            ? Math.round(Number(values.compareAtPriceRupees) * 100)
            : null,
        stock: Number(values.stock),
        lowStockThreshold: Number(values.lowStockThreshold),
        productStatus: values.productStatus,
        specifications: specs,
      };

      let savedProductId = editingProduct?.id;

      if (!editingProduct) {
        // Initial create: attach any hosted/static URL items cleanly, then upload local files
        const externalUrls = galleryItems
          .filter((item) => !item.file && item.url)
          .sort((a, b) => (a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1))
          .map((item) => item.rawUrl || item.url);

        if (externalUrls.length > 0) {
          payload.images = externalUrls;
        }

        const createRes = await productService.createProduct(payload);
        savedProductId = createRes?.data?.product?._id;
      } else {
        if (editingProduct.approvalStatus === "Rejected") {
          payload.resubmit = true;
        }

        // Delete removed server-stored media items first
        const initialIds = (editingProduct.mediaGallery || []).map((m) => String(m._id));
        const keptServerIds = new Set(galleryItems.map((g) => g.serverId).filter(Boolean));
        const deletedIds = initialIds.filter((sid) => !keptServerIds.has(sid));
        for (const delId of deletedIds) {
          await productService.deleteProductImage(savedProductId, delId);
        }

        // Handle pure URL updates if new URL items were pasted on edit when no local server files remain
        const hasNewLocalFiles = galleryItems.some((item) => item.sourceType === "upload" && item.file);
        const hasLocalServerItems = galleryItems.some((item) => item.sourceType === "server");
        if (!hasNewLocalFiles && !hasLocalServerItems) {
          const urlItems = galleryItems.filter((item) => item.sourceType === "url");
          if (urlItems.length > 0) {
            const orderedUrls = [...urlItems]
              .sort((a, b) => (a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1))
              .map((item) => item.rawUrl || item.url);
            payload.images = orderedUrls;
          }
        }

        await productService.updateProduct(savedProductId, payload);

        // Apply updated primary toggle if it points to an existing server image ID
        const primaryServerItem = galleryItems.find((item) => item.isPrimary && item.serverId);
        if (primaryServerItem) {
          await productService.setPrimaryImage(savedProductId, primaryServerItem.serverId);
        }
      }

      // Upload newly selected JPEG/PNG/WebP files via FormData
      const filesToUpload = galleryItems
        .filter((item) => item.sourceType === "upload" && item.file)
        .sort((a, b) => (a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1))
        .map((item) => item.file);

      if (savedProductId && filesToUpload.length > 0) {
        const uploadRes = await productService.uploadProductImages(savedProductId, filesToUpload);
        const primaryUploadedMarked = galleryItems.some(
          (item) => item.sourceType === "upload" && item.file && item.isPrimary
        );
        const updatedGallery = uploadRes?.data?.product?.mediaGallery || [];
        if (primaryUploadedMarked && updatedGallery.length > 0) {
          const firstNewUploaded = updatedGallery[updatedGallery.length - filesToUpload.length];
          if (firstNewUploaded?._id) {
            await productService.setPrimaryImage(savedProductId, firstNewUploaded._id);
          }
        }
      }

      toast.success(
        editingProduct
          ? editingProduct.approvalStatus === "Rejected"
            ? "Product updated and resubmitted for Admin approval."
            : "Product changes saved cleanly."
          : "Product created and queued as Pending Admin approval.",
        "Catalog Updated"
      );

      setFormModalOpen(false);
      await loadMyProducts();
    } catch (err) {
      toast.error(err?.message || "Failed to save product.", "Product Save Error");
    } finally {
      setSavingProduct(false);
    }
  }

  function openStockModal(product) {
    setStockProduct(product);
    stockForm.reset({
      stock: product.stock,
      lowStockThreshold: product.lowStockThreshold ?? 5,
      reason: "",
    });
  }

  async function onSubmitStock(values) {
    if (!stockProduct) return;
    setSavingStock(true);
    try {
      await productService.updateProductStock(stockProduct.id, {
        stock: Number(values.stock),
        lowStockThreshold: Number(values.lowStockThreshold),
        reason: values.reason?.trim() || "Vendor inventory adjustment",
      });
      toast.success(`Updated stock for "${stockProduct.productName}" to ${values.stock}.`);
      setStockProduct(null);
      await loadMyProducts();
    } catch (err) {
      toast.error(err?.message || "Failed to update inventory.");
    } finally {
      setSavingStock(false);
    }
  }

  async function confirmDeleteProduct() {
    if (!deleteTarget) return;
    setDeletingProduct(true);
    try {
      await productService.deleteProduct(deleteTarget.id);
      toast.success(`Removed "${deleteTarget.productName}" from catalog.`);
      setDeleteTarget(null);
      await loadMyProducts();
    } catch (err) {
      toast.error(err?.message || "Unable to delete product.");
    } finally {
      setDeletingProduct(false);
    }
  }

  const columns = [
    {
      key: "productName",
      label: "Product & SKU",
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
            <p className="truncate font-semibold text-navy-950">{row.productName}</p>
            <p className="text-xs text-slate-500">
              SKU: <span className="font-mono">{row.sku}</span> · {row.category}
            </p>
            {row.rejectionReason && (
              <p className="mt-1 text-xs font-medium text-red-700">
                Reason: {row.rejectionReason}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "pricePaise",
      label: "Price",
      render: (row) => (
        <div>
          <span className="font-semibold text-navy-950">
            {formatINRFromPaise(row.pricePaise)}
          </span>
          {row.compareAtPricePaise && row.compareAtPricePaise > row.pricePaise && (
            <span className="block text-[11px] text-slate-400 line-through">
              {formatINRFromPaise(row.compareAtPricePaise)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "stock",
      label: "Inventory",
      render: (row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-navy-950">{row.stock}</span>
            <StatusBadge status={row.stockState} />
          </div>
          <p className="text-[11px] text-slate-500">Alert ≤ {row.lowStockThreshold}</p>
        </div>
      ),
    },
    {
      key: "approvalStatus",
      label: "Moderation & State",
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={row.approvalStatus} />
          <StatusBadge status={row.productStatus} />
        </div>
      ),
    },
    {
      key: "actions",
      label: "Manage",
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openEditModal(row)}>
            {row.approvalStatus === "Rejected" ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Resubmit
              </>
            ) : (
              <>
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </>
            )}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openStockModal(row)}>
            <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
            Stock
          </Button>
          <Button size="sm" variant="danger" onClick={() => setDeleteTarget(row)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  if (profileLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Vendor Products & Inventory" />
        <SkeletonLoader variant="table" count={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Products & Inventory"
        description="Manage product listings, multi-image galleries, SKU details, stock levels, and moderation status."
        actions={
          isApprovedVendor ? (
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Product
            </Button>
          ) : null
        }
      />

      {!isApprovedVendor ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-700" aria-hidden="true" />
                <h2 className="text-base font-bold text-navy-950">
                  Approved Vendor Verification Required
                </h2>
              </div>
              <p className="max-w-2xl text-sm text-slate-700">
                Your store status is currently{" "}
                <strong>{vendorProfile?.approvalStatus || "Pending"}</strong>. Product creation,
                image uploads, and live storefront publishing unlock once an administrator approves
                your business verification application.
              </p>
            </div>
            <Link to="/vendor/profile">
              <Button size="sm">Open Business Profile</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search name or SKU..."
              label="Search own products"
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
              aria-label="Filter by approval status"
              value={approvalFilter}
              onChange={(e) => {
                setApprovalFilter(e.target.value);
                setPage(1);
              }}
              options={APPROVAL_FILTER_OPTIONS}
            />
            <Select
              aria-label="Filter by stock state"
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setPage(1);
              }}
              options={STOCK_FILTER_OPTIONS}
            />
          </div>

          {loading ? (
            <SkeletonLoader variant="table" count={5} />
          ) : error ? (
            <ErrorState
              title="Unable to load your products"
              message={error}
              onRetry={() => loadMyProducts()}
            />
          ) : (
            <DataTable
              columns={columns}
              data={products}
              rowKey="id"
              emptyTitle="No products found"
              emptyDescription="Create your first marketplace product or clear active table filters."
            />
          )}

          {!loading && !error && pagination.totalPages > 1 && (
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={formModalOpen}
        onClose={() => !savingProduct && setFormModalOpen(false)}
        title={editingProduct ? `Edit Product — ${editingProduct.productName}` : "Create New Product"}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit(onSubmitProduct)} className="space-y-4">
          {editingProduct?.approvalStatus === "Rejected" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <strong>Admin Rejection Note:</strong> {editingProduct.rejectionReason}. Updating
              and saving this product will automatically resubmit it as Pending review.
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Product Name" error={errors.productName?.message} required>
              <input
                type="text"
                {...register("productName")}
                placeholder="e.g., Wireless Ergonomic Mouse"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </FormField>

            <FormField label="Category" error={errors.categoryId?.message} required>
              <select
                {...register("categoryId")}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="SKU (Optional)" error={errors.sku?.message}>
              <input
                type="text"
                {...register("sku")}
                placeholder="Auto-generated if blank"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 font-mono text-sm uppercase"
              />
            </FormField>

            <FormField label="Selling Price (INR ₹)" error={errors.priceRupees?.message} required>
              <input
                type="number"
                min="1"
                step="1"
                {...register("priceRupees")}
                placeholder="1999"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </FormField>

            <FormField
              label="Compare-At Price (₹)"
              error={errors.compareAtPriceRupees?.message}
            >
              <input
                type="number"
                min="1"
                step="1"
                {...register("compareAtPriceRupees")}
                placeholder="Optional MRP"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Stock Quantity" error={errors.stock?.message} required>
              <input
                type="number"
                min="0"
                step="1"
                {...register("stock")}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </FormField>

            <FormField label="Low-Stock Alert Threshold" error={errors.lowStockThreshold?.message}>
              <input
                type="number"
                min="0"
                step="1"
                {...register("lowStockThreshold")}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </FormField>

            <FormField label="Lifecycle Status" error={errors.productStatus?.message}>
              <select
                {...register("productStatus")}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft (Hidden)</option>
                <option value="Archived">Archived</option>
              </select>
            </FormField>
          </div>

          <FormField label="Short Summary" error={errors.shortDescription?.message}>
            <input
              type="text"
              {...register("shortDescription")}
              placeholder="One-line highlight shown on product overview cards"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </FormField>

          <FormField label="Full Description" error={errors.description?.message} required>
            <textarea
              rows={3}
              {...register("description")}
              placeholder="Describe technical details, materials, warranty, and included accessories..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </FormField>

          {/* Specifications */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-bold uppercase tracking-wide text-navy-900">
              Specifications ({specs.length}/12)
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={specLabel}
                onChange={(e) => setSpecLabel(e.target.value)}
                placeholder="Label (e.g., Connectivity)"
                className="min-h-[36px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              />
              <input
                type="text"
                value={specValue}
                onChange={(e) => setSpecValue(e.target.value)}
                placeholder="Value (e.g., Bluetooth 5.3 + USB-C)"
                className="min-h-[36px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              />
              <Button size="sm" variant="secondary" onClick={handleAddSpecification}>
                Add Spec
              </Button>
            </div>
            {specs.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {specs.map((item, idx) => (
                  <span
                    key={`${item.label}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs"
                  >
                    <strong>{item.label}:</strong> {item.value}
                    <button
                      type="button"
                      onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                      className="ml-1 text-red-600 hover:text-red-800"
                      aria-label={`Remove ${item.label}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Product Photography (Max 5 · JPEG / PNG / WebP)
            </label>
            <ProductImageUploader images={galleryItems} onChange={setGalleryItems} maxFiles={5} />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button
              variant="outline"
              disabled={savingProduct}
              onClick={() => setFormModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingProduct}>
              {savingProduct
                ? "Saving Product..."
                : editingProduct
                ? "Save Changes"
                : "Submit Product"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={Boolean(stockProduct)}
        onClose={() => !savingStock && setStockProduct(null)}
        title={stockProduct ? `Inventory — ${stockProduct.productName}` : "Update Stock"}
      >
        {stockProduct && (
          <div className="space-y-4">
            <form onSubmit={stockForm.handleSubmit(onSubmitStock)} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  label="Stock Quantity"
                  error={stockForm.formState.errors.stock?.message}
                  required
                >
                  <input
                    type="number"
                    min="0"
                    step="1"
                    {...stockForm.register("stock")}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </FormField>

                <FormField
                  label="Low-Stock Threshold"
                  error={stockForm.formState.errors.lowStockThreshold?.message}
                >
                  <input
                    type="number"
                    min="0"
                    step="1"
                    {...stockForm.register("lowStockThreshold")}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </FormField>
              </div>

              <FormField label="Adjustment Reason" error={stockForm.formState.errors.reason?.message}>
                <input
                  type="text"
                  {...stockForm.register("reason")}
                  placeholder="e.g., Warehouse restock batch #4"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </FormField>

              <div className="flex justify-end gap-2">
                <Button variant="outline" disabled={savingStock} onClick={() => setStockProduct(null)}>
                  Close
                </Button>
                <Button type="submit" disabled={savingStock}>
                  {savingStock ? "Updating..." : "Update Stock"}
                </Button>
              </div>
            </form>

            <div className="space-y-2 border-t border-slate-200 pt-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-900">
                <History className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Recent Inventory History
              </p>
              {stockProduct.inventoryHistory?.length ? (
                <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
                  {[...stockProduct.inventoryHistory]
                    .reverse()
                    .slice(0, 6)
                    .map((entry, idx) => (
                      <li
                        key={entry._id || idx}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <span className="font-semibold text-navy-950">
                            {entry.previousStock} → {entry.newStock}
                          </span>{" "}
                          <span className="text-slate-600">({entry.reason})</span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {new Date(entry.changedAt).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No inventory movements recorded yet.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteProduct}
        confirmLabel={deletingProduct ? "Deleting..." : "Delete Product"}
        variant="danger"
        title="Delete Product?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.productName}" (${deleteTarget.sku}) and its uploaded media files?`
            : ""
        }
      />
    </div>
  );
}
