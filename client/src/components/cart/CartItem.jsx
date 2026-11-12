import { Link } from "react-router-dom";
import { useI18n } from "../../context/I18nContext.jsx";
import QuantityStepper from "../product/QuantityStepper.jsx";
import Icon from "../ui/Icon.jsx";
import { money } from "../../utils/format.js";

export default function CartItem({ item, busy, onQuantity, onRemove }) {
  const { t } = useI18n();
  const { product } = item;
  const image = product.images?.[0];

  return (
    <li className="flex animate-fade-up gap-4 rounded-3xl border border-slate-200 bg-white p-3 transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 sm:p-4">
      <Link to={`/products/${item.productId}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:h-28 sm:w-28 dark:bg-slate-800">
        {image ? (
          <img src={image.imageUrl} alt={image.altText || product.name} className="h-full w-full object-cover transition-transform duration-500 hover:scale-110" />
        ) : (
          <span className="grid h-full place-items-center text-emerald-600"><Icon name="bag" className="h-8 w-8" /></span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/products/${item.productId}`} className="line-clamp-2 font-bold text-slate-900 transition-colors hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400">{product.name}</Link>
            <p className="text-sm text-slate-500 dark:text-slate-400">{product.seller.storeName} · {t("cart.each", { price: money(product.price, product.currency) })}</p>
          </div>
          <p className="shrink-0 font-display text-lg font-extrabold text-slate-900 dark:text-white">{money(item.lineTotal)}</p>
        </div>

        {!item.available && <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">{t("cart.unavailable")}</p>}

        <div className="mt-auto flex items-center justify-between pt-2">
          <QuantityStepper value={item.quantity} max={Math.min(100, product.stockQuantity)} disabled={busy} onChange={onQuantity} />
          <button type="button" disabled={busy} onClick={onRemove} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-950/50">
            <Icon name="trash" className="h-4 w-4" /> {t("cart.remove")}
          </button>
        </div>
      </div>
    </li>
  );
}