import ProductCard from "./ProductCard.jsx";
import EmptyState from "../common/EmptyState.jsx";
import Button from "../common/Button.jsx";

export default function ProductGrid({
  products = [],
  layout = "grid",
  onResetFilters = null,
}) {
  if (!products.length) {
    return (
      <EmptyState
        title="No matching products found"
        description="Adjust your search terms or filter selections to discover approved marketplace products."
        action={
          onResetFilters ? (
            <Button variant="outline" onClick={onResetFilters}>
              Clear Filters
            </Button>
          ) : null
        }
      />
    );
  }

  return (
    <div
      className={
        layout === "list"
          ? "flex flex-col gap-4"
          : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      }
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} layout={layout} />
      ))}
    </div>
  );
}
