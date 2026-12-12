import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: CheckCircle2,
    iconColor: "text-emerald-600",
  },
  error: {
    container: "border-red-200 bg-red-50 text-red-900",
    icon: AlertCircle,
    iconColor: "text-red-600",
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-950",
    icon: AlertTriangle,
    iconColor: "text-amber-600",
  },
  info: {
    container: "border-brand-100 bg-brand-50 text-navy-950",
    icon: Info,
    iconColor: "text-brand-600",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toastsRef = useRef(toasts);
  toastsRef.current = toasts;
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((timerId) => clearTimeout(timerId));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const scheduleAutoDismiss = useCallback(
    (id, duration) => {
      const prevTimer = timersRef.current.get(id);
      if (prevTimer) clearTimeout(prevTimer);

      if (duration > 0) {
        const timerId = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timerId);
      }
    },
    [dismissToast]
  );

  const showToast = useCallback(
    ({ type = "info", title = "", message = "", duration = 4500 }) => {
      if (!message) return null;

      const duplicate = toastsRef.current.find(
        (item) => item.type === type && item.message === message && item.title === title
      );
      if (duplicate) {
        scheduleAutoDismiss(duplicate.id, duration);
        return duplicate.id;
      }

      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
      scheduleAutoDismiss(id, duration);
      return id;
    },
    [scheduleAutoDismiss]
  );

  const value = useMemo(
    () => ({
      toasts,
      showToast,
      dismissToast,
      clearToasts,
      success: (message, title = "Success") => showToast({ type: "success", title, message }),
      error: (message, title = "Error") => showToast({ type: "error", title, message }),
      warning: (message, title = "Notice") => showToast({ type: "warning", title, message }),
      info: (message, title = "Info") => showToast({ type: "info", title, message }),
    }),
    [toasts, showToast, dismissToast, clearToasts]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              role={toast.type === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${style.container}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                {toast.title && <p className="text-xs font-bold">{toast.title}</p>}
                <p className="text-xs leading-relaxed">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
