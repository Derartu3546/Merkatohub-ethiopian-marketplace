import { useState } from "react";
import Button from "../components/ui/Button.jsx";
import { Alert, Badge, EmptyState, Skeleton } from "../components/ui/Feedback.jsx";
import { inputClass } from "../components/ui/Field.jsx";
import Icon from "../components/ui/Icon.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import ProductForm from "../components/seller/ProductForm.jsx";
import { useConfirm } from "../context/ConfirmContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { catalogService } from "../services/catalogService.js";
import { sellerService } from "../services/sellerService.js";
import { money } from "../utils/format.js";

export default function SellerProductsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const list = useAsync(() => sellerService.products(), []);
  const cats = useAsync(() => catalogService.categories(), []);
  const [editing, setEditing] = useState(null); // null, "new", or a product

  const products = list.data ?? [];
  const categories = cats.data ?? [];

  async function setStatus(product, status) {
    try {
      await sellerService.updateProduct(product.id, { status });
      toast.success(t("common.saved"));
      list.reload();
    } catch (e) { toast.error(e.message); }
  }

  async function archive(product) {
    const ok = await confirm({
      title: t("sp.archive_title"),
      text: t("sp.archive_text", { name: product.name }),
      confirmLabel: t("sp.archive"),
      tone: "danger",
      icon: "trash"
    });
    if (!ok) return;
    try {
      await sellerService.archiveProduct(product.id);
      toast.success(t("common.saved"));
      list.reload();
    } catch (e) { toast.error(e.message); }
  }

  if (editing) {
    return (
      <ProductForm
        categories={categories}
        product={editing === "new" ? null : editing}
        onCancel={() => setEditing(null)}
        onSaved={() => { setEditing(null); list.reload(); }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("sp.title")}</h1>
        <Button disabled={categories.length === 0} onClick={() => setEditing("new")}>
          <Icon name="plus" className="h-4 w-4" /> {t("sp.new")}
        </Button>
      </div>

      {cats.data && categories.length === 0 && <Alert>{t("sp.need_categories")}</Alert>}
      <Alert>{list.error}</Alert>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon="bag" label={t("sp.total")} value={products.length} />
        <StatCard icon="check" label={t("sp.live_count")} value={products.filter((p) => p.status === "ACTIVE").length} tone="sky" />
        <StatCard icon="edit" label={t("sp.drafts")} value={products.filter((p) => p.status === "DRAFT").length} tone="amber" />
        <StatCard icon="alert" label={t("sp.low")} value={products.filter((p) => p.status !== "ARCHIVED" && p.stockQuantity <= 5).length} tone="rose" />
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400">{t("sp.draft_hint")}</p>

      {list.loading && !list.data && <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-3xl" />)}</div>}
      {list.data && products.length === 0 && <EmptyState icon="bag" title={t("sp.empty")} />}

      <ul className="space-y-3">
        {products.map((p) => (
          <li key={p.id} className="flex animate-fade-up flex-wrap items-center gap-4 rounded-3xl border border-slate-200 bg-white p-3 transition-shadow hover:shadow-lg sm:p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800">
              {p.images[0]
                ? <img src={p.images[0].imageUrl} alt="" className="h-full w-full object-cover" />
                : <span className="grid h-full place-items-center text-emerald-600"><Icon name="bag" /></span>}
            </div>

            <div className="min-w-0 flex-1 basis-44">
              <p className="truncate font-bold text-slate-900 dark:text-white">{p.name}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{p.category.name} · {money(p.price, p.currency)}</p>
            </div>

            <div className="text-sm">
              <span className="text-slate-500 dark:text-slate-400">{t("sp.stock")}: </span>
              <Badge tone={p.stockQuantity <= 5 ? "amber" : "emerald"}>{p.stockQuantity}</Badge>
            </div>

            <select
              aria-label={p.name}
              value={p.status}
              onChange={(e) => setStatus(p, e.target.value)}
              className={`${inputClass} w-auto py-2`}
            >
              <option value="DRAFT">{t("sp.draft")}</option>
              <option value="ACTIVE">{t("sp.live")}</option>
              <option value="ARCHIVED">{t("sp.archived")}</option>
            </select>

            <div className="flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => setEditing(p)}><Icon name="edit" className="h-4 w-4" /> {t("common.edit")}</Button>
              {p.status !== "ARCHIVED" && (
                <Button variant="danger" size="sm" onClick={() => archive(p)} aria-label={t("sp.archive")}><Icon name="trash" className="h-4 w-4" /></Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}