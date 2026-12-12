import { Link } from "react-router-dom";
import Button from "../../components/common/Button.jsx";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
        404
      </span>
      <h1 className="mt-4 text-2xl font-bold text-navy-950">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600">
        The page you requested does not exist on VendorSphere.
      </p>
      <Link to="/" className="mt-6">
        <Button>Return Home</Button>
      </Link>
    </div>
  );
}
