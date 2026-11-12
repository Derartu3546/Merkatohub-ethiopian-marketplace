import { useState } from "react";
import Button from "../components/ui/Button.jsx";
import { Alert, Badge, EmptyState, Skeleton } from "../components/ui/Feedback.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { sellerService } from "../services/sellerService.js";
import { ORDER_STATUS } from "../utils/constants.js";
import { formatDate, money } from "../utils/format.js";

const NEXT = {
  CONFIRMED: ["PROCESSING", "so.start"],
  PROCESSING: ["SHIPPED", "so.ship"],
  SHIPPED: ["DELIVERED", "so.deliver"]
};

function orderTitle(order) {
  const [first, ...rest] = order.items;
  if (!first) return "";
  return rest.length > 0 ? `${first.productName} + ${rest.length} more` : first.productName;
}

export default function SellerOrdersPage() {
  const { t } = useI18n();
  const toast = useToast();
  const list = useAsync(() => sellerService.orders(), []);
  const [busyId, setBusyId] = useState("");
  const orders = list.data ?? [];

  async function advance(order) {
    setBusyId(order.id);
    try {
      await sellerService.advanceOrder(order.id, NEXT[order.status][0]);
      toast.success(t("common.saved"));
      list.reload();
    } catch (e) { toast.error(e.message); }
    finally { setBusyId(""); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("so.title")}</h1>
      <Alert>{list.error}</Alert>
      {list.loading && !list.data && <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-44 w-full rounded-3xl" />)}</div>}
      {list.data && orders.length === 0 && <EmptyState icon="package" title={t("so.empty")} />}

      <div className="space-y-4">
        {orders.map((o) => (
          <article key={o.id} className="animate-fade-up space-y-3 rounded-3xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
        <header className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{orderTitle(o)}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{formatDate(o.createdAt)}</p>
             </div>
           <Badge tone={ORDER_STATUS[o.status].tone}>{t(`os.${o.status}`)}</Badge>
        </header>

            <p className="text-sm text-slate-600 dark:text-slate-300">
              <strong>{o.shippingName}</strong>, {o.shippingPhone}<br />{o.shippingAddress}
              {o.notes && <><br />{t("so.note")}: {o.notes}</>}
            </p>

            <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
              {o.items.map((it) => (
                <li key={it.id} className="flex justify-between gap-4 py-2">
                  <span>{it.quantity} × {it.productName}</span>
                  <span className="font-semibold">{money(it.lineTotal, o.currency)}</span>
                </li>
              ))}
            </ul>

            <footer className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">{money(o.totalAmount, o.currency)}</p>
              {NEXT[o.status] && <Button variant="accent" size="sm" loading={busyId === o.id} onClick={() => advance(o)}>{t(NEXT[o.status][1])}</Button>}
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}