import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, FileText, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Select from "../../components/common/Select.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { vendorApplicationSchema } from "../../schemas/vendor.schema.js";
import { vendorService } from "../../services/vendor.service.js";
import { PREVIEW_CATEGORIES } from "../../utils/samplePreviewData.js";

const ALLOWED_DOC_TYPES = [
  "Business Registration Certificate (Demo)",
  "GST / Tax Registration Proof (Demo)",
  "Authorized Signatory ID (Demo)",
  "Bank Account Cancelled Cheque (Demo)",
];

const MAX_CLIENT_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_LIST = ["application/pdf", "image/png", "image/jpeg"];

export default function VendorProfile() {
  const { checkAuthStatus } = useAuth();
  const toast = useToast();

  const [vendorProfile, setVendorProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [docType, setDocType] = useState(ALLOWED_DOC_TYPES[0]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [resubmitNote, setResubmitNote] = useState("");
  const [resubmitting, setResubmitting] = useState(false);

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vendorApplicationSchema),
    defaultValues: {
      businessName: "",
      category: "",
      address: "",
      description: "",
    },
  });

  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const hydrateProfile = useCallback(
    async (signal) => {
      setLoading(true);
      setLoadError("");
      try {
        const res = await vendorService.getMyVendorProfile(signal);
        const vp = res?.data?.vendorProfile || null;
        setVendorProfile(vp);
        if (vp) {
          reset({
            businessName: vp.businessName || "",
            category: vp.category || "",
            address: vp.businessAddress?.addressLine || "",
            description: vp.description || "",
          });
          setContactEmail(vp.contactInfo?.email || "");
          setContactPhone(vp.contactInfo?.phone || "");
          setCity(vp.businessAddress?.city || "");
          setStateName(vp.businessAddress?.state || "");
          setPostalCode(vp.businessAddress?.postalCode || "");
        }
      } catch (err) {
        if (!err?.isCanceled) {
          setLoadError(err?.message || "Unable to fetch vendor profile.");
        }
      } finally {
        setLoading(false);
      }
    },
    [reset]
  );

  useEffect(() => {
    const controller = new AbortController();
    hydrateProfile(controller.signal);
    return () => controller.abort();
  }, [hydrateProfile]);

  async function onSaveProfile(values) {
    try {
      const res = await vendorService.updateMyVendorProfile({
        businessName: values.businessName,
        category: values.category,
        description: values.description,
        businessAddress: {
          addressLine: values.address,
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
          country: "India",
        },
        contactInfo: {
          email: contactEmail.trim() || undefined,
          phone: contactPhone.trim() || undefined,
        },
      });
      setVendorProfile(res?.data?.vendorProfile || null);
      await checkAuthStatus({ silent: true });
      toast.success("Vendor business profile saved cleanly.");
    } catch (err) {
      toast.error(err?.message || "Unable to save business profile.");
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!ALLOWED_MIME_LIST.includes(file.type)) {
      toast.warning("Only PDF, PNG, or JPG verification files are supported.", "Invalid File Type");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_CLIENT_BYTES) {
      toast.warning("Document size must be 2 MB or smaller.", "File Too Large");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  async function handleDocumentUpload(event) {
    event.preventDefault();
    if (!selectedFile) {
      toast.warning("Select a valid PDF, PNG, or JPG file first.");
      return;
    }

    setUploading(true);
    try {
      const res = await vendorService.uploadVerificationDocument(selectedFile, docType);
      setVendorProfile(res?.data?.vendorProfile || null);
      setSelectedFile(null);
      const inputEl = document.getElementById("vendor-doc-file");
      if (inputEl) inputEl.value = "";
      toast.success("Verification document uploaded privately to backend.");
    } catch (err) {
      toast.error(err?.message || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleResubmit() {
    setResubmitting(true);
    try {
      const res = await vendorService.resubmitApplication({
        note: resubmitNote.trim() || "Updated business profile and uploaded verification documents.",
      });
      setVendorProfile(res?.data?.vendorProfile || null);
      setResubmitNote("");
      await checkAuthStatus({ silent: true });
      toast.success("Application resubmitted! Status moved back to Pending review.");
    } catch (err) {
      toast.error(err?.message || "Unable to resubmit application.");
    } finally {
      setResubmitting(false);
    }
  }

  const approvalStatus = vendorProfile?.approvalStatus || "Pending";
  const canResubmit = ["Correction Required", "Rejected"].includes(approvalStatus);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Business Profile & Verification"
        description="Manage storefront details, upload fictional academic verification documents, track status history, and respond to correction requests."
        actions={<StatusBadge status={approvalStatus} />}
      />

      {loading ? (
        <SkeletonLoader count={2} />
      ) : loadError ? (
        <ErrorState
          title="Could not load business profile"
          message={loadError}
          onRetry={() => hydrateProfile()}
        />
      ) : (
        <>
          {canResubmit && (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 text-amber-900">
                <RefreshCw className="h-5 w-5" />
                <h2 className="text-sm font-bold">
                  Action Needed ({approvalStatus}) — Update & Resubmit
                </h2>
              </div>
              {vendorProfile?.adminRemarks && (
                <p className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-navy-950">
                  <strong>Administrator Remarks:</strong> {vendorProfile.adminRemarks}
                </p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={resubmitNote}
                  onChange={(e) => setResubmitNote(e.target.value)}
                  placeholder="Optional note explaining corrections made..."
                />
                <Button
                  type="button"
                  disabled={resubmitting}
                  onClick={handleResubmit}
                  className="shrink-0"
                >
                  {resubmitting ? "Resubmitting..." : "Resubmit Application"}
                </Button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Business Profile Form */}
            <form
              onSubmit={handleSubmit(onSaveProfile)}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-card"
              noValidate
            >
              <h2 className="text-base font-semibold text-navy-950">
                Business & Contact Details
              </h2>

              <FormField
                label="Business / Store Name"
                htmlFor="vendor-biz-name"
                required
                error={errors.businessName?.message}
              >
                <Input
                  id="vendor-biz-name"
                  placeholder="e.g., Apex Tech Store"
                  hasError={Boolean(errors.businessName)}
                  {...register("businessName")}
                />
              </FormField>

              <FormField
                label="Primary Business Category"
                htmlFor="vendor-biz-category"
                required
                error={errors.category?.message}
              >
                <Select
                  id="vendor-biz-category"
                  hasError={Boolean(errors.category)}
                  {...register("category")}
                  options={[
                    { value: "", label: "Select primary category" },
                    ...PREVIEW_CATEGORIES.map((c) => ({ value: c.name, label: c.name })),
                    { value: "General", label: "General" },
                  ]}
                />
              </FormField>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Business Email" htmlFor="vendor-contact-email">
                  <Input
                    id="vendor-contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="contact@store.local"
                  />
                </FormField>
                <FormField label="Business Phone" htmlFor="vendor-contact-phone">
                  <Input
                    id="vendor-contact-phone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </FormField>
              </div>

              <FormField
                label="Street Address"
                htmlFor="vendor-biz-address"
                required
                error={errors.address?.message}
              >
                <Input
                  id="vendor-biz-address"
                  placeholder="Building, street, and locality"
                  hasError={Boolean(errors.address)}
                  {...register("address")}
                />
              </FormField>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField label="City" htmlFor="vendor-city">
                  <Input
                    id="vendor-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                  />
                </FormField>
                <FormField label="State" htmlFor="vendor-state">
                  <Input
                    id="vendor-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Karnataka"
                  />
                </FormField>
                <FormField label="PIN Code" htmlFor="vendor-pin">
                  <Input
                    id="vendor-pin"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="560001"
                  />
                </FormField>
              </div>

              <FormField
                label="Business Description"
                htmlFor="vendor-biz-description"
                required
                error={errors.description?.message}
              >
                <textarea
                  id="vendor-biz-description"
                  rows={3}
                  placeholder="Describe your products and fulfillment capabilities"
                  aria-invalid={Boolean(errors.description) || undefined}
                  {...register("description")}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                    errors.description
                      ? "border-red-500 focus:ring-red-500"
                      : "border-slate-300 focus:border-brand-600 focus:ring-brand-600"
                  }`}
                />
              </FormField>

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Saving Changes..." : "Save Business Profile"}
              </Button>
            </form>

            {/* Verification Documents & History */}
            <div className="space-y-6">
              <form
                onSubmit={handleDocumentUpload}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-navy-950">
                    Verification Documents
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Private Storage
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Upload fictional demonstration PDF, PNG, or JPG certificates (max 2 MB, max 5
                  files). Files are validated by binary signature and accessible only to you and
                  authorized administrators.
                </p>

                <FormField label="Document Category" htmlFor="vendor-doc-type">
                  <Select
                    id="vendor-doc-type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    options={ALLOWED_DOC_TYPES.map((t) => ({ value: t, label: t }))}
                  />
                </FormField>

                <FormField
                  label="Select File (.pdf, .png, .jpg)"
                  htmlFor="vendor-doc-file"
                >
                  <input
                    id="vendor-doc-file"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={handleFileChange}
                    className="block w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                </FormField>

                <Button type="submit" disabled={uploading || !selectedFile} className="w-full">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {uploading ? "Uploading Securely..." : "Upload Document"}
                </Button>

                {vendorProfile?.verificationDocuments?.length > 0 && (
                  <ul className="space-y-2 border-t border-slate-100 pt-3">
                    {vendorProfile.verificationDocuments.map((doc) => (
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
                          href={vendorService.getDocumentFullUrl(doc.downloadPath)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                        >
                          Open Private File
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </form>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
                <h2 className="text-base font-semibold text-navy-950">
                  Verification Timeline ({vendorProfile?.applicationHistory?.length || 0})
                </h2>
                {!vendorProfile?.applicationHistory?.length ? (
                  <p className="mt-2 text-xs text-slate-500">No transitions logged yet.</p>
                ) : (
                  <ul className="mt-3 space-y-2 text-xs">
                    {[...vendorProfile.applicationHistory].reverse().map((item, idx) => (
                      <li
                        key={item._id || idx}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-navy-950">
                            {item.fromStatus ? `${item.fromStatus} → ` : ""}
                            {item.toStatus}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(item.changedAt).toLocaleDateString()}
                          </span>
                        </div>
                        {item.remark && (
                          <p className="mt-0.5 text-slate-600">{item.remark}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
