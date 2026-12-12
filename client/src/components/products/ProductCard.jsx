import { Link } from "react-router-dom";
import { ArrowRight, Star, Store } from "lucide-react";
import ProductImage from "../common/ProductImage.jsx";
import StatusBadge from "../common/StatusBadge.jsx";
import { formatINRFromPaise } from "../../utils/formatters.js";
import { getPrimaryProductImage } from "../../utils/productImages.js";

export default function ProductCard({ product, layout = "grid" }) {
  const inStock = product.stock > 0;
  const stockStatus = inStock
    ? product.stock <= 5
      ? "Low Stock"
      : "In Stock"
    : "Out of Stock";

  const isList = layout === "list";
  const imageSrc = getPrimaryProductImage(product);

  return (
    <article
      className={`group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card transition-shadow duration-150 hover:border-brand-500/50 hover:shadow-md ${
        isList ? "flex flex-col sm:flex-row" : "flex flex-col"
      }`}
    >
      <Link
        to={`/products/${product.id}`}
        className={`block shrink-0 border-slate-100 bg-white ${
          isList ? "w-full border-b sm:w-56 sm:border-b-0 sm:border-r" : "w-full border-b"
        }`}
      >
        <ProductImage
          src={imageSrc}
          alt={product.productName}
          aspectClass={isList ? "h-48 w-full sm:h-full" : "aspect-[4/3] w-full"}
          paddingClass="p-3"
          imgClassName="transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
              {product.category}
            </span>
            <StatusBadge status={stockStatus} />
          </div>

          <h3 className="mt-2 text-base font-semibold text-navy-950">
            <Link to={`/products/${product.id}`} className="hover:text-brand-600">
              {product.productName}
            </Link>
          </h3>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
            <Store className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <Link to={`/vendors/${product.vendorId}`} className="hover:text-brand-600 hover:underline">
              {product.vendorName}
            </Link>
          </div>

          {isList && product.description && (
            <p className="mt-2 line-clamp-2 text-sm text-slate-600">{product.description}</p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div>
            <p className="text-lg font-bold text-navy-950">
              {formatINRFromPaise(product.pricePaise)}
            </p>
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>
                {product.rating} ({product.reviewCount})
              </span>
            </p>
          </div>

          <Link
            to={`/products/${product.id}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-navy-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-600"
          >
            View Details
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
