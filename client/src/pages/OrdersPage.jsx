import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import OrderCard from "../components/order/OrderCard.jsx";
import PaymentGroup from "../components/order/PaymentGroup.jsx";
import Button from "../components/ui/Button.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { Alert, EmptyState, Skeleton } from "../components/ui/Feedback.jsx";
import { useConfirm } from "../context/ConfirmContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { orderService } from "../services/orderService.js";
import { paymentService } from "../services/paymentService.js";

// Orders that share one payment are shown together; the rest stand alone.
function groupOrders(orders) {
  const groups = [];
  const shared = new Map();

  for (const order of orders) {
    const payment = order.payment;

    if (payment && payment._count.orders > 1) {
      if (!shared.has(payment.id)) {
        const group = { key: payment.id, payment, orders: [], shared: true };
        shared.set(payment.id, group);
        groups.push(group);
      }
      shared.get(payment.id).orders.push(order);
    } else {
      groups.push({ key: order.id, payment, orders: [order], shared: false });
    }
  }

  return groups;
}

export default function OrdersPage() {
  const placed = useLocation().state?.placed;
  const { t } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const list = useAsync(() => orderService.list(page), [page]);
  const orders = list.data?.orders ?? [];
  const groups = groupOrders(orders);
  const hasPending = orders.some((o) => o.status === "PENDING");

  async function pay(payment) {
    setBusyId(payment.id);
    try {
      const { checkoutUrl } = await paymentService.initialize(payment.id);
      sessionStorage.setItem("merkato_paying", payment.id);
      window.location.assign(checkoutUrl);
    } catch (e) {
      toast.error(e.message);
      setBusyId("");
    }
  }

  async function cancel(order, count) {
    const many = count > 1;
    const ok = await confirm({
      title: t(many ? "group.cancel_title" : "orders.cancel_title"),
      text: t(many ? "group.cancel_text" : "orders.cancel_text", { count }),
      confirmLabel: t(many ? "group.cancel" : "orders.cancel"),
      tone: "danger"
    });
    if (!ok) return;

    setBusyId(order.payment.id);
    try {
      await orderService.cancel(order.id);
      toast.success(t(many ? "group.cancelled_toast" : "orders.cancelled_toast"));
      list.reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <Container>
      <div className="mx-auto max-w-4xl space-y-6 py-10">
        <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">{t("orders.title")}</h1>

        {placed && <Alert kind="ok">{t(placed === 1 ? "orders.placed_one" : "orders.placed_many", { count: placed })}</Alert>}
        <Alert>{list.error}</Alert>
        {hasPending && <p className="text-sm text-slate-500 dark:text-slate-400">{t("orders.expiry_note")}</p>}

        {list.loading && !list.data && (
          <div className="space-y-4">{[0, 1].map((i) => <Skeleton key={i} className="h-48 w-full rounded-3xl" />)}</div>
        )}

        {list.data && orders.length === 0 && (
          <EmptyState icon="package" title={t("orders.empty_title")} text={t("orders.empty_text")}
            action={<Button as={Link} to="/shop">{t("orders.start")}</Button>} />
        )}

        <div className="space-y-5">
          {groups.map((g) =>
            g.shared ? (
              <PaymentGroup
                key={g.key}
                payment={g.payment}
                orders={g.orders}
                busy={busyId === g.payment.id}
                onPay={() => pay(g.payment)}
                onCancel={() => cancel(g.orders[0], g.payment._count.orders)}
              />
            ) : (
              <OrderCard
                key={g.key}
                order={g.orders[0]}
                busy={busyId === g.payment?.id}
                onPay={() => pay(g.payment)}
                onCancel={() => cancel(g.orders[0], 1)}
              />
            )
          )}
        </div>

        {list.data && <Pagination page={page} pages={list.data.pagination.pages} onPage={setPage} />}
      </div>
    </Container>
  );
}