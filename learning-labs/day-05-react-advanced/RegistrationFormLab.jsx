import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

// Topic 23: Forms and Validation – React Hook Form + Zod
const registrationSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export default function RegistrationFormLab() {
  const [validatedUser, setValidatedUser] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  function onSubmit(values) {
    // Never log or store plaintext passwords in production
    setValidatedUser({ fullName: values.fullName, email: values.email });
    reset();
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 23: React Hook Form + Zod Validation
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Validates full name, email format, and minimum password length using a Zod schema.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3" noValidate>
        <div>
          <label htmlFor="lab-full-name" className="block text-xs font-semibold text-slate-800">
            Full Name
          </label>
          <input
            id="lab-full-name"
            type="text"
            {...register("fullName")}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="e.g., Kavya R"
          />
          {errors.fullName && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="lab-email" className="block text-xs font-semibold text-slate-800">
            Email Address
          </label>
          <input
            id="lab-email"
            type="email"
            {...register("email")}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="kavya@example.com"
          />
          {errors.email && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="lab-password" className="block text-xs font-semibold text-slate-800">
            Password
          </label>
          <input
            id="lab-password"
            type="password"
            {...register("password")}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Minimum 8 characters"
          />
          {errors.password && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Validate Registration
        </button>
      </form>

      {validatedUser && (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          Zod schema validated: {validatedUser.fullName} ({validatedUser.email})
        </p>
      )}
    </section>
  );
}
