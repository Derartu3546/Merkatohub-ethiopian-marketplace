import { useI18n } from "../../context/I18nContext.jsx";
import Button from "./Button.jsx";

export default function Pagination({ page, pages, onPage }) {
  const { t } = useI18n();
  if (!pages || pages < 2) return null;
  return (
    <nav aria-label={t("page.label")} className="mt-10 flex items-center justify-center gap-4">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>{t("page.previous")}</Button>
      <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">{t("page.of", { page, pages })}</span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>{t("page.next")}</Button>
    </nav>
  );
}