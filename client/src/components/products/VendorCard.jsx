import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Tag } from "lucide-react";
import StatusBadge from "../common/StatusBadge.jsx";
import { getInitials } from "../../utils/formatters.js";

export default function VendorCard({ vendor }) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-card transition-shadow hover:border-brand-500/50 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-950 text-sm font-bold text-white">
              {getInitials(vendor.businessName)}
            </div>
            <div>
              <h3 className="text-base font-semibold text-navy-950">{vendor.businessName}</h3>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                {vendor.category}
              </p>
            </div>
          </div>
          <StatusBadge status={vendor.approvalStatus} />
        </div>

        <p className="mt-3 text-sm text-slate-600">{vendor.description}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {vendor.location}
        </span>

        <Link
          to={`/vendors/${vendor.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          View Store
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
