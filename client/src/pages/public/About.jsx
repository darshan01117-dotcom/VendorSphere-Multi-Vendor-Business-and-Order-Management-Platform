import PageHeader from "../../components/common/PageHeader.jsx";

export default function About() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="About VendorSphere"
        description="Multi-Vendor Business and Order Management Platform built progressively across 15 phases."
      />

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-card text-sm leading-relaxed text-slate-700">
        <p>
          VendorSphere enables multiple independent sellers to register businesses, verify their
          accounts, manage product stock, and fulfill vendor-specific suborders from unified
          customer checkouts.
        </p>
        <p>
          In Phase 2, the frontend establishes a responsive React + Vite + Tailwind CSS component
          library and route hierarchy. Backend Express REST APIs, MongoDB persistence, HttpOnly
          cookie authentication, multi-vendor order splitting, and Socket.IO notifications will be
          connected sequentially in Phases 4–11.
        </p>
      </div>
    </div>
  );
}
