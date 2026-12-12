import { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileText, Store } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Select from "../../components/common/Select.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useToast } from "../../context/ToastContext.jsx";
import { adminService } from "../../services/admin.service.js";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Under Review", label: "Under Review" },
  { value: "Correction Required", label: "Correction Required" },
  { value: "Approved", label: "Approved" },
  { value: "Rejected", label: "Rejected" },
  { value: "Suspended", label: "Suspended" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest Updated" },
  { value: "oldest", label: "Oldest Submitted" },
  { value: "name_asc", label: "Business Name (A-Z)" },
];

const TRANSITION_BUTTONS_BY_STATUS = {
  Pending: [
    { status: "Under Review", label: "Mark Under Review", variant: "outline" },
    { status: "Approved", label: "Approve Vendor", variant: "primary" },
    { status: "Correction Required", label: "Request Corrections", variant: "outline" },
    { status: "Rejected", label: "Reject Application", variant: "outline" },
  ],
  "Under Review": [
    { status: "Approved", label: "Approve Vendor", variant: "primary" },
    { status: "Correction Required", label: "Request Corrections", variant: "outline" },
    { status: "Rejected", label: "Reject Application", variant: "outline" },
    { status: "Suspended", label: "Suspend", variant: "outline" },
  ],
  "Correction Required": [
    { status: "Under Review", label: "Move Under Review", variant: "outline" },
    { status: "Approved", label: "Approve Vendor", variant: "primary" },
    { status: "Rejected", label: "Reject Application", variant: "outline" },
  ],
  Approved: [
    { status: "Correction Required", label: "Flag Correction", variant: "outline" },
    { status: "Suspended", label: "Suspend Vendor", variant: "outline" },
  ],
  Rejected: [
    { status: "Under Review", label: "Reopen Review", variant: "outline" },
    { status: "Approved", label: "Approve Vendor", variant: "primary" },
  ],
  Suspended: [
    { status: "Approved", label: "Reinstate (Approve)", variant: "primary" },
    { status: "Under Review", label: "Move Under Review", variant: "outline" },
  ],
};

export default function AdminVendors() {
  const toast = useToast();
  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [remarkInput, setRemarkInput] = useState("");
  const [confirmState, setConfirmState] = useState({ open: false, targetStatus: "" });
  const [submittingAction, setSubmittingAction] = useState(false);

  const loadVendors = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await adminService.getVendors(
          {
            search: debouncedSearch || undefined,
            approvalStatus: statusFilter,
            sort,
            page,
            limit: 8,
          },
          signal
        );
        setVendors(res?.data?.vendors || []);
        setPagination(res?.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load vendors.");
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, statusFilter, sort, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadVendors(controller.signal);
    return () => controller.abort();
  }, [loadVendors]);

  async function openReviewModal(vendorId) {
    setDetailLoading(true);
    setRemarkInput("");
    try {
      const res = await adminService.getVendorById(vendorId);
      setSelectedVendor(res?.data?.vendor || null);
    } catch (err) {
      toast.error(err?.message || "Unable to fetch vendor details.");
    } finally {
      setDetailLoading(false);
    }
  }

  function requestTransition(targetStatus) {
    const needsRemark = ["Rejected", "Correction Required", "Suspended"].includes(targetStatus);
    if (needsRemark && remarkInput.trim().length < 5) {
      toast.warning(
        `Enter a clear remark (at least 5 characters) before marking as ${targetStatus}.`,
        "Remark Required"
      );
      return;
    }
    setConfirmState({ open: true, targetStatus });
  }

  async function executeStatusUpdate() {
    if (!selectedVendor || !confirmState.targetStatus) return;
    setSubmittingAction(true);
    try {
      const res = await adminService.updateVendorStatus(selectedVendor._id, {
        status: confirmState.targetStatus,
        ...(remarkInput.trim() ? { remark: remarkInput.trim() } : {}),
      });
      setSelectedVendor(res?.data?.vendor || null);
      setRemarkInput("");
      toast.success(
        `${selectedVendor.businessName} status updated to ${confirmState.targetStatus}.`
      );
      loadVendors();
    } catch (err) {
      toast.error(err?.message || "Failed to update vendor status.");
    } finally {
      setSubmittingAction(false);
    }
  }

  const columns = [
    {
      key: "businessName",
      label: "Vendor Storefront",
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.businessName}</p>
          <p className="text-xs text-slate-500">
            {row.userId?.name || "Owner"} ({row.userId?.email || "—"})
          </p>
        </div>
      ),
    },
    { key: "category", label: "Category" },
    {
      key: "verificationDocuments",
      label: "Documents",
      render: (row) => (
        <span className="text-xs font-medium text-slate-600">
          {row.verificationDocuments?.length || 0} uploaded
        </span>
      ),
    },
    {
      key: "approvalStatus",
      label: "Status",
      render: (row) => <StatusBadge status={row.approvalStatus} />,
    },
    {
      key: "actions",
      label: "Review",
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => openReviewModal(row._id)}>
          Review Application
        </Button>
      ),
    },
  ];

  const availableTransitions = selectedVendor
    ? TRANSITION_BUTTONS_BY_STATUS[selectedVendor.approvalStatus] || []
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor Verification & Management"
        description="Inspect vendor business profiles, view private verification documents securely, and manage approval transitions."
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search business name or category..."
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          options={STATUS_FILTER_OPTIONS}
        />
        <Select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          options={SORT_OPTIONS}
        />
      </div>

      {loading ? (
        <SkeletonLoader count={3} />
      ) : error ? (
        <ErrorState
          title="Unable to load vendors"
          message={error}
          onRetry={() => loadVendors()}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={vendors}
            rowKey="_id"
            emptyTitle="No matching vendors"
            emptyDescription="Try clearing the search query or selecting All Statuses."
          />
          <Pagination
            currentPage={pagination.page || 1}
            totalPages={pagination.totalPages || 1}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        isOpen={Boolean(selectedVendor) || detailLoading}
        onClose={() => !submittingAction && setSelectedVendor(null)}
        title={selectedVendor ? `Review: ${selectedVendor.businessName}` : "Loading Vendor..."}
        maxWidth="max-w-3xl"
      >
        {detailLoading && !selectedVendor ? (
          <SkeletonLoader count={2} />
        ) : (
          selectedVendor && (
            <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-2">
                  <Store className="h-5 w-5 text-brand-600" />
                  <div>
                    <p className="text-sm font-bold text-navy-950">
                      {selectedVendor.businessName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Owner: {selectedVendor.userId?.name} ({selectedVendor.userId?.email})
                    </p>
                  </div>
                </div>
                <StatusBadge status={selectedVendor.approvalStatus} />
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="font-semibold text-navy-900">Business Summary</p>
                  <p className="mt-1 text-slate-600">{selectedVendor.description}</p>
                  <p className="mt-2 text-slate-500">Category: {selectedVendor.category}</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3">
                  <p className="font-semibold text-navy-900">Contact & Address</p>
                  <p className="mt-1 text-slate-600">
                    Email: {selectedVendor.contactInfo?.email || "Not provided"}
                  </p>
                  <p className="text-slate-600">
                    Phone: {selectedVendor.contactInfo?.phone || "Not provided"}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {selectedVendor.businessAddress?.addressLine || "Address not entered"}
                    {selectedVendor.businessAddress?.city
                      ? `, ${selectedVendor.businessAddress.city}`
                      : ""}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Private Verification Documents ({selectedVendor.verificationDocuments?.length || 0})
                </p>
                {!selectedVendor.verificationDocuments?.length ? (
                  <p className="mt-1 text-xs text-slate-500">
                    No verification documents uploaded yet.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {selectedVendor.verificationDocuments.map((doc) => (
                      <li
                        key={doc._id || doc.fileName}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-brand-600" />
                          <div>
                            <p className="font-semibold text-navy-950">{doc.docType}</p>
                            <p className="text-[11px] text-slate-500">
                              {doc.originalName} ({Math.max(1, Math.round((doc.sizeBytes || 0) / 1024))} KB)
                            </p>
                          </div>
                        </div>
                        <a
                          href={adminService.getDocumentFullUrl(doc.downloadPath)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                        >
                          Inspect File
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {selectedVendor.applicationHistory?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Verification History ({selectedVendor.applicationHistory.length})
                  </p>
                  <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                    {[...selectedVendor.applicationHistory].reverse().map((h, i) => (
                      <div key={h._id || i} className="flex flex-wrap justify-between gap-2">
                        <span className="text-slate-700">
                          <strong>{h.fromStatus || "Start"}</strong> →{" "}
                          <strong>{h.toStatus}</strong>
                          {h.remark ? `: ${h.remark}` : ""}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(h.changedAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-slate-200 pt-3">
                <div>
                  <label
                    htmlFor="admin-vendor-remark"
                    className="block text-xs font-semibold text-navy-900"
                  >
                    Review Remark / Reason (Required for Corrections, Rejections & Suspensions)
                  </label>
                  <textarea
                    id="admin-vendor-remark"
                    rows={2}
                    value={remarkInput}
                    onChange={(e) => setRemarkInput(e.target.value)}
                    placeholder="Enter verification feedback, missing document details, or reason..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {availableTransitions.map((btn) => (
                    <Button
                      key={btn.status}
                      size="sm"
                      variant={btn.variant}
                      disabled={submittingAction}
                      onClick={() => requestTransition(btn.status)}
                    >
                      {btn.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={confirmState.open}
        onClose={() => setConfirmState({ open: false, targetStatus: "" })}
        onConfirm={executeStatusUpdate}
        title={`Confirm Vendor Status: ${confirmState.targetStatus}`}
        message={`Update "${selectedVendor?.businessName || ""}" to ${confirmState.targetStatus}? An immutable ActivityLog entry and persistent vendor notification will be created.`}
        confirmLabel={`Confirm ${confirmState.targetStatus}`}
      />
    </div>
  );
}
