import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { getDefaultDashboardPath, useAuth } from "../../context/AuthContext.jsx";
import { loginSchema } from "../../schemas/auth.schema.js";

export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values) {
    setErrorMessage("");
    const res = await login({ email: values.email, password: values.password });
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }

    const requestedFrom = location.state?.from?.pathname;
    const rolePrefix = `/${res.user?.role || "customer"}`;
    const destination =
      requestedFrom && requestedFrom.startsWith(rolePrefix)
        ? requestedFrom
        : getDefaultDashboardPath(res.user?.role);

    navigate(destination, { replace: true });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card">
      <h1 className="text-xl font-bold text-navy-950">Sign In to VendorSphere</h1>
      <p className="mt-1 text-sm text-slate-600">
        Access your customer, vendor, or administrator workspace.
      </p>

      {isAuthenticated && user && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          <span>Signed in as {user.name} ({user.role})</span>
          <Link
            to={getDefaultDashboardPath(user.role)}
            className="font-semibold underline hover:text-emerald-950"
          >
            Open Dashboard
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <FormField
          label="Email Address"
          htmlFor="login-email"
          required
          error={errors.email?.message}
        >
          <Input
            id="login-email"
            type="email"
            placeholder="name@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          required
          error={errors.password?.message}
        >
          <Input
            id="login-password"
            type="password"
            placeholder="Enter password"
            hasError={Boolean(errors.password)}
            {...register("password")}
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link to="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Signing In..." : "Sign In"}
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
        New to VendorSphere?{" "}
        <Link to="/register" className="font-semibold text-brand-600 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
