import { Link } from "react-router-dom";
import { useI18n } from "../../context/I18nContext.jsx";
import Icon from "../ui/Icon.jsx";
import { money } from "../../utils/format.js";

export default function ProductCard({ product }) {
  const { t } = useI18n();
  const image = product.images?.[0];
  const out = product.stockQuantity < 1;

  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-2.5 transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-300 hover:shadow-2xl hover:shadow-emerald-500/15 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:shadow-emerald-500/10"
    >
      <div className="relative aspect-4/3 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
        {image ? (
          <img src={image.imageUrl} alt={image.altText || product.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-linear-to-br from-emerald-100 to-amber-100 text-emerald-700 dark:from-emerald-950 dark:to-slate-800 dark:text-emerald-400">
            <Icon name="bag" className="h-10 w-10" />
          </div>
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-3 py-1 font-display text-sm font-bold text-slate-900 shadow-md backdrop-blur dark:bg-slate-950/85 dark:text-white">
          {money(product.price, product.currency)}
        </span>
        {out && <span className="absolute inset-0 grid place-items-center bg-slate-900/55 text-sm font-bold text-white backdrop-blur-[2px]">{t("product.out")}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-2 pb-2 pt-3">
        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{product.category?.name}</p>
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 dark:text-white">{product.name}</h3>
        <p className="mt-auto pt-1 text-sm text-slate-500 dark:text-slate-400">{t("product.by", { store: product.seller?.storeName ?? "" })}</p>
      </div>
    </Link>
  );
}