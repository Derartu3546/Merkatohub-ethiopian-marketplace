import { useState } from "react";
import Button from "../components/ui/Button.jsx";
import { Alert, EmptyState } from "../components/ui/Feedback.jsx";
import { Input } from "../components/ui/Field.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { adminService } from "../services/adminService.js";
import { catalogService } from "../services/catalogService.js";

export default function AdminCategoriesPage() {
  const { t } = useI18n();
  const toast = useToast();
  const list = useAsync(() => catalogService.categories(), []);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const categories = list.data ?? [];

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await adminService.createCategory(name.trim());
      toast.success(t("ad.cat_added"));
      setName("");
      list.reload();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("dash.categories")}</h1>

      <form onSubmit={add} className="flex max-w-lg flex-col gap-3 sm:flex-row">
        <Input aria-label={t("ad.new_cat")} placeholder={t("ad.new_cat")} required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" loading={busy} className="shrink-0">{t("ad.add")}</Button>
      </form>

      <Alert>{list.error}</Alert>
      {list.data && categories.length === 0 && <EmptyState icon="tag" title={t("ad.no_cats")} />}

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <span key={c.id} className="animate-pop rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-300">{c.name}</span>
        ))}
      </div>
    </div>
  );
}