import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { resetPasswordSchema } from "../../schemas/auth.schema.js";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [statusNotice, setStatusNotice] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: initialToken, password: "", confirmPassword: "" },
  });

  async function onSubmit(values) {
    setStatusNotice(null);
    const res = await resetPassword({ token: values.token, password: values.password });
    if (!res.ok) {
      setStatusNotice({ ok: false, text: res.message });
      return;
    }
    setStatusNotice({ ok: true, text: res.message });
    setTimeout(() => navigate("/login", { replace: true }), 1200);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
      <h1 className="text-xl font-bold text-navy-950">Complete Password Reset</h1>
      <p className="mt-1 text-sm text-slate-600">
        Enter your single-use reset token and choose a new password.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <FormField
          label="Reset Token"
          htmlFor="reset-token"
          required
          error={errors.token?.message}
        >
          <Input
            id="reset-token"
            placeholder="Paste reset token"
            hasError={Boolean(errors.token)}
            {...register("token")}
          />
        </FormField>

        <FormField
          label="New Password"
          htmlFor="reset-password"
          required
          helperText="Minimum 8 characters with letters and at least one number."
          error={errors.password?.message}
        >
          <Input
            id="reset-password"
            type="password"
            placeholder="New password"
            hasError={Boolean(errors.password)}
            {...register("password")}
          />
        </FormField>

        <FormField
          label="Confirm Password"
          htmlFor="reset-confirm-password"
          required
          error={errors.confirmPassword?.message}
        >
          <Input
            id="reset-confirm-password"
            type="password"
            placeholder="Re-enter new password"
            hasError={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
        </FormField>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Updating Password..." : "Reset Password"}
        </Button>

        {statusNotice && (
          <p
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              statusNotice.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
            role="status"
          >
            {statusNotice.text}
          </p>
        )}
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
