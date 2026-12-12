import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cartService } from "../services/cart.service.js";
import { PREVIEW_CART_ITEMS, PREVIEW_PRODUCTS } from "../utils/samplePreviewData.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const CartContext = createContext(null);

function groupPreviewItemsByVendor(items) {
  const map = new Map();
  items.forEach((item) => {
    const vId = String(item.vendorId || "");
    const existing = map.get(vId) || {
      vendorId: vId,
      vendorName: item.vendorName || "Verified Seller",
      vendorSlug: item.vendorSlug || "",
      items: [],
      itemCount: 0,
      subtotalPaise: 0,
      subtotalRupees: 0,
    };
    const lineTotal = Number(item.pricePaise || 0) * item.quantity;
    existing.items.push({
      ...item,
      cartItemId: item.id,
      productId: item.id,
      effectiveQuantity: item.quantity,
      lineTotalPaise: lineTotal,
    });
    existing.itemCount += item.quantity;
    existing.subtotalPaise += lineTotal;
    existing.subtotalRupees = Number((existing.subtotalPaise / 100).toFixed(2));
    map.set(vId, existing);
  });
  return Array.from(map.values());
}

function normalizeServerCartItem(raw) {
  return {
    ...raw,
    id: String(raw.productId || raw.cartItemId || ""),
    cartItemId: String(raw.cartItemId || raw._id || raw.productId || ""),
    productId: String(raw.productId || ""),
    vendorId: String(raw.vendorId || ""),
    images:
      Array.isArray(raw.images) && raw.images.length > 0
        ? raw.images
        : raw.primaryImage
        ? [raw.primaryImage]
        : [],
  };
}

/**
 * Phase 9 CartContext synchronizes authenticated customer carts with MongoDB
 * via /api/v1/cart, while maintaining safe in-memory preview for logged-out browsing.
 */
export function CartProvider({ children }) {
  const toast = useToast();
  const { user, isAuthenticated, isAuthInitializing } = useAuth();
  const isCustomer = Boolean(isAuthenticated && user?.role === "customer");

  // MongoDB cart state for signed-in Customers
  const [serverCart, setServerCart] = useState(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState("");
  const [mutatingCart, setMutatingCart] = useState(false);

  // Guest in-memory fallback cart (never persisted for authenticated customers)
  const [guestCartRows, setGuestCartRows] = useState(PREVIEW_CART_ITEMS);
  const guestRowsRef = useRef(guestCartRows);
  guestRowsRef.current = guestCartRows;

  const abortRef = useRef(null);

  const applyCartSnapshot = useCallback((nextServerCart) => {
    setServerCart(nextServerCart || null);
    setCartError("");
  }, []);

  const refreshCart = useCallback(
    async ({ silent = false } = {}) => {
      if (!isCustomer) {
        setServerCart(null);
        setCartError("");
        return null;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!silent) setCartLoading(true);
      setCartError("");
      try {
        const res = await cartService.getCart(controller.signal);
        const nextCart = res?.data?.cart || null;
        setServerCart(nextCart);
        return nextCart;
      } catch (err) {
        if (!err?.isCanceled) {
          setCartError(err?.message || "Unable to load your shopping cart.");
        }
        return null;
      } finally {
        if (!silent) setCartLoading(false);
      }
    },
    [isCustomer]
  );

  useEffect(() => {
    if (isAuthInitializing) return undefined;
    if (isCustomer) {
      refreshCart();
    } else {
      abortRef.current?.abort();
      setServerCart(null);
      setCartError("");
      setCartLoading(false);
    }
    return () => abortRef.current?.abort();
  }, [isAuthInitializing, isCustomer, user?._id, refreshCart]);

  const guestHydratedItems = useMemo(() => {
    return guestCartRows
      .map((row) => {
        const product = row.product || PREVIEW_PRODUCTS.find((p) => p.id === row.productId);
        if (!product) return null;
        return {
          ...product,
          cartItemId: product.id,
          productId: product.id,
          quantity: row.quantity,
          effectiveQuantity: row.quantity,
          lineTotalPaise: Number(product.pricePaise || 0) * row.quantity,
        };
      })
      .filter(Boolean);
  }, [guestCartRows]);

  const items = useMemo(() => {
    if (isCustomer) {
      return (serverCart?.items || []).map(normalizeServerCartItem);
    }
    return guestHydratedItems;
  }, [isCustomer, serverCart, guestHydratedItems]);

  const vendorGroups = useMemo(() => {
    if (isCustomer) {
      return (serverCart?.vendorGroups || []).map((group) => ({
        ...group,
        items: (group.items || []).map(normalizeServerCartItem),
      }));
    }
    return groupPreviewItemsByVendor(guestHydratedItems);
  }, [isCustomer, serverCart, guestHydratedItems]);

  const unavailableItems = useMemo(() => {
    if (isCustomer) {
      return serverCart?.unavailableItems || [];
    }
    return [];
  }, [isCustomer, serverCart]);

  const itemCount = useMemo(() => {
    if (isCustomer) return serverCart?.summary?.itemCount ?? 0;
    return guestHydratedItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [isCustomer, serverCart, guestHydratedItems]);

  const subtotalPaise = useMemo(() => {
    if (isCustomer) return serverCart?.summary?.subtotalPaise ?? 0;
    return guestHydratedItems.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0);
  }, [isCustomer, serverCart, guestHydratedItems]);

  const vendorCount = useMemo(() => {
    if (isCustomer) return serverCart?.summary?.vendorCount ?? 0;
    return new Set(guestHydratedItems.map((item) => item.vendorId)).size;
  }, [isCustomer, serverCart, guestHydratedItems]);

  const addItem = useCallback(
    async (product, quantity = 1) => {
      if (!product || (!product.id && !product._id)) {
        toast.error("Unavailable product cannot be added to cart.");
        return false;
      }

      const productId = String(product.id || product._id);
      const parsedQty = Number(quantity);
      if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        toast.error("Quantity must be a whole number of at least 1.");
        return false;
      }

      if (!product.stock || product.stock <= 0) {
        toast.warning(`"${product.productName}" is currently out of stock.`);
        return false;
      }

      if (isAuthenticated && user?.role !== "customer") {
        toast.warning("Switch to a Customer account to add items to a shopping cart.");
        return false;
      }

      if (isCustomer) {
        setMutatingCart(true);
        try {
          const res = await cartService.addCartItem({ productId, quantity: parsedQty });
          setServerCart(res?.data?.cart || null);
          toast.success(
            `Added ${parsedQty} × "${product.productName}" to your cart.`,
            "Saved to MongoDB Cart"
          );
          return true;
        } catch (err) {
          toast.error(err?.message || "Unable to add product to cart.");
          return false;
        } finally {
          setMutatingCart(false);
        }
      }

      // Logged-out guest preview cart
      const existing = guestRowsRef.current.find((row) => row.productId === productId);
      const targetQty = (existing?.quantity || 0) + parsedQty;
      if (targetQty > product.stock) {
        toast.warning(`Only ${product.stock} unit(s) available for "${product.productName}".`);
        return false;
      }

      setGuestCartRows((prev) => {
        const found = prev.find((row) => row.productId === productId);
        if (found) {
          return prev.map((row) =>
            row.productId === productId ? { ...row, product, quantity: targetQty } : row
          );
        }
        return [...prev, { productId, quantity: targetQty, product }];
      });

      toast.info(
        `Added ${parsedQty} × "${product.productName}" to preview cart. Sign in as Customer to persist across sessions.`,
        "Guest Preview Cart"
      );
      return true;
    },
    [isAuthenticated, isCustomer, user?.role, toast]
  );

  const updateQuantity = useCallback(
    async (itemIdOrProductId, nextQuantity) => {
      const parsedQty = Number(nextQuantity);
      if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        toast.error("Minimum quantity is 1. Use Remove to delete the item.");
        return false;
      }

      if (isCustomer) {
        setMutatingCart(true);
        try {
          const res = await cartService.updateCartItem(itemIdOrProductId, {
            quantity: parsedQty,
          });
          setServerCart(res?.data?.cart || null);
          return true;
        } catch (err) {
          toast.error(err?.message || "Unable to update cart quantity.");
          await refreshCart({ silent: true });
          return false;
        } finally {
          setMutatingCart(false);
        }
      }

      const existingRow = guestRowsRef.current.find((row) => row.productId === itemIdOrProductId);
      const product =
        existingRow?.product || PREVIEW_PRODUCTS.find((p) => p.id === itemIdOrProductId);
      if (!product) {
        toast.error("Product information is unavailable.");
        return false;
      }
      if (parsedQty > product.stock) {
        toast.warning(`Only ${product.stock} unit(s) of "${product.productName}" in stock.`);
        return false;
      }

      setGuestCartRows((prev) =>
        prev.map((row) =>
          row.productId === itemIdOrProductId ? { ...row, quantity: parsedQty } : row
        )
      );
      return true;
    },
    [isCustomer, toast, refreshCart]
  );

  const removeItem = useCallback(
    async (itemIdOrProductId) => {
      if (isCustomer) {
        setMutatingCart(true);
        try {
          const res = await cartService.removeCartItem(itemIdOrProductId);
          setServerCart(res?.data?.cart || null);
          toast.info("Removed item from cart.");
          return true;
        } catch (err) {
          toast.error(err?.message || "Unable to remove item from cart.");
          return false;
        } finally {
          setMutatingCart(false);
        }
      }

      const existingRow = guestRowsRef.current.find((row) => row.productId === itemIdOrProductId);
      const product =
        existingRow?.product || PREVIEW_PRODUCTS.find((p) => p.id === itemIdOrProductId);
      setGuestCartRows((prev) => prev.filter((row) => row.productId !== itemIdOrProductId));
      toast.info(`Removed "${product?.productName || "item"}" from preview cart.`);
      return true;
    },
    [isCustomer, toast]
  );

  const clearCart = useCallback(async () => {
    if (isCustomer) {
      setMutatingCart(true);
      try {
        const res = await cartService.clearCart();
        setServerCart(res?.data?.cart || null);
        toast.info("Cleared your shopping cart.");
        return true;
      } catch (err) {
        toast.error(err?.message || "Unable to clear cart.");
        return false;
      } finally {
        setMutatingCart(false);
      }
    }

    setGuestCartRows([]);
    toast.info("Cleared preview cart.");
    return true;
  }, [isCustomer, toast]);

  const restoreSampleCart = useCallback(() => {
    if (!isCustomer) {
      setGuestCartRows(PREVIEW_CART_ITEMS);
      toast.success("Restored sample multi-vendor cart items.");
    }
  }, [isCustomer, toast]);

  const value = useMemo(
    () => ({
      items,
      vendorGroups,
      unavailableItems,
      summary: serverCart?.summary || {
        itemCount,
        distinctItems: items.length,
        vendorCount,
        subtotalPaise,
        subtotalRupees: Number((subtotalPaise / 100).toFixed(2)),
        hasUnavailableItems: false,
        hasStockWarnings: false,
      },
      itemCount,
      subtotalPaise,
      vendorCount,
      cartLoading,
      cartError,
      mutatingCart,
      persistenceMode: isCustomer ? "mongodb" : "memory-preview",
      isMongoPersisted: isCustomer,
      refreshCart,
      applyCartSnapshot,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      restoreSampleCart,
    }),
    [
      items,
      vendorGroups,
      unavailableItems,
      serverCart?.summary,
      itemCount,
      subtotalPaise,
      vendorCount,
      cartLoading,
      cartError,
      mutatingCart,
      isCustomer,
      refreshCart,
      applyCartSnapshot,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      restoreSampleCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
