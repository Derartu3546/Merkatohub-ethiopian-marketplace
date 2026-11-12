import { useI18n } from "../../context/I18nContext.jsx";
import { money } from "../../utils/format.js";

export default function OrderSummary({ cart, children }) {
  const { t } = useI18n();
  return (
    <aside className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{t("summary.title")}</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between text-slate-500 dark:text-slate-400"><dt>{t("summary.items")}</dt><dd>{cart.itemCount}</dd></div>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900 dark:border-slate-800 dark:text-white">
          <dt>{t("summary.subtotal")}</dt><dd>{money(cart.subtotal)}</dd>
        </div>
      </dl>
      <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">{t("summary.note")}</p>
      {children}
    </aside>
  );
}