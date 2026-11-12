import { useI18n } from "../../context/I18nContext.jsx";
import Icon from "../ui/Icon.jsx";

const btn =
  "grid h-9 w-9 place-items-center rounded-full transition-all hover:bg-emerald-100 hover:text-emerald-700 active:scale-90 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-300";

export default function QuantityStepper({ value, min = 1, max = 100, onChange, disabled = false }) {
  const { t } = useI18n();
  return (
    <div className="inline-flex items-center rounded-full border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
      <button type="button" className={btn} aria-label={t("product.qty_dec")} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <span key={value} aria-live="polite" className="w-10 animate-pop text-center text-sm font-extrabold tabular-nums">{value}</span>
      <button type="button" className={btn} aria-label={t("product.qty_inc")} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}