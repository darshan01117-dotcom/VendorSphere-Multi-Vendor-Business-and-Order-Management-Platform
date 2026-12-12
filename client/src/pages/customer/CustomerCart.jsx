import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import Button from "../../components/common/Button.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { getPrimaryProductImage } from "../../utils/productImages.js";

export default function CustomerCart() {
  const {
    items,
    vendorGroups,
    unavailableItems,
    itemCount,
    subtotalPaise,
    vendorCount,
    cartLoading,
    cartError,
    mutatingCart,
    isMongoPersisted,
    refreshCart,
    updateQuantity,
    removeItem,
    clearCart,
    restoreSampleCart,
  } = useCart();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shopping Cart"
        description={
          isMongoPersisted
            ? "Persisted in MongoDB with server-calculated vendor grouping, real-time stock checks, and authoritative pricing."
            : "Guest preview mode. Sign in as a Customer to persist cart items in MongoDB."
        }
        actions={
          items.length === 0 && unavailableItems.length === 0 ? (
            !isMongoPersisted ? (
              <Button size="sm" variant="outline" onClick={restoreSampleCart}>
                Restore Sample Cart
              </Button>
            ) : null
          ) : (
            <Button
              size="sm"
              variant="outline"
              disabled={mutatingCart}
              onClick={() => setClearConfirmOpen(true)}
            >
              Clear Cart
            </Button>
          )
        }
      />

      {unavailableItems.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <h2 className="text-sm font-bold text-amber-950">
              Unavailable Items in Your Cart ({unavailableItems.length})
            </h2>
          </div>
          <p className="text-xs text-amber-900">
            These items became out of stock, inactive, or unapproved since you added them and are
            excluded from your checkout subtotal:
          </p>
          <ul className="space-y-2 pt-1">
            {unavailableItems.map((u) => (
              <li
                key={u.cartItemId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-navy-950">{u.productName}</span>{" "}
                  <span className="text-amber-700">({u.reason})</span>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={mutatingCart}
                  onClick={() => removeItem(u.cartItemId)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {cartLoading ? (
        <SkeletonLoader variant="card" count={2} />
      ) : cartError ? (
        <ErrorState
          title="Could not load cart"
          message={cartError}
          onRetry={() => refreshCart()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your shopping cart is empty"
          description="Browse approved products from independent vendors and add items to build a multi-vendor cart."
          action={
            <Link to="/products">
              <Button>Browse Marketplace</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Grouped by Vendor */}
          <div className="space-y-4 lg:col-span-2">
            {vendorGroups.map((group) => (
              <section
                key={group.vendorId}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <Link
                    to={`/vendors/${group.vendorId}`}
                    className="inline-flex items-center gap-2 text-sm font-bold text-navy-950 hover:text-brand-600"
                  >
                    <Store className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    {group.vendorName}
                  </Link>
                  <span className="text-xs font-semibold text-slate-600">
                    Vendor Subtotal:{" "}
                    <strong className="text-navy-950">
                      {formatINRFromPaise(group.subtotalPaise)}
                    </strong>
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const rowId = item.cartItemId || item.id;
                    return (
                      <div
                        key={rowId}
                        className="flex flex-col gap-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-4">
                          <Link
                            to={`/products/${item.productId || item.id}`}
                            className="shrink-0 overflow-hidden rounded-lg border border-slate-200"
                          >
                            <ProductImage
                              src={getPrimaryProductImage(item)}
                              alt={item.productName}
                              aspectClass="h-20 w-24"
                              paddingClass="p-1.5"
                            />
                          </Link>
                          <div className="min-w-0">
                            <Link
                              to={`/products/${item.productId || item.id}`}
                              className="text-sm font-semibold text-navy-950 hover:text-brand-600"
                            >
                              {item.productName}
                            </Link>
                            <p className="mt-1 text-sm font-bold text-navy-950">
                              {formatINRFromPaise(item.pricePaise)}
                              <span className="ml-2 text-xs font-normal text-slate-500">
                                ({item.stock} available)
                              </span>
                            </p>
                            {item.exceedsStock && (
                              <p className="mt-1 text-xs font-medium text-amber-700">
                                Adjusted to max available stock ({item.stock})
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <div className="inline-flex items-center rounded-lg border border-slate-300">
                            <button
                              type="button"
                              disabled={mutatingCart || item.quantity <= 1}
                              onClick={() => updateQuantity(rowId, item.quantity - 1)}
                              aria-label={`Decrease quantity of ${item.productName}`}
                              className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-3 text-sm font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              disabled={mutatingCart || item.quantity >= item.stock}
                              onClick={() => updateQuantity(rowId, item.quantity + 1)}
                              aria-label={`Increase quantity of ${item.productName}`}
                              className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <p className="min-w-[88px] text-right text-sm font-bold text-navy-950">
                            {formatINRFromPaise(item.lineTotalPaise ?? item.pricePaise * item.quantity)}
                          </p>

                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={mutatingCart}
                            onClick={() => removeItem(rowId)}
                            aria-label={`Remove ${item.productName}`}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <aside className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy-950">Cart Summary</h2>
              <StatusBadge status={isMongoPersisted ? "Active" : "Draft"} />
            </div>

            <dl className="space-y-2 border-b border-slate-100 pb-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Total Units</dt>
                <dd className="font-semibold text-navy-950">{itemCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Distinct Vendors</dt>
                <dd className="font-semibold text-navy-950">{vendorCount}</dd>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold text-navy-950">
                <dt>Grand Subtotal</dt>
                <dd>{formatINRFromPaise(subtotalPaise)}</dd>
              </div>
            </dl>

            <p className="text-xs text-slate-500">
              All unit prices, shipping, and vendor totals are verified cleanly by MongoDB backend APIs during checkout.
            </p>

            <Link to="/customer/checkout" className="block">
              <Button className="w-full">
                Proceed to Multi-Vendor Checkout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </aside>
        </div>
      )}

      <ConfirmationDialog
        isOpen={clearConfirmOpen}
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={async () => {
          await clearCart();
          setClearConfirmOpen(false);
        }}
        confirmLabel="Clear Cart"
        variant="danger"
        title="Clear Shopping Cart?"
        message="Remove all saved items from your MongoDB cart?"
      />
    </div>
  );
}
