import { useCallback, useEffect, useState } from "react";
import PageHeader from "../../components/common/PageHeader.jsx";
import Select from "../../components/common/Select.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { adminService } from "../../services/admin.service.js";

const ENTITY_OPTIONS = [
  { value: "", label: "All Entity Types" },
  { value: "VendorProfile", label: "Vendor Applications" },
  { value: "User", label: "Users" },
  { value: "System", label: "System" },
];

export default function AdminActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await adminService.getActivityLogs(
          {
            entityType: entityType || undefined,
            page,
            limit: 15,
          },
          signal
        );
        setLogs(res?.data?.logs || []);
        setPagination(res?.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Unable to fetch audit logs.");
        }
      } finally {
        setLoading(false);
      }
    },
    [entityType, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadLogs(controller.signal);
    return () => controller.abort();
  }, [loadLogs]);

  const columns = [
    {
      key: "action",
      label: "Action",
      render: (row) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-navy-900">
          {row.action}
        </span>
      ),
    },
    { key: "entityType", label: "Target Type" },
    { key: "description", label: "Event Description" },
    {
      key: "actor",
      label: "Actor",
      render: (row) => (
        <span className="text-xs text-slate-600">
          {row.userId?.name || "System"} ({row.userId?.role || "—"})
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Timestamp",
      render: (row) => (
        <span className="text-xs text-slate-500">
          {row.createdAt ? new Date(row.createdAt).toLocaleString() : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit & Activity Logs"
        description="Immutable audit trail tracking vendor verification decisions, document uploads, profile updates, and account changes."
        actions={
          <div className="w-56">
            <Select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(1);
              }}
              options={ENTITY_OPTIONS}
            />
          </div>
        }
      />

      {loading ? (
        <SkeletonLoader count={3} />
      ) : error ? (
        <ErrorState title="Could not load audit logs" message={error} onRetry={() => loadLogs()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={logs}
            rowKey="_id"
            emptyTitle="No activity logs matching filters"
            emptyDescription="Audit events appear here automatically whenever key actions execute."
          />
          <Pagination
            currentPage={pagination.page || 1}
            totalPages={pagination.totalPages || 1}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
