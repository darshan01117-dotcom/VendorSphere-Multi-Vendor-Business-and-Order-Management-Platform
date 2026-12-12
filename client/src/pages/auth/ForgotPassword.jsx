import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { forgotPasswordSchema } from "../../schemas/auth.schema.js";

export default function ForgotPassword() {
  const { forgotPassword } = useAuth();
  const [notice, setNotice] = useState("");
  const [deliveryInfo, setDeliveryInfo] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values) {
    setNotice("");
    const res = await forgotPassword({ email: values.email });
    setNotice(res.message);
    setDeliveryInfo(res.delivery || null);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
      <h1 className="text-xl font-bold text-navy-950">Reset Password</h1>
      <p className="mt-1 text-sm text-slate-600">
        Enter your registered email to request a single-use password reset token.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <FormField
          label="Registered Email"
          htmlFor="forgot-email"
          required
          error={errors.email?.message}
        >
          <Input
            id="forgot-email"
            type="email"
            placeholder="name@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Processing Request..." : "Request Password Reset"}
        </Button>

        {notice && (
          <div
            className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
            role="status"
          >
            <p className="font-medium text-navy-900">{notice}</p>
            {deliveryInfo && deliveryInfo.delivered === false && (
              <p className="text-[11px] text-amber-800">
                Email delivery adapter mode: <code>{deliveryInfo.mode}</code> (external SMTP is not
                configured in local academic development; no email was sent).
              </p>
            )}
            <Link
              to="/reset-password"
              className="inline-block font-semibold text-brand-600 hover:underline"
            >
              Have a reset token? Complete password reset →
            </Link>
          </div>
        )}
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        Remembered your password?{" "}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
