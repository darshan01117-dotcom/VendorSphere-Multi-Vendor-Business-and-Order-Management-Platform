import { Navigate, Outlet, useLocation } from "react-router-dom";
import LoadingSpinner from "../components/common/LoadingSpinner.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function RoleBasedRoute({ allowedRoles = [], children }) {
  const { user, isAuthenticated, isAuthInitializing } = useAuth();
  const location = useLocation();

  if (isAuthInitializing) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <LoadingSpinner label="Checking role permissions..." size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user?.role)) {
    return (
      <Navigate
        to="/access-denied"
        state={{ requiredRoles: allowedRoles, attemptedPath: location.pathname }}
        replace
      />
    );
  }

  return children || <Outlet />;
}
