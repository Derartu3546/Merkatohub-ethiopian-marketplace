import { useI18n } from "../../context/I18nContext.jsx";
import Button from "../ui/Button.jsx";
import { Badge } from "../ui/Feedback.jsx";
import { PAYMENT_STATUS } from "../../utils/constants.js";
import { money } from "../../utils/format.js";
import OrderCard from "./OrderCard.jsx";

export default function PaymentGroup({ payment, orders, busy, onPay, onCancel }) {
  const { t } = useI18n();
  const count = payment._count.orders;
  const payable = payment.status === "PENDING" && orders.every((o) => o.status === "PENDING");
  const amount = money(payment.amount, payment.currency);

  return (
    <section className="space-y-3 rounded-[2rem] border-2 border-amber-300/70 bg-amber-50/60 p-3 sm:p-4 dark:border-amber-500/30 dark:bg-amber-500/5">
      <header className="flex flex-wrap items-start justify-between gap-3 px-2 pt-1">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{t("group.title", { count })}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t("group.text")}</p>
        </div>
        <Badge tone={PAYMENT_STATUS[payment.status].tone}>{t(`ps.${payment.status}`)}</Badge>
      </header>

      {orders.map((o) => <OrderCard key={o.id} order={o} hideActions />)}

      <footer className="flex flex-wrap items-center justify-between gap-3 px-2 pb-1">
        <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">{t("orders.total", { amount })}</p>
        {payable && (
          <div className="flex flex-wrap gap-2">
            <Button variant="accent" loading={busy} onClick={onPay}>{t("group.pay", { amount })}</Button>
            <Button variant="danger" disabled={busy} onClick={onCancel}>{t("group.cancel")}</Button>
          </div>
        )}
      </footer>
    </section>
  );
}