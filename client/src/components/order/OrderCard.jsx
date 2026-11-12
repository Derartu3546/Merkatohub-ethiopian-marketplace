import { useI18n } from "../../context/I18nContext.jsx";
import Button from "../ui/Button.jsx";
import { Badge } from "../ui/Feedback.jsx";
import { ORDER_STATUS, PAYMENT_STATUS } from "../../utils/constants.js";
import { formatDate, money } from "../../utils/format.js";

export default function OrderCard({ order, busy, onPay, onCancel, hideActions = false }) {
  const { t } = useI18n();
  const status = ORDER_STATUS[order.status];
  const payStatus = order.payment && PAYMENT_STATUS[order.payment.status];
  const payable = order.status === "PENDING" && order.payment?.status === "PENDING";

  const [first, ...rest] = order.items;
  const title = first
    ? rest.length > 0
      ? t("orders.more", { name: first.productName, count: rest.length })
      : first.productName
    : order.orderNumber;

  const shortRef = order.orderNumber.split("-").pop();

  return (
    <article className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-lg sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {order.seller.storeName} · {t("orders.placed_on", { date: formatDate(order.createdAt) })} ·{" "}
            <span title={order.orderNumber} className="font-mono text-xs">{t("orders.ref", { ref: shortRef })}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={status.tone}>{t(`os.${order.status}`)}</Badge>
          {payStatus && !hideActions && <Badge tone={payStatus.tone}>{t(`ps.${order.payment.status}`)}</Badge>}
        </div>
      </header>

      <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
        {order.items.map((it) => (
          <li key={it.id} className="flex justify-between gap-4 py-2">
            <span className="text-slate-700 dark:text-slate-300">{it.quantity} × {it.productName}</span>
            <span className="font-semibold text-slate-900 dark:text-white">{money(it.lineTotal, order.currency)}</span>
          </li>
        ))}
      </ul>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">{t("orders.total", { amount: money(order.totalAmount, order.currency) })}</p>
        {!hideActions && (
          <div className="flex flex-wrap gap-2">
            {payable && <Button variant="accent" size="sm" loading={busy} onClick={onPay}>{t("orders.pay")}</Button>}
            {order.status === "PENDING" && <Button variant="danger" size="sm" disabled={busy} onClick={onCancel}>{t("orders.cancel")}</Button>}
          </div>
        )}
      </footer>
    </article>
  );
}