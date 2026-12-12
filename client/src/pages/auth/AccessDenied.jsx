import { Link, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import Button from "../../components/common/Button.jsx";
import { getDefaultDashboardPath, useAuth } from "../../context/AuthContext.jsx";

export default function AccessDenied() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const requiredRoles = location.state?.requiredRoles || [];
  const attemptedPath = location.state?.attemptedPath || "";

  const homeTarget = isAuthenticated && user ? getDefaultDashboardPath(user.role) : "/login";

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-rose-600">
        403 – Access Denied
      </p>
      <h1 className="mt-1 text-2xl font-bold text-navy-950">Insufficient Role Permissions</h1>
      <p className="mt-2 text-sm text-slate-600">
        {attemptedPath
          ? `Your account does not have permission to access "${attemptedPath}".`
          : "You do not have permission to open this portal."}
        {requiredRoles.length > 0 && ` Required role: ${requiredRoles.join(", ")}.`}
      </p>
      {isAuthenticated && user && (
        <p className="mt-2 text-xs text-slate-500">
          Signed in as <strong className="text-navy-900">{user.email}</strong> (role:{" "}
          <span className="capitalize font-semibold">{user.role}</span>)
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to={homeTarget}>
          <Button>{isAuthenticated ? "Go to My Dashboard" : "Sign In"}</Button>
        </Link>
        <Link to="/">
          <Button variant="outline">Back to Marketplace</Button>
        </Link>
      </div>
    </div>
  );
}
