import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Select from "../../components/common/Select.jsx";
import Button from "../../components/common/Button.jsx";
import { getDefaultDashboardPath, useAuth } from "../../context/AuthContext.jsx";
import { registerSchema } from "../../schemas/auth.schema.js";
import { PREVIEW_CATEGORIES } from "../../utils/samplePreviewData.js";

export default function Register() {
  const { registerAccount } = useAuth();
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      accountType: "customer",
      businessName: "",
      businessCategory: "",
      password: "",
    },
  });

  const selectedAccountType = watch("accountType");

  async function onSubmit(values) {
    setErrorMessage("");
    const res = await registerAccount(values);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }

    navigate(getDefaultDashboardPath(res.user?.role), { replace: true });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
      <h1 className="text-xl font-bold text-navy-950">Create Your Account</h1>
      <p className="mt-1 text-sm text-slate-600">
        Join VendorSphere as a customer or apply to become a verified vendor.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <FormField label="Full Name" htmlFor="register-name" required error={errors.name?.message}>
          <Input
            id="register-name"
            placeholder="Your full name"
            hasError={Boolean(errors.name)}
            {...register("name")}
          />
        </FormField>

        <FormField
          label="Email Address"
          htmlFor="register-email"
          required
          error={errors.email?.message}
        >
          <Input
            id="register-email"
            type="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>

        <FormField
          label="Account Type"
          htmlFor="register-role"
          helperText="Admin accounts can never be created through public registration."
          error={errors.accountType?.message}
        >
          <Select
            id="register-role"
            hasError={Boolean(errors.accountType)}
            {...register("accountType")}
            options={[
              { value: "customer", label: "Customer (Shop & Track Orders)" },
              { value: "vendor", label: "Vendor (Apply to Sell Products)" },
            ]}
          />
        </FormField>

        {selectedAccountType === "vendor" && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-navy-900">
              Vendor Application Details (Starts in Pending Verification)
            </p>
            <FormField
              label="Store / Business Name"
              htmlFor="register-business-name"
              error={errors.businessName?.message}
            >
              <Input
                id="register-business-name"
                placeholder="e.g., Horizon Electronics"
                hasError={Boolean(errors.businessName)}
                {...register("businessName")}
              />
            </FormField>
            <FormField
              label="Primary Business Category"
              htmlFor="register-business-category"
              error={errors.businessCategory?.message}
            >
              <Select
                id="register-business-category"
                hasError={Boolean(errors.businessCategory)}
                {...register("businessCategory")}
                options={[
                  { value: "", label: "Select category (optional)" },
                  ...PREVIEW_CATEGORIES.map((c) => ({ value: c.name, label: c.name })),
                ]}
              />
            </FormField>
          </div>
        )}

        <FormField
          label="Password"
          htmlFor="register-password"
          required
          helperText="Minimum 8 characters with letters and at least one number."
          error={errors.password?.message}
        >
          <Input
            id="register-password"
            type="password"
            placeholder="Minimum 8 characters"
            hasError={Boolean(errors.password)}
            {...register("password")}
          />
        </FormField>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Creating Account..." : "Register Account"}
        </Button>

        {errorMessage && (
          <p
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
            role="alert"
          >
            {errorMessage}
          </p>
        )}
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
