import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Edit3, MapPin, Star, Trash2, UserCheck } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { addressService } from "../../services/address.service.js";
import { addressSchema } from "../../schemas/address.schema.js";

const EMPTY_FORM = {
  label: "Home",
  fullName: "",
  phone: "",
  addressLine: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  isDefault: false,
};

export default function CustomerProfile() {
  const { user } = useAuth();
  const toast = useToast();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingAddress, setEditingAddress] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: { ...EMPTY_FORM, fullName: user?.name || "" },
  });

  const loadAddresses = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await addressService.getAddresses(signal);
      setAddresses(res?.data?.addresses || []);
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Failed to load saved delivery addresses.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAddresses(controller.signal);
    return () => controller.abort();
  }, [loadAddresses]);

  function startEdit(addr) {
    setEditingAddress(addr);
    reset({
      label: addr.label || "Home",
      fullName: addr.fullName || "",
      phone: addr.phone || "",
      addressLine: addr.addressLine || "",
      addressLine2: addr.addressLine2 || "",
      city: addr.city || "",
      state: addr.state || "",
      postalCode: addr.postalCode || "",
      country: addr.country || "India",
      isDefault: Boolean(addr.isDefault),
    });
  }

  function cancelEdit() {
    setEditingAddress(null);
    reset({ ...EMPTY_FORM, fullName: user?.name || "" });
  }

  async function onSubmitAddress(values) {
    try {
      const payload = {
        label: values.label.trim(),
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        addressLine: values.addressLine.trim(),
        addressLine2: values.addressLine2?.trim() || "",
        city: values.city.trim(),
        state: values.state.trim(),
        postalCode: values.postalCode.trim(),
        country: values.country.trim(),
        isDefault: Boolean(values.isDefault),
      };

      if (editingAddress) {
        await addressService.updateAddress(editingAddress._id, payload);
        toast.success(`Updated "${payload.label}" delivery address.`);
        setEditingAddress(null);
      } else {
        await addressService.createAddress(payload);
        toast.success(`Saved new "${payload.label}" delivery address.`);
      }

      reset({ ...EMPTY_FORM, fullName: user?.name || "" });
      await loadAddresses();
    } catch (err) {
      toast.error(err?.message || "Unable to save delivery address.");
    }
  }

  async function handleSetDefault(addr) {
    try {
      await addressService.updateAddress(addr._id, { isDefault: true });
      toast.success(`Set "${addr.label}" as your default delivery address.`);
      await loadAddresses();
    } catch (err) {
      toast.error(err?.message || "Could not update default address.");
    }
  }

  async function confirmDeleteAddress() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await addressService.deleteAddress(deleteTarget._id);
      if (editingAddress?._id === deleteTarget._id) {
        cancelEdit();
      }
      setDeleteTarget(null);
      toast.info("Delivery address deleted.");
      await loadAddresses();
    } catch (err) {
      toast.error(err?.message || "Unable to delete delivery address.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Customer Profile & Address Book"
        description="Manage your verified account details and MongoDB-backed delivery addresses."
      />

      {/* Safe Read-Only Customer Identity Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <UserCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-bold text-navy-950">{user?.name || "Customer"}</p>
            <p className="text-xs text-slate-600">{user?.email}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Customer Account ({user?.accountStatus || "active"})
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmitAddress)}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-5"
          noValidate
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-950">
              {editingAddress ? `Edit "${editingAddress.label}"` : "Add Delivery Address"}
            </h2>
            {editingAddress && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs font-semibold text-slate-500 hover:text-navy-950"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <FormField label="Address Label" htmlFor="addr-label" required error={errors.label?.message}>
            <Input
              id="addr-label"
              placeholder="Home, Office, Hostel..."
              hasError={Boolean(errors.label)}
              {...register("label")}
            />
          </FormField>

          <FormField label="Full Name" htmlFor="addr-name" required error={errors.fullName?.message}>
            <Input
              id="addr-name"
              placeholder="Recipient full name"
              hasError={Boolean(errors.fullName)}
              {...register("fullName")}
            />
          </FormField>

          <FormField label="Phone Number" htmlFor="addr-phone" required error={errors.phone?.message}>
            <Input
              id="addr-phone"
              placeholder="9876543210"
              hasError={Boolean(errors.phone)}
              {...register("phone")}
            />
          </FormField>

          <FormField
            label="Address Line 1"
            htmlFor="addr-line"
            required
            error={errors.addressLine?.message}
          >
            <Input
              id="addr-line"
              placeholder="House/Flat No., Street, Locality"
              hasError={Boolean(errors.addressLine)}
              {...register("addressLine")}
            />
          </FormField>

          <FormField
            label="Address Line 2 (Optional)"
            htmlFor="addr-line2"
            error={errors.addressLine2?.message}
          >
            <Input
              id="addr-line2"
              placeholder="Apartment, Landmark, Building"
              hasError={Boolean(errors.addressLine2)}
              {...register("addressLine2")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="City" htmlFor="addr-city" required error={errors.city?.message}>
              <Input
                id="addr-city"
                placeholder="Chennai"
                hasError={Boolean(errors.city)}
                {...register("city")}
              />
            </FormField>

            <FormField label="State" htmlFor="addr-state" required error={errors.state?.message}>
              <Input
                id="addr-state"
                placeholder="Tamil Nadu"
                hasError={Boolean(errors.state)}
                {...register("state")}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              label="Postal Code"
              htmlFor="addr-postal"
              required
              error={errors.postalCode?.message}
            >
              <Input
                id="addr-postal"
                placeholder="600001"
                hasError={Boolean(errors.postalCode)}
                {...register("postalCode")}
              />
            </FormField>

            <FormField label="Country" htmlFor="addr-country" required error={errors.country?.message}>
              <Input
                id="addr-country"
                placeholder="India"
                hasError={Boolean(errors.country)}
                {...register("country")}
              />
            </FormField>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-navy-950">
            <input
              type="checkbox"
              {...register("isDefault")}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
            />
            Set as default delivery address
          </label>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting
              ? "Saving Address..."
              : editingAddress
              ? "Update Address"
              : "Save Delivery Address"}
          </Button>
        </form>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-7">
          <h2 className="text-base font-semibold text-navy-950">
            Saved Addresses ({addresses.length}/10)
          </h2>

          {loading ? (
            <SkeletonLoader variant="card" count={2} />
          ) : error ? (
            <ErrorState
              title="Could not load addresses"
              message={error}
              onRetry={() => loadAddresses()}
            />
          ) : addresses.length === 0 ? (
            <p className="text-sm text-slate-500">
              No delivery addresses saved yet. Add your first delivery address to prepare for Phase
              10 multi-vendor checkout.
            </p>
          ) : (
            <ul className="space-y-3">
              {addresses.map((addr) => (
                <li
                  key={addr._id}
                  className={`rounded-xl border p-4 ${
                    addr.isDefault
                      ? "border-brand-500 bg-brand-50/40"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 text-xs text-slate-700">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-navy-950">
                          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                          {addr.fullName}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-navy-900 shadow-sm">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                            Default
                          </span>
                        )}
                      </div>
                      <p>{addr.addressLine}</p>
                      {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                      <p>
                        {addr.city}, {addr.state} - {addr.postalCode}, {addr.country}
                      </p>
                      <p className="text-slate-500">Phone: {addr.phone}</p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {!addr.isDefault && (
                        <Button size="sm" variant="outline" onClick={() => handleSetDefault(addr)}>
                          Set Default
                        </Button>
                      )}
                      <Button size="sm" variant="secondary" onClick={() => startEdit(addr)}>
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        aria-label={`Delete address ${addr.label}`}
                        onClick={() => setDeleteTarget(addr)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteAddress}
        confirmLabel={deleting ? "Deleting..." : "Delete Address"}
        variant="danger"
        title="Delete Delivery Address?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.label}" (${deleteTarget.city} - ${deleteTarget.postalCode}) from your address book?`
            : ""
        }
      />
    </div>
  );
}
