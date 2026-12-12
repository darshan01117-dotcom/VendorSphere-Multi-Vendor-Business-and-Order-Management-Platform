import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import PageHeader from "../../components/common/PageHeader.jsx";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { contactSchema } from "../../schemas/contact.schema.js";

export default function Contact() {
  const toast = useToast();
  const [submittedNotice, setSubmittedNotice] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", message: "" },
  });

  function onSubmit(values) {
    const msg = `Inquiry validated for "${values.name}". Live support ticket persistence connects in later backend phases.`;
    setSubmittedNotice(msg);
    toast.info(msg, "Inquiry Validated");
    reset();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Contact VendorSphere"
        description="Reach marketplace administration for vendor onboarding or customer support questions."
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-card"
        noValidate
      >
        <FormField label="Full Name" htmlFor="contact-name" required error={errors.name?.message}>
          <Input
            id="contact-name"
            placeholder="Your full name"
            hasError={Boolean(errors.name)}
            {...register("name")}
          />
        </FormField>

        <FormField
          label="Email Address"
          htmlFor="contact-email"
          required
          error={errors.email?.message}
        >
          <Input
            id="contact-email"
            type="email"
            placeholder="you@example.com"
            hasError={Boolean(errors.email)}
            {...register("email")}
          />
        </FormField>

        <FormField label="Message" htmlFor="contact-message" required error={errors.message?.message}>
          <textarea
            id="contact-message"
            rows={4}
            placeholder="How can we help? (minimum 10 characters)"
            aria-invalid={Boolean(errors.message) || undefined}
            {...register("message")}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-1 ${
              errors.message
                ? "border-red-500 focus:ring-red-500"
                : "border-slate-300 focus:border-brand-600 focus:ring-brand-600"
            }`}
          />
        </FormField>

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Preview Inquiry"}
        </Button>

        {submittedNotice && (
          <p className="rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700">
            {submittedNotice}
          </p>
        )}
      </form>
    </div>
  );
}
