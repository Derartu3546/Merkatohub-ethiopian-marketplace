import { useI18n } from "../../context/I18nContext.jsx";

const pill = (on) =>
  `shrink-0 rounded-full border px-4 py-1.5 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 ${
    on
      ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
      : "border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
  }`;

export default function CategoryFilter({ categories = [], activeId, onChange }) {
  const { t } = useI18n();
  return (
    <div role="group" aria-label={t("shop.categories")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      <button type="button" className={pill(!activeId)} onClick={() => onChange("")}>{t("shop.all")}</button>
      {categories.map((c) => (
        <button key={c.id} type="button" className={pill(activeId === c.id)} onClick={() => onChange(c.id)}>{c.name}</button>
      ))}
    </div>
  );
}