import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CreditCard,
  MapPin,
  ShieldCheck,
  Split,
  Store,
  Tag,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import Button from "../../components/common/Button.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { addressService } from "../../services/address.service.js";
import { orderService } from "../../services/order.service.js";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { getPrimaryProductImage } from "../../utils/productImages.js";

const PAYMENT_OPTIONS = [
  {
    id: "upi_success",
    paymentMethod: "simulated_upi",
    paymentOutcome: "success",
    title: "Simulated UPI (Instant Success)",
    description: "Simulates an immediate successful UPI authorization for academic checkout testing.",
  },
  {
    id: "card_success",
    paymentMethod: "simulated_card",
    paymentOutcome: "success",
    title: "Simulated Test Card (Success)",
    description: "Simulates a paid card transaction. Never enter real card numbers, CVVs, or PINs.",
  },
  {
    id: "cod_pending",
    paymentMethod: "cash_on_delivery",
    paymentOutcome: "success",
    title: "Cash on Delivery (Simulated Pending)",
    description: "Places order cleanly with Payment Status: Pending until vendor suborders deliver.",
  },
  {
    id: "card_fail",
    paymentMethod: "simulated_card",
    paymentOutcome: "failure",
    title: "Simulate Payment Failure (Decline Test)",
    description: "Tests declined payment recording without deducting stock or clearing your cart.",
  },
];

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `chk-${crypto.randomUUID()}`;
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CustomerCheckout() {
  const navigate = useNavigate();
  const { vendorGroups, unavailableItems, subtotalPaise, itemCount, refreshCart } = useCart();
  const toast = useToast();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [selectedPayOptionId, setSelectedPayOptionId] = useState("upi_success");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Stable key per cart state to block accidental duplicate submissions on rapid clicks
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  useEffect(() => {
    idempotencyKeyRef.current = createIdempotencyKey();
  }, [itemCount, subtotalPaise, selectedPayOptionId, couponCode]);

  useEffect(() => {
    const controller = new AbortController();
    addressService
      .getAddresses(controller.signal)
      .then((res) => {
        const list = res?.data?.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const selectedPayOption = useMemo(
    () => PAYMENT_OPTIONS.find((opt) => opt.id === selectedPayOptionId) || PAYMENT_OPTIONS[0],
    [selectedPayOptionId]
  );

  // Mirrors backend integer shipping rule (free at ₹1,000+ / 100,000 paise, else ₹49)
  const estShippingPaise = subtotalPaise === 0 ? 0 : subtotalPaise >= 100000 ? 0 : 4900;
  const estTotalPaise = subtotalPaise + estShippingPaise;

  async function handlePlaceOrder() {
    setCheckoutError("");
    if (!selectedAddressId) {
      toast.error("Select or add a delivery address before placing your order.");
      return;
    }
    if (unavailableItems.length > 0) {
      toast.warning("Remove unavailable/out-of-stock items from your cart before checking out.");
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await orderService.checkout({
        addressId: selectedAddressId,
        ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
        paymentMethod: selectedPayOption.paymentMethod,
        paymentOutcome: selectedPayOption.paymentOutcome,
        simulationHint: selectedPayOption.title,
        idempotencyKey: idempotencyKeyRef.current,
      });

      const order = res?.data?.order;
      const payment = res?.data?.payment;
      await refreshCart({ silent: true });

      toast.success(
        `Order ${order?.orderNumber || ""} placed across ${order?.subOrders?.length || vendorGroups.length} vendor sub-order(s).`,
        "Multi-Vendor Order Placed"
      );

      navigate(`/customer/orders/${order._id}/confirmation`, {
        state: { order, payment, justPlaced: true },
      });
    } catch (err) {
      if (err?.status === 402 && err?.data?.order) {
        toast.error(err?.message || "Simulated payment failed. Stock was not deducted.");
        navigate(`/customer/orders/${err.data.order._id}/confirmation`, {
          state: { order: err.data.order, payment: err.data.payment, justPlaced: true },
        });
        return;
      }
      setCheckoutError(err?.message || "Checkout failed. Please review your cart and try again.");
      toast.error(err?.message || "Checkout could not be completed.");
      idempotencyKeyRef.current = createIdempotencyKey();
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Multi-Vendor Checkout"
        description="Complete single checkout across multiple verified vendors. Backend calculates authoritative totals, creates 1 parent Order + N VendorOrders, and runs simulated payments."
        actions={
          <Link to="/customer/cart">
            <Button size="sm" variant="outline">
              Back to Cart
            </Button>
          </Link>
        }
      />

      {unavailableItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              Your cart contains {unavailableItems.length} unavailable/out-of-stock item(s). Remove
              them on the Cart page before placing an order.
            </span>
          </div>
          <Link to="/customer/cart" className="font-semibold text-brand-700 underline">
            Review Cart →
          </Link>
        </div>
      )}

      {vendorGroups.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Add approved products to your MongoDB cart before checking out."
          action={
            <Link to="/products">
              <Button>Browse Marketplace</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            {/* Step 1: Delivery Address Selector */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-navy-950">1. Delivery Address</h2>
                </div>
                <Link
                  to="/customer/profile"
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Add / Edit Addresses →
                </Link>
              </div>

              {addresses.length === 0 ? (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  No delivery address found.{" "}
                  <Link to="/customer/profile" className="font-bold underline">
                    Save a delivery address under Profile
                  </Link>{" "}
                  before placing your order.
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <label
                      key={addr._id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs transition-colors ${
                        selectedAddressId === addr._id
                          ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="checkoutAddress"
                        value={addr._id}
                        checked={selectedAddressId === addr._id}
                        onChange={() => setSelectedAddressId(addr._id)}
                        className="mt-0.5 text-brand-600"
                      />
                      <div>
                        <p className="font-semibold text-navy-950">
                          {addr.fullName} ({addr.label})
                          {addr.isDefault && (
                            <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-800">
                              Default
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-slate-600">
                          {addr.addressLine}
                          {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                        </p>
                        <p className="text-slate-600">
                          {addr.city}, {addr.state} - {addr.postalCode}
                        </p>
                        <p className="text-slate-500">Phone: {addr.phone}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </section>

            {/* Step 2: Vendor Suborder Grouping */}
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
                2. Multi-Vendor Sub-Order Split ({vendorGroups.length} vendor
                {vendorGroups.length === 1 ? "" : "s"})
              </h2>
              {vendorGroups.map((group, idx) => (
                <div
                  key={group.vendorId}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-brand-600" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-navy-950">
                        Sub-Order #{idx + 1}: {group.vendorName}
                      </h3>
                    </div>
                    <StatusBadge status="Pending" />
                  </div>

                  <ul className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <li
                        key={item.cartItemId || item.id}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={getPrimaryProductImage(item)}
                            alt={item.productName}
                            aspectClass="h-14 w-16 shrink-0"
                            paddingClass="p-1"
                            containerClassName="rounded-lg border border-slate-200"
                          />
                          <div>
                            <p className="text-sm font-semibold text-navy-950">
                              {item.productName}
                            </p>
                            <p className="text-xs text-slate-500">
                              Qty: {item.effectiveQuantity ?? item.quantity} &times;{" "}
                              {formatINRFromPaise(item.pricePaise)}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-navy-950">
                          {formatINRFromPaise(
                            item.lineTotalPaise ?? item.pricePaise * item.quantity
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-2 flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-navy-950">
                    <span>Vendor Subtotal ({group.itemCount} units)</span>
                    <span>{formatINRFromPaise(group.subtotalPaise)}</span>
                  </div>
                </div>
              ))}
            </section>

            {/* Step 3: Simulated Payment Selection */}
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-navy-950">
                    3. Simulated Payment Method (Academic Only)
                  </h2>
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  SIMULATED
                </span>
              </div>

              <p className="text-xs text-slate-500">
                No real payment gateway is connected and no real money is transferred. Never enter
                real card numbers, CVVs, or banking PINs.
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PAYMENT_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                      selectedPayOptionId === opt.id
                        ? "border-brand-600 bg-brand-50/50 ring-1 ring-brand-600"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="simulatedPayment"
                      value={opt.id}
                      checked={selectedPayOptionId === opt.id}
                      onChange={() => setSelectedPayOptionId(opt.id)}
                      className="mt-0.5 text-brand-600"
                    />
                    <div>
                      <p className="font-bold text-navy-950">{opt.title}</p>
                      <p className="mt-0.5 text-slate-600">{opt.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Order Summary Sidebar */}
          <aside className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center gap-2 text-brand-600">
              <Split className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-base font-bold text-navy-950">Order Summary</h2>
            </div>

            <div>
              <label
                htmlFor="checkout-coupon"
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600"
              >
                <Tag className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                Promo Coupon Code (Optional)
              </label>
              <input
                id="checkout-coupon"
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="e.g., WELCOME10"
                className="min-h-[38px] w-full rounded-lg border border-slate-300 px-3 font-mono text-xs uppercase text-navy-950"
              />
            </div>

            <dl className="space-y-2 border-b border-slate-100 pb-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Items Subtotal</dt>
                <dd className="font-semibold text-navy-950">
                  {formatINRFromPaise(subtotalPaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Shipping (Free ≥ ₹1,000)</dt>
                <dd className="font-semibold text-navy-950">
                  {estShippingPaise === 0 ? "FREE" : formatINRFromPaise(estShippingPaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Vendor Sub-Orders</dt>
                <dd className="font-semibold text-navy-950">{vendorGroups.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Payment Mode</dt>
                <dd className="font-semibold text-amber-700">Simulated</dd>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold text-navy-950">
                <dt>Estimated Total</dt>
                <dd>{formatINRFromPaise(estTotalPaise)}</dd>
              </div>
            </dl>

            <p className="text-[11px] text-slate-500">
              Coupon discounts and final total are validated and calculated authoritatively on the
              backend in whole integer paise.
            </p>

            {checkoutError && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {checkoutError}
              </p>
            )}

            <Button
              className="w-full"
              size="lg"
              disabled={placingOrder || !selectedAddressId || unavailableItems.length > 0}
              onClick={handlePlaceOrder}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {placingOrder ? "Processing Multi-Vendor Order..." : "Place Order"}
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
