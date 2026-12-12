import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { authService } from "../services/auth.service.js";
import { useToast } from "./ToastContext.jsx";

const AuthContext = createContext(null);

export function getDefaultDashboardPath(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "vendor") return "/vendor/dashboard";
  return "/customer/dashboard";
}

/**
 * Phase 6 AuthContext integrated with real HttpOnly JWT cookie sessions.
 * Never reads JWT cookies or stores tokens in localStorage or sessionStorage.
 */
export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [isAuthInitializing, setIsAuthInitializing] = useState(true);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  const abortRef = useRef(null);
  const isMountedRef = useRef(true);

  const checkAuthStatus = useCallback(async ({ silent = false } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!silent) {
      setIsAuthLoading(true);
    }
    setAuthError(null);

    try {
      await authService.getCsrfToken(controller.signal).catch(() => null);
      const response = await authService.getCurrentUser(controller.signal);
      if (isMountedRef.current) {
        setUser(response?.data?.user || null);
        setVendorProfile(response?.data?.vendorProfile || null);
      }
      return response;
    } catch (error) {
      if (!error?.isCanceled && isMountedRef.current) {
        setUser(null);
        setVendorProfile(null);
        if (error?.status && error.status !== 401) {
          setAuthError(error?.message || "Unable to verify session.");
        }
      }
      return null;
    } finally {
      if (isMountedRef.current) {
        setIsAuthInitializing(false);
        if (!silent) {
          setIsAuthLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    checkAuthStatus({ silent: true });

    const handleUnauthorized = () => {
      if (isMountedRef.current) {
        setUser(null);
        setVendorProfile(null);
        setAuthError("Your session has expired. Please sign in again.");
      }
    };

    window.addEventListener("vendorsphere:unauthorized", handleUnauthorized);
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
      window.removeEventListener("vendorsphere:unauthorized", handleUnauthorized);
    };
  }, [checkAuthStatus]);

  const login = useCallback(
    async ({ email, password }) => {
      setIsAuthLoading(true);
      setAuthError(null);
      try {
        const res = await authService.login({ email, password });
        const nextUser = res?.data?.user || null;
        const nextVendor = res?.data?.vendorProfile || null;
        if (isMountedRef.current) {
          setUser(nextUser);
          setVendorProfile(nextVendor);
        }
        toast.success(`Welcome back, ${nextUser?.name || "User"}!`);
        return { ok: true, user: nextUser, vendorProfile: nextVendor };
      } catch (error) {
        const message = error?.message || "Sign in failed.";
        if (isMountedRef.current) {
          setAuthError(message);
        }
        toast.error(message, "Sign In Failed");
        return { ok: false, message, errors: error?.errors || [] };
      } finally {
        if (isMountedRef.current) {
          setIsAuthLoading(false);
        }
      }
    },
    [toast]
  );

  const registerAccount = useCallback(
    async (payload) => {
      setIsAuthLoading(true);
      setAuthError(null);
      try {
        const cleanPayload = {
          name: payload.name,
          email: payload.email,
          accountType: payload.accountType,
          password: payload.password,
          ...(payload.accountType === "vendor" && payload.businessName?.trim()
            ? { businessName: payload.businessName.trim() }
            : {}),
          ...(payload.accountType === "vendor" && payload.businessCategory?.trim()
            ? { businessCategory: payload.businessCategory.trim() }
            : {}),
        };
        const res = await authService.register(cleanPayload);
        const nextUser = res?.data?.user || null;
        const nextVendor = res?.data?.vendorProfile || null;
        if (isMountedRef.current) {
          setUser(nextUser);
          setVendorProfile(nextVendor);
        }
        toast.success(
          nextUser?.role === "vendor"
            ? "Vendor account registered! Business profile is Pending verification."
            : "Account created successfully!"
        );
        return { ok: true, user: nextUser, vendorProfile: nextVendor };
      } catch (error) {
        const message = error?.message || "Registration failed.";
        if (isMountedRef.current) {
          setAuthError(message);
        }
        toast.error(message, "Registration Failed");
        return { ok: false, message, errors: error?.errors || [] };
      } finally {
        if (isMountedRef.current) {
          setIsAuthLoading(false);
        }
      }
    },
    [toast]
  );

  const forgotPassword = useCallback(
    async ({ email }) => {
      setIsAuthLoading(true);
      setAuthError(null);
      try {
        const res = await authService.forgotPassword({ email });
        const message = res?.message || "Reset instructions prepared if account exists.";
        toast.info(message, "Password Reset Requested");
        return { ok: true, message, delivery: res?.data?.delivery };
      } catch (error) {
        const message = error?.message || "Unable to process password reset request.";
        if (isMountedRef.current) {
          setAuthError(message);
        }
        toast.error(message, "Request Failed");
        return { ok: false, message };
      } finally {
        if (isMountedRef.current) {
          setIsAuthLoading(false);
        }
      }
    },
    [toast]
  );

  const resetPassword = useCallback(
    async ({ token, password }) => {
      setIsAuthLoading(true);
      setAuthError(null);
      try {
        const res = await authService.resetPassword({ token, password });
        toast.success(res?.message || "Password updated successfully.");
        return { ok: true, message: res?.message };
      } catch (error) {
        const message = error?.message || "Invalid or expired reset token.";
        if (isMountedRef.current) {
          setAuthError(message);
        }
        toast.error(message, "Reset Failed");
        return { ok: false, message };
      } finally {
        if (isMountedRef.current) {
          setIsAuthLoading(false);
        }
      }
    },
    [toast]
  );

  const logout = useCallback(async () => {
    setIsAuthLoading(true);
    try {
      await authService.logout();
    } catch {
      // Clear frontend session state cleanly even if network drops
    } finally {
      if (isMountedRef.current) {
        setUser(null);
        setVendorProfile(null);
        setAuthError(null);
        setIsAuthLoading(false);
      }
      toast.info("Signed out cleanly.");
    }
  }, [toast]);

  const value = useMemo(
    () => ({
      user,
      vendorProfile,
      isAuthenticated: Boolean(user),
      isAuthInitializing,
      isAuthLoading,
      authError,
      checkAuthStatus,
      login,
      registerAccount,
      forgotPassword,
      resetPassword,
      logout,
    }),
    [
      user,
      vendorProfile,
      isAuthInitializing,
      isAuthLoading,
      authError,
      checkAuthStatus,
      login,
      registerAccount,
      forgotPassword,
      resetPassword,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
