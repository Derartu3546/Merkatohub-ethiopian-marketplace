import ProductCard from "./ProductCard.jsx";
import Reveal from "../ui/Reveal.jsx";
import { Skeleton } from "../ui/Feedback.jsx";

export function ProductCardSkeleton() {
  return (
    <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
      <Skeleton className="aspect-4/3 w-full rounded-2xl" />
      <Skeleton className="mx-2 h-3 w-1/3" />
      <Skeleton className="mx-2 h-5 w-4/5" />
      <Skeleton className="mx-2 mb-2 h-3 w-1/2" />
    </div>
  );
}

export default function ProductGrid({ products, loading, dimmed = false, skeletons = 8 }) {
  const showSkeleton = loading && products.length === 0;
  return (
    <div className={`grid grid-cols-2 gap-3 transition-opacity duration-300 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 ${dimmed ? "opacity-50" : "opacity-100"}`}>
      {showSkeleton
        ? Array.from({ length: skeletons }, (_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 70}><ProductCard product={p} /></Reveal>
          ))}
    </div>
  );
}