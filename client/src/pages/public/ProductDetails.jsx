import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Heart,
  MessageSquare,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Trash2,
} from "lucide-react";
import Button from "../../components/common/Button.jsx";
import ProductImage from "../../components/common/ProductImage.jsx";
import ProductCard from "../../components/products/ProductCard.jsx";
import StatusBadge from "../../components/common/StatusBadge.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import FormField from "../../components/common/FormField.jsx";
import ConfirmationDialog from "../../components/common/ConfirmationDialog.jsx";
import SkeletonLoader from "../../components/common/SkeletonLoader.jsx";
import ErrorState from "../../components/common/ErrorState.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { productService } from "../../services/product.service.js";
import { wishlistService } from "../../services/wishlist.service.js";
import { reviewService } from "../../services/review.service.js";
import { reviewFormSchema } from "../../schemas/review.schema.js";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { normalizeProduct } from "../../utils/normalizers.js";
import { getProductImageGallery } from "../../utils/productImages.js";

function StarRow({ rating = 0, size = "h-4 w-4" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "text-slate-300"
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const isCustomer = Boolean(isAuthenticated && user?.role === "customer");

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(null);

  // Wishlist state
  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, reviewCount: 0 });
  const [ratingBreakdown, setRatingBreakdown] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewPagination, setReviewPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [editingReview, setEditingReview] = useState(null);
  const [deletingReviewTarget, setDeletingReviewTarget] = useState(null);
  const [savingReview, setSavingReview] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);

  const reviewForm = useForm({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: { rating: 5, title: "", comment: "" },
  });

  const loadProduct = useCallback(
    async (signal) => {
      setLoading(true);
      setError("");
      try {
        const res = await productService.getProductById(id, signal);
        const normalized = normalizeProduct(res?.data?.product);
        const related = (res?.data?.relatedProducts || [])
          .map(normalizeProduct)
          .filter(Boolean);
        setProduct(normalized);
        setRelatedProducts(related);
        setReviewStats({
          averageRating: normalized?.rating || 0,
          reviewCount: normalized?.reviewCount || 0,
        });
        const gallery = getProductImageGallery(normalized);
        setSelectedImage(gallery[0] || null);
      } catch (err) {
        if (!err?.isCanceled) {
          setError(err?.message || "Product not found or currently unavailable.");
        }
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  const loadReviews = useCallback(
    async (signal) => {
      setReviewsLoading(true);
      try {
        const res = await reviewService.getProductReviews(
          id,
          { page: reviewPage, limit: 5, sort: "newest" },
          signal
        );
        const data = res?.data || {};
        setReviews(data.reviews || []);
        if (data.stats) setReviewStats(data.stats);
        if (data.ratingBreakdown) setRatingBreakdown(data.ratingBreakdown);
        if (data.pagination) setReviewPagination(data.pagination);
      } catch {
        // Non-fatal if product itself returned 404 (handled above)
      } finally {
        setReviewsLoading(false);
      }
    },
    [id, reviewPage]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProduct(controller.signal);
    return () => controller.abort();
  }, [loadProduct]);

  useEffect(() => {
    const controller = new AbortController();
    loadReviews(controller.signal);
    return () => controller.abort();
  }, [loadReviews]);

  useEffect(() => {
    if (!isCustomer) {
      setInWishlist(false);
      return undefined;
    }
    const controller = new AbortController();
    wishlistService
      .getWishlist(controller.signal)
      .then((res) => {
        const savedIds = res?.data?.wishlist?.products || [];
        setInWishlist(savedIds.some((pid) => String(pid) === String(id)));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isCustomer, id]);

  const myExistingReview = isCustomer
    ? reviews.find((rev) => String(rev.customerId) === String(user?._id))
    : null;

  useEffect(() => {
    if (editingReview) {
      reviewForm.reset({
        rating: editingReview.rating,
        title: editingReview.title || "",
        comment: editingReview.comment || "",
      });
    } else {
      reviewForm.reset({ rating: 5, title: "", comment: "" });
    }
  }, [editingReview, reviewForm]);

  async function handleToggleWishlist() {
    if (!isCustomer) {
      toast.info("Sign in with a Customer account to save products to your MongoDB wishlist.");
      return;
    }
    setWishlistBusy(true);
    try {
      if (inWishlist) {
        await wishlistService.removeWishlistItem(product.id);
        setInWishlist(false);
        toast.info(`Removed "${product.productName}" from your wishlist.`);
      } else {
        await wishlistService.addWishlistItem(product.id);
        setInWishlist(true);
        toast.success(`Saved "${product.productName}" to your wishlist.`);
      }
    } catch (err) {
      toast.error(err?.message || "Unable to update wishlist.");
    } finally {
      setWishlistBusy(false);
    }
  }

  async function onSubmitReview(values) {
    if (!isCustomer) {
      toast.warning("Sign in with a Customer account to submit product reviews.");
      return;
    }
    setSavingReview(true);
    try {
      const payload = {
        rating: Number(values.rating),
        title: values.title?.trim() || "",
        comment: values.comment.trim(),
      };

      let statsResult = null;
      if (editingReview) {
        const res = await reviewService.updateReview(editingReview._id, payload);
        statsResult = res?.data?.stats;
        toast.success("Your review has been updated.");
        setEditingReview(null);
      } else {
        const res = await reviewService.createReview({
          ...payload,
          productId: product.id,
        });
        statsResult = res?.data?.stats;
        toast.success("Thank you! Your review has been published.");
      }

      if (statsResult) {
        setReviewStats(statsResult);
        setProduct((prev) =>
          prev
            ? {
                ...prev,
                rating: statsResult.averageRating,
                reviewCount: statsResult.reviewCount,
              }
            : prev
        );
      }
      await loadReviews();
    } catch (err) {
      toast.error(err?.message || "Unable to submit review.");
    } finally {
      setSavingReview(false);
    }
  }

  async function confirmDeleteReview() {
    if (!deletingReviewTarget) return;
    setDeletingReview(true);
    try {
      const res = await reviewService.deleteReview(deletingReviewTarget._id);
      const statsResult = res?.data?.stats;
      if (statsResult) {
        setReviewStats(statsResult);
        setProduct((prev) =>
          prev
            ? {
                ...prev,
                rating: statsResult.averageRating,
                reviewCount: statsResult.reviewCount,
              }
            : prev
        );
      }
      if (editingReview?._id === deletingReviewTarget._id) {
        setEditingReview(null);
      }
      setDeletingReviewTarget(null);
      toast.info("Your review was deleted.");
      await loadReviews();
    } catch (err) {
      toast.error(err?.message || "Unable to delete review.");
    } finally {
      setDeletingReview(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <SkeletonLoader variant="card" count={2} />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          title="Product not available"
          message={error || "This product may have been archived or removed from the storefront."}
          onRetry={() => loadProduct()}
        />
        <div className="mt-4 text-center">
          <Link to="/products" className="text-sm font-semibold text-brand-600 hover:underline">
            ← Return to Product Catalog
          </Link>
        </div>
      </div>
    );
  }

  const gallery = getProductImageGallery(product);
  const activeImage = selectedImage || gallery[0];
  const discountPercent =
    product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise
      ? Math.round(
          ((product.compareAtPricePaise - product.pricePaise) / product.compareAtPricePaise) * 100
        )
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Catalog
      </Link>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:grid-cols-12 lg:p-8">
        <div className="space-y-4 lg:col-span-6">
          <ProductImage
            src={activeImage}
            alt={`${product.productName} product photograph`}
            aspectClass="aspect-[4/3] w-full"
            paddingClass="p-4"
            containerClassName="rounded-xl border border-slate-200 bg-slate-50"
            loading="eager"
          />

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {gallery.map((imgUrl, index) => (
                <button
                  key={`${imgUrl}-${index}`}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  aria-label={`View image ${index + 1} of ${product.productName}`}
                  aria-pressed={activeImage === imgUrl}
                  className={`overflow-hidden rounded-lg border p-1 transition-all ${
                    activeImage === imgUrl
                      ? "border-brand-600 ring-2 ring-brand-600"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <ProductImage
                    src={imgUrl}
                    alt={`${product.productName} thumbnail ${index + 1}`}
                    aspectClass="aspect-square w-full"
                    paddingClass="p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                {product.category}
              </span>
              <StatusBadge status={product.stockState} />
              {product.isFeatured && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Featured
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-navy-950 sm:text-3xl">
              {product.productName}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium text-navy-950">
                <StarRow rating={reviewStats.averageRating} />
                <span>
                  {reviewStats.reviewCount > 0
                    ? `${reviewStats.averageRating.toFixed(1)}`
                    : "No ratings"}
                </span>
                <span className="text-slate-500">({reviewStats.reviewCount} reviews)</span>
              </span>

              <Link
                to={`/vendors/${product.vendorId}`}
                className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline"
              >
                <Store className="h-4 w-4" aria-hidden="true" />
                {product.vendorName}
              </Link>
            </div>

            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="text-3xl font-bold text-navy-950">
                {formatINRFromPaise(product.pricePaise)}
              </span>
              {product.compareAtPricePaise && product.compareAtPricePaise > product.pricePaise && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatINRFromPaise(product.compareAtPricePaise)}
                  </span>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    Save {discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>

            {product.specifications?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="text-xs font-bold uppercase tracking-wide text-navy-900">
                  Specifications
                </h2>
                <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {product.specifications.map((spec, idx) => (
                    <div key={`${spec.label}-${idx}`} className="text-xs">
                      <dt className="font-semibold text-slate-500">{spec.label}</dt>
                      <dd className="text-navy-950">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          <div className="space-y-4 border-t border-slate-200 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {product.stock > 0
                  ? `${product.stock} unit(s) available for dispatch`
                  : "Currently out of stock"}
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                Verified Seller Guarantee
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor="product-qty" className="sr-only">
                  Quantity
                </label>
                <input
                  id="product-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={quantity}
                  disabled={product.stock <= 0}
                  onChange={(e) => {
                    const next = Math.max(1, Number(e.target.value) || 1);
                    setQuantity(product.stock > 0 ? Math.min(next, product.stock) : 1);
                  }}
                  className="min-h-[42px] w-20 rounded-lg border border-slate-300 bg-white px-3 text-center text-sm font-semibold text-navy-950 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={product.stock <= 0}
                onClick={() => addItem(product, quantity)}
                className="flex-1 sm:flex-initial"
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
              </Button>

              <Button
                variant={inWishlist ? "secondary" : "outline"}
                size="lg"
                disabled={wishlistBusy}
                onClick={handleToggleWishlist}
                aria-label={inWishlist ? "Remove from Wishlist" : "Save to Wishlist"}
              >
                <Heart
                  className={`h-4 w-4 ${inWishlist ? "fill-red-500 text-red-500" : ""}`}
                  aria-hidden="true"
                />
                {inWishlist ? "Saved in Wishlist" : "Add to Wishlist"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:grid-cols-12 lg:p-8">
        <div className="space-y-4 lg:col-span-5">
          <div>
            <h2 className="text-xl font-bold text-navy-950">Customer Reviews</h2>
            <p className="mt-1 text-xs text-slate-500">
              Customers with a delivered order automatically earn a{" "}
              <strong>Verified Purchase</strong> badge; other reviews carry an{" "}
              <strong>Unverified Purchase</strong> label.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl font-bold text-navy-950">
                {reviewStats.reviewCount > 0 ? reviewStats.averageRating.toFixed(1) : "0.0"}
              </span>
              <div>
                <StarRow rating={reviewStats.averageRating} />
                <p className="mt-0.5 text-xs text-slate-600">
                  Based on {reviewStats.reviewCount} review{reviewStats.reviewCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingBreakdown[star] || 0;
                const pct =
                  reviewStats.reviewCount > 0
                    ? Math.round((count / reviewStats.reviewCount) * 100)
                    : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-medium text-slate-600">{star}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right text-slate-500">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Write / Edit Review Form */}
          {isCustomer ? (
            !myExistingReview || editingReview ? (
              <form
                onSubmit={reviewForm.handleSubmit(onSubmitReview)}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
                noValidate
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-navy-950">
                    {editingReview ? "Edit Your Review" : "Write a Product Review"}
                  </h3>
                  {editingReview && (
                    <button
                      type="button"
                      onClick={() => setEditingReview(null)}
                      className="text-xs font-semibold text-slate-500 hover:text-navy-950"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <FormField
                  label="Rating (1 to 5 Stars)"
                  htmlFor="rev-rating"
                  required
                  error={reviewForm.formState.errors.rating?.message}
                >
                  <select
                    id="rev-rating"
                    {...reviewForm.register("rating")}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Average</option>
                    <option value={2}>2 Stars — Below Average</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </FormField>

                <FormField
                  label="Review Headline (Optional)"
                  htmlFor="rev-title"
                  error={reviewForm.formState.errors.title?.message}
                >
                  <input
                    id="rev-title"
                    type="text"
                    placeholder="Summarize your impression"
                    {...reviewForm.register("title")}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </FormField>

                <FormField
                  label="Review Comment"
                  htmlFor="rev-comment"
                  required
                  error={reviewForm.formState.errors.comment?.message}
                >
                  <textarea
                    id="rev-comment"
                    rows={3}
                    placeholder="Share build quality, usage experience, and pros/cons..."
                    {...reviewForm.register("comment")}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                  />
                </FormField>

                <Button type="submit" size="sm" disabled={savingReview} className="w-full">
                  {savingReview
                    ? "Saving Review..."
                    : editingReview
                    ? "Update Review"
                    : "Submit Review"}
                </Button>
              </form>
            ) : (
              <div className="rounded-xl border border-brand-100 bg-brand-50/50 p-4 text-xs text-navy-950">
                <p className="font-semibold">You have reviewed this product.</p>
                <p className="mt-1 text-slate-600">
                  Use the Edit or Delete buttons next to your review on the right to modify or
                  remove it.
                </p>
              </div>
            )
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              <p className="font-semibold text-navy-950">Want to leave a review?</p>
              <p className="mt-1">
                Sign in with a Customer account to rate and review products.{" "}
                <Link to="/login" className="font-semibold text-brand-600 hover:underline">
                  Sign in →
                </Link>
              </p>
            </div>
          )}
        </div>

        {/* Review Feed */}
        <div className="space-y-4 lg:col-span-7">
          {reviewsLoading ? (
            <SkeletonLoader variant="card" count={2} />
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No customer reviews yet"
              description="Be the first customer to review this product."
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => {
                const isOwn =
                  isCustomer && String(rev.customerId) === String(user?._id);
                return (
                  <article
                    key={rev._id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StarRow rating={rev.rating} size="h-3.5 w-3.5" />
                          {rev.title && (
                            <h3 className="text-sm font-bold text-navy-950">{rev.title}</h3>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">{rev.reviewerName}</span>
                          <span>&bull;</span>
                          <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              rev.isVerifiedPurchase
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {rev.verificationLabel}
                          </span>
                        </div>
                      </div>

                      {isOwn && (
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingReview(rev)}
                            aria-label="Edit my review"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setDeletingReviewTarget(rev)}
                            aria-label="Delete my review"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                      {rev.comment}
                    </p>
                  </article>
                );
              })}

              {reviewPagination.totalPages > 1 && (
                <Pagination
                  currentPage={reviewPagination.page}
                  totalPages={reviewPagination.totalPages}
                  onPageChange={setReviewPage}
                />
              )}
            </div>
          )}
        </div>
      </section>

      {/* Related Same-Category Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy-950">Related Products</h2>
            <Link
              to={`/products?category=${encodeURIComponent(product.categorySlug || product.category)}`}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              More in {product.category} →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      <ConfirmationDialog
        isOpen={Boolean(deletingReviewTarget)}
        onCancel={() => setDeletingReviewTarget(null)}
        onConfirm={confirmDeleteReview}
        confirmLabel={deletingReview ? "Deleting..." : "Delete Review"}
        variant="danger"
        title="Delete Your Review?"
        message="This will permanently delete your product review and recalculate the product's average rating."
      />
    </div>
  );
}
