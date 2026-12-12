import { useCallback, useEffect, useState } from "react";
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
import { useAuth } from "../../context/AuthContext.jsx";
import { adminService } from "../../services/admin.service.js";

const ROLE_OPTIONS = [
  { value: "all", label: "All Roles" },
  { value: "customer", label: "Customers" },
  { value: "vendor", label: "Vendors" },
  { value: "admin", label: "Admins" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All Account Statuses" },
  { value: "active", label: "Active" },
  { value: "pending_verification", label: "Pending Verification" },
  { value: "suspended", label: "Suspended" },
];

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [accountStatus, setAccountStatus] = useState("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const fetchUsers = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await adminService.getUsers(
          {
            search: debouncedSearch || undefined,
            role,
            accountStatus,
            page,
            limit: 10,
          },
          signal
        );
        setUsers(res?.data?.users || []);
        setPagination(res?.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Unable to fetch user directory.");
        }
      } finally {
        setLoading(false);
      }
    },
    [debouncedSearch, role, accountStatus, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchUsers(controller.signal);
    return () => controller.abort();
  }, [fetchUsers]);

  async function handleInspectUser(userId) {
    try {
      const res = await adminService.getUserById(userId);
      setSelectedDetail(res?.data || null);
    } catch (err) {
      toast.error(err?.message || "Failed to load user profile details.");
    }
  }

  async function executeAccountStatusUpdate() {
    if (!confirmAction) return;
    try {
      await adminService.updateUserStatus(confirmAction.user._id, confirmAction.payload);
      toast.success(confirmAction.successMsg);
      fetchUsers();
    } catch (err) {
      toast.error(err?.message || "Failed to update user account.");
    } finally {
      setConfirmAction(null);
    }
  }

  const columns = [
    {
      key: "name",
      label: "User",
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-950">{row.name}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (row) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-navy-900">
          {row.role}
        </span>
      ),
    },
    {
      key: "accountStatus",
      label: "Status",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge
            status={
              row.accountStatus === "suspended"
                ? "Suspended"
                : !row.isActive
                ? "Inactive"
                : row.accountStatus === "pending_verification"
                ? "Pending"
                : "Active"
            }
          />
        </div>
      ),
    },
    {
      key: "createdAt",
      label: "Joined",
      render: (row) => (
        <span className="text-xs text-slate-500">
          {row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Controls",
      render: (row) => {
        const isSelf = String(row._id) === String(currentUser?._id);
        return (
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" onClick={() => handleInspectUser(row._id)}>
              Profile
            </Button>
            {!isSelf &&
              (row.isActive && row.accountStatus !== "suspended" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfirmAction({
                      user: row,
                      payload: { isActive: false, accountStatus: "suspended", reason: "Admin action" },
                      title: `Suspend ${row.name}?`,
                      message:
                        "This user will be blocked from signing in or using active sessions immediately.",
                      successMsg: `${row.email} suspended.`,
                    })
                  }
                >
                  Suspend
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() =>
                    setConfirmAction({
                      user: row,
                      payload: { isActive: true, accountStatus: "active", reason: "Reactivated" },
                      title: `Activate ${row.name}?`,
                      message: "Restore active account status for this user.",
                      successMsg: `${row.email} activated.`,
                    })
                  }
                >
                  Activate
                </Button>
              ))}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Search customers, vendors, and admins; review account metadata; and activate or suspend accounts safely."
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search name or email..."
        />
        <Select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          options={ROLE_OPTIONS}
        />
        <Select
          value={accountStatus}
          onChange={(e) => {
            setAccountStatus(e.target.value);
            setPage(1);
          }}
          options={STATUS_OPTIONS}
        />
      </div>

      {loading ? (
        <SkeletonLoader count={3} />
      ) : error ? (
        <ErrorState title="Failed to load users" message={error} onRetry={() => fetchUsers()} />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={users}
            rowKey="_id"
            emptyTitle="No matching users"
            emptyDescription="Adjust filters or search terms to locate user accounts."
          />
          <Pagination
            currentPage={pagination.page || 1}
            totalPages={pagination.totalPages || 1}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        isOpen={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={`User Profile: ${selectedDetail?.user?.name || ""}`}
      >
        {selectedDetail?.user && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <p>
                <strong>Email:</strong> {selectedDetail.user.email}
              </p>
              <p>
                <strong>Role:</strong> {selectedDetail.user.role}
              </p>
              <p>
                <strong>Account Status:</strong> {selectedDetail.user.accountStatus} (Active:{" "}
                {String(selectedDetail.user.isActive)})
              </p>
              <p>
                <strong>Created:</strong>{" "}
                {new Date(selectedDetail.user.createdAt).toLocaleString()}
              </p>
            </div>

            {selectedDetail.vendorProfile && (
              <div className="rounded-lg border border-brand-100 bg-brand-50/50 p-3">
                <p className="font-semibold text-navy-950">Linked Vendor Business</p>
                <p className="mt-0.5 text-slate-700">
                  {selectedDetail.vendorProfile.businessName} —{" "}
                  <strong>{selectedDetail.vendorProfile.approvalStatus}</strong>
                </p>
              </div>
            )}

            <div>
              <p className="font-semibold uppercase tracking-wide text-slate-600">
                Recent Account Activity
              </p>
              {!selectedDetail.recentActivity?.length ? (
                <p className="mt-1 text-slate-500">No recorded events for this user.</p>
              ) : (
                <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2">
                  {selectedDetail.recentActivity.map((log) => (
                    <li key={log._id} className="text-slate-700">
                      <span className="font-semibold">{log.action}</span> — {log.description}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeAccountStatusUpdate}
        title={confirmAction?.title || "Confirm"}
        message={confirmAction?.message || ""}
        confirmLabel="Confirm"
      />
    </div>
  );
}
