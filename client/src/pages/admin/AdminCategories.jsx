import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit3, FolderTree, Plus, Power, Trash2 } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import Button from "../../components/common/Button.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import FormField from "../../components/common/FormField.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../context/ToastContext.jsx";
import { categoryService } from "../../services/category.service.js";
import { categoryFormSchema } from "../../schemas/product.schema.js";
import { normalizeCategory } from "../../utils/normalizers.js";

const ACTIVE_FILTERS = [
  { value: "all", label: "All Categories" },
  { value: "true", label: "Active Only" },
  { value: "false", label: "Inactive Only" },
];

const SORT_OPTIONS = [
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "name_desc", label: "Name (Z–A)" },
  { value: "products_desc", label: "Most Products" },
  { value: "newest", label: "Newest Added" },
];

export default function AdminCategories() {
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [isActiveFilter, setIsActiveFilter] = useState("all");
  const [sort, setSort] = useState("name_asc");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: "", description: "", image: "", isActive: true },
  });

  const loadCategories = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await categoryService.getCategories(
          {
            search: debouncedSearch || undefined,
            isActive: isActiveFilter !== "all" ? isActiveFilter : undefined,
            sort,
            page,
            limit: 12,
          },
          signal
        );
        const list = (res?.data?.categories || []).map(normalizeCategory).filter(Boolean);
        setCategories(list);
        setPagination(res?.data?.pagination || { total: list.length, page, limit: 12, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load categories.");
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, isActiveFilter, sort, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadCategories(controller.signal);
    return () => controller.abort();
  }, [loadCategories]);

  function openCreate() {
    setEditingCategory(null);
    reset({ name: "", description: "", image: "", isActive: true });
    setModalOpen(true);
  }

  function openEdit(cat) {
    setEditingCategory(cat);
    reset({
      name: cat.name,
      description: cat.description || "",
      image: cat.image || "",
      isActive: cat.isActive,
    });
    setModalOpen(true);
  }

  async function onSubmitCategory(values) {
    setSaving(true);
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
        image: values.image?.trim() || undefined,
        isActive: Boolean(values.isActive),
      };

      if (editingCategory) {
        await categoryService.updateCategory(editingCategory.id, payload);
        toast.success(`Category "${payload.name}" updated.`);
      } else {
        await categoryService.createCategory(payload);
        toast.success(`Category "${payload.name}" created.`);
      }

      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      toast.error(err?.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActiveStatus(cat) {
    try {
      await categoryService.updateCategory(cat.id, { isActive: !cat.isActive });
      toast.success(
        `Category "${cat.name}" marked as ${!cat.isActive ? "Active" : "Inactive"}.`
      );
      await loadCategories();
    } catch (err) {
      toast.error(err?.message || "Failed to toggle category status.");
    }
  }

  async function handleDeleteCategory() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryService.deleteCategory(deleteTarget.id);
      toast.success(`Deleted empty category "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(err?.message || "Cannot delete category while linked products exist.");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: "name",
      label: "Category",
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.name}</p>
          <p className="font-mono text-xs text-slate-500">/{row.slug}</p>
        </div>
      ),
    },
    {
      key: "description",
      label: "Description",
      render: (row) => (
        <span className="line-clamp-2 max-w-xs text-xs text-slate-600">
          {row.description || "—"}
        </span>
      ),
    },
    {
      key: "productCount",
      label: "Linked Products",
      render: (row) => (
        <span className="text-xs font-semibold text-navy-950">
          {row.productCount} total{" "}
          <span className="font-normal text-slate-500">
            ({row.approvedProductCount} live)
          </span>
        </span>
      ),
    },
    {
      key: "isActive",
      label: "Status",
      render: (row) => <StatusBadge status={row.isActive ? "Active" : "Inactive"} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button size="sm" variant="secondary" onClick={() => toggleActiveStatus(row)}>
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            {row.isActive ? "Deactivate" : "Activate"}
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={row.productCount > 0}
            title={
              row.productCount > 0
                ? "Categories with linked products cannot be deleted"
                : "Delete category"
            }
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Category Management"
        description="Organize marketplace taxonomy, toggle category availability, and inspect linked product counts."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Category
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search category name or description..."
          label="Search categories"
        />
        <Select
          aria-label="Filter by active status"
          value={isActiveFilter}
          onChange={(e) => {
            setIsActiveFilter(e.target.value);
            setPage(1);
          }}
          options={ACTIVE_FILTERS}
        />
        <Select
          aria-label="Sort categories"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          options={SORT_OPTIONS}
        />
      </div>

      {loading ? (
        <SkeletonLoader variant="table" count={5} />
      ) : error ? (
        <ErrorState
          title="Could not load categories"
          message={error}
          onRetry={() => loadCategories()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={categories}
          rowKey="id"
          emptyTitle="No categories match filter"
          emptyDescription="Create a marketplace category to organize vendor products."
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
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingCategory ? `Edit Category — ${editingCategory.name}` : "Create Category"}
      >
        <form onSubmit={handleSubmit(onSubmitCategory)} className="space-y-4">
          <FormField label="Category Name" error={errors.name?.message} required>
            <input
              type="text"
              {...register("name")}
              placeholder="e.g., Smart Wearables"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </FormField>

          <FormField label="Description" error={errors.description?.message}>
            <textarea
              rows={3}
              {...register("description")}
              placeholder="Describe the products belonging to this marketplace category..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </FormField>

          <FormField label="Category Icon/Banner URL (Optional)" error={errors.image?.message}>
            <input
              type="text"
              {...register("image")}
              placeholder="/images/products/... or https://..."
              className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm font-medium text-navy-950">
            <input
              type="checkbox"
              {...register("isActive")}
              className="h-4 w-4 rounded border-slate-300 text-brand-600"
            />
            Category is Active for new vendor listings
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <Button variant="outline" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <FolderTree className="h-4 w-4" aria-hidden="true" />
              {saving ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteCategory}
        confirmLabel={deleting ? "Deleting..." : "Delete Category"}
        variant="danger"
        title="Delete Category?"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.name}"? Deletion only succeeds when 0 products reference this category.`
            : ""
        }
      />
    </div>
  );
}
