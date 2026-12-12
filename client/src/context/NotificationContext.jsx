import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { notificationService } from "../services/notification.service.js";
import { socketService } from "../services/socketService.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [socketConnected, setSocketConnected] = useState(false);

  const seenIdsRef = useRef(new Set());

  const fetchNotifications = useCallback(
    async ({ page = 1, append = false, unread = unreadOnly, signal } = {}) => {
      if (!isAuthenticated) return;
      setLoading(true);
      setError("");
      try {
        const params = { page, limit: 10 };
        if (unread) params.unreadOnly = "true";

        const res = await notificationService.getNotifications(params, signal);
        const list = res?.data?.notifications || [];
        setUnreadCount(res?.data?.unreadCount ?? 0);
        setPagination(res?.data?.pagination || { page: 1, totalPages: 1, total: list.length });

        if (append) {
          setNotifications((prev) => {
            const next = [...prev];
            for (const item of list) {
              if (!seenIdsRef.current.has(item._id)) {
                seenIdsRef.current.add(item._id);
                next.push(item);
              }
            }
            return next;
          });
        } else {
          seenIdsRef.current = new Set(list.map((n) => n._id));
          setNotifications(list);
        }
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Failed to load notifications.");
        }
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, unreadOnly]
  );

  useEffect(() => {
    if (!isAuthenticated || !user?._id) {
      socketService.disconnect();
      setSocketConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      seenIdsRef.current = new Set();
      return undefined;
    }

    const controller = new AbortController();
    fetchNotifications({ page: 1, signal: controller.signal });

    const socket = socketService.connect();

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleNewNotification = (payload) => {
      const note = payload?.notification;
      if (!note?._id) return;

      if (typeof payload.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      } else if (!note.isRead) {
        setUnreadCount((prev) => prev + 1);
      }

      if (!seenIdsRef.current.has(note._id)) {
        seenIdsRef.current.add(note._id);
        setNotifications((prev) => [note, ...prev]);
        toast.info(note.message, note.title);
      }
    };

    const handleRead = (payload) => {
      const id = payload?.notificationId;
      if (!id) return;
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      if (typeof payload.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      }
    };

    const handleReadAll = () => {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    };

    const handleUnauthorized = () => {
      socketService.disconnect();
      setSocketConnected(false);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("notification:new", handleNewNotification);
    socket.on("notification:read", handleRead);
    socket.on("notification:read-all", handleReadAll);
    window.addEventListener("vendorsphere:unauthorized", handleUnauthorized);

    if (socket.connected) setSocketConnected(true);

    return () => {
      controller.abort();
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("notification:new", handleNewNotification);
      socket.off("notification:read", handleRead);
      socket.off("notification:read-all", handleReadAll);
      window.removeEventListener("vendorsphere:unauthorized", handleUnauthorized);
    };
  }, [isAuthenticated, user?._id, fetchNotifications, toast]);

  const markAsRead = useCallback(async (notificationId) => {
    try {
      const res = await notificationService.markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
      );
      if (typeof res?.data?.unreadCount === "number") {
        setUnreadCount(res.data.unreadCount);
      } else {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Quietly handle transient read errors
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Quietly handle transient errors
    }
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      pagination,
      unreadOnly,
      setUnreadOnly,
      loading,
      error,
      socketConnected,
      refreshNotifications: () => fetchNotifications({ page: 1 }),
      loadMore: () =>
        pagination.page < pagination.totalPages
          ? fetchNotifications({ page: pagination.page + 1, append: true })
          : null,
      markAsRead,
      markAllAsRead,
    }),
    [
      notifications,
      unreadCount,
      pagination,
      unreadOnly,
      loading,
      error,
      socketConnected,
      fetchNotifications,
      markAsRead,
      markAllAsRead,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
  );
}

export function useNotificationContext() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotificationContext must be used inside NotificationProvider.");
  }
  return ctx;
}
