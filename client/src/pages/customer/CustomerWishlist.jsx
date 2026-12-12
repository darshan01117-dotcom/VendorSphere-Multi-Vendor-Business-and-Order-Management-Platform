import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingCart, Store, Trash2 } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Button from "../../components/common/Button.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { wishlistService } from "../../services/wishlist.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { getPrimaryProductImage } from "../../utils/productImages.js";

export default function CustomerWishlist() {
  const { applyCartSnapshot } = useCart();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyProductId, setBusyProductId] = useState(null);

  const loadWishlist = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const res = await wishlistService.getWishlist(signal);
      setItems(res?.data?.wishlist?.items || []);
    } catch (err) {
      if (!err?.isCanceled) {
        setError(err?.message || "Failed to load saved wishlist.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadWishlist(controller.signal);
    return () => controller.abort();
  }, [loadWishlist]);

  async function handleMoveToCart(item) {
    setBusyProductId(item.id);
    try {
      const res = await wishlistService.moveToCart(item.id);
      setItems(res?.data?.wishlist?.items || []);
      if (res?.data?.cart) {
        applyCartSnapshot(res.data.cart);
      }
      toast.success(`Moved "${item.productName}" to your shopping cart.`);
    } catch (err) {
      toast.error(err?.message || "Could not move product to cart.");
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleRemove(item) {
    setBusyProductId(item.id);
    try {
      const res = await wishlistService.removeWishlistItem(item.id);
      setItems(res?.data?.wishlist?.items || []);
      toast.info(`Removed "${item.productName}" from wishlist.`);
    } catch (err) {
      toast.error(err?.message || "Could not remove wishlist item.");
    } finally {
      setBusyProductId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Wishlist"
        description="Persisted in MongoDB with live stock checks and one-click Move to Cart."
        actions={
          <Link to="/products">
            <Button size="sm" variant="outline">
              Discover Products
            </Button>
          </Link>
        }
      />

      {loading ? (
        <SkeletonLoader variant="card" count={3} />
      ) : error ? (
        <ErrorState
          title="Could not load wishlist"
          message={error}
          onRetry={() => loadWishlist()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save approved products while browsing the marketplace to track prices and move them to cart later."
          action={
            <Link to="/products">
              <Button>Explore Catalog</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((product) => (
            <article
              key={product.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card"
            >
              <Link to={`/products/${product.id}`} className="border-b border-slate-100">
                <ProductImage
                  src={getPrimaryProductImage(product)}
                  alt={product.productName}
                  aspectClass="aspect-[4/3] w-full"
                  paddingClass="p-3"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-600">{product.category}</span>
                    <StatusBadge
                      status={product.isAvailable ? product.stockState : "Unavailable"}
                    />
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-navy-950">
                    <Link to={`/products/${product.id}`} className="hover:text-brand-600">
                      {product.productName}
                    </Link>
                  </h2>
                  <Link
                    to={`/vendors/${product.vendorId}`}
                    className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand-600 hover:underline"
                  >
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    {product.vendorName}
                  </Link>
                  {!product.isAvailable && product.unavailableReason && (
                    <p className="mt-1.5 text-xs font-medium text-amber-700">
                      {product.unavailableReason}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="text-base font-bold text-navy-950">
                    {formatINRFromPaise(product.pricePaise)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      disabled={!product.isAvailable || busyProductId === product.id}
                      onClick={() => handleMoveToCart(product)}
                      aria-label={`Move ${product.productName} to cart`}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                      Move to Cart
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyProductId === product.id}
                      aria-label={`Remove ${product.productName} from wishlist`}
                      onClick={() => handleRemove(product)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
