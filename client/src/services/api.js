import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

// Kept strictly in runtime memory (never JWT, never localStorage/sessionStorage)
let memoryCsrfToken = null;

export function setCsrfToken(token) {
  memoryCsrfToken = token || null;
}

function readCsrfCookie() {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)vendorsphere_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Normalizes Axios network, timeout, HTTP 4xx/5xx, and cancellation errors
 * into a consistent frontend error shape.
 */
export function normalizeApiError(error) {
  if (axios.isCancel(error) || error?.code === "ERR_CANCELED") {
    return {
      isCanceled: true,
      status: 0,
      message: "Request was canceled.",
      errors: [],
    };
  }

  if (!error?.response) {
    const isNetworkIssue = Boolean(error?.isAxiosError || error?.request);
    return {
      isCanceled: false,
      status: 0,
      message: isNetworkIssue
        ? "Unable to reach the VendorSphere backend server. Ensure the Express server is running on port 5000."
        : error?.message || "Unexpected client request error.",
      errors: [],
    };
  }

  const { status, data } = error.response;
  const fallbackByStatus =
    status === 401
      ? "Authentication is required or your session expired."
      : status === 403
      ? "You do not have permission to perform this action."
      : status === 404
      ? "Requested API endpoint or resource was not found."
      : status >= 500
      ? "A server error occurred. Please try again shortly."
      : "Request failed.";

  return {
    isCanceled: false,
    status,
    message: data?.message || fallbackByStatus,
    errors: Array.isArray(data?.errors) ? data.errors : [],
    data: data?.data || null,
  };
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true, // Sends HttpOnly JWT session cookie automatically
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData && config.headers) {
      delete config.headers["Content-Type"];
    }

    const method = String(config.method || "get").toUpperCase();
    if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
      const csrfToken = memoryCsrfToken || readCsrfCookie();
      if (csrfToken && config.headers) {
        config.headers["X-CSRF-Token"] = csrfToken;
      }
    }

    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

let lastUnauthorizedBroadcast = 0;

api.interceptors.response.use(
  (response) => {
    const returnedCsrf = response?.data?.data?.csrfToken;
    if (returnedCsrf) {
      memoryCsrfToken = returnedCsrf;
    }
    return response;
  },
  (error) => {
    const normalized = normalizeApiError(error);

    if (
      normalized.status === 401 &&
      typeof window !== "undefined" &&
      !error?.config?.skipAuthEvent
    ) {
      const now = Date.now();
      if (now - lastUnauthorizedBroadcast > 1500) {
        lastUnauthorizedBroadcast = now;
        window.dispatchEvent(
          new CustomEvent("vendorsphere:unauthorized", { detail: normalized })
        );
      }
    }

    return Promise.reject(normalized);
  }
);

export async function checkApiHealth(signal) {
  const response = await api.get("/health", { signal });
  return response.data;
}

export { API_BASE_URL };
export default api;
