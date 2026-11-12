import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import Button from "../components/ui/Button.jsx";
import Icon from "../components/ui/Icon.jsx";
import { Spinner } from "../components/ui/Feedback.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { paymentService } from "../services/paymentService.js";

const GREEN = "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400";
const AMBER = "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400";
const ROSE = "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400";
const SLATE = "bg-slate-200 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300";

const VIEWS = {
  checking: { key: "checking" },
  paid: { key: "paid", icon: "check", tone: GREEN },
  pending: { key: "pending", icon: "clock", tone: AMBER },
  cancelled: { key: "cancelled", icon: "alert", tone: SLATE },
  error: { key: "error", icon: "alert", tone: ROSE },
  mismatch: { key: "mismatch", icon: "alert", tone: ROSE },
  unknown: { key: "unknown", icon: "package", tone: SLATE }
};

export default function PaymentReturnPage() {
  const { t } = useI18n();
  const paymentId = sessionStorage.getItem("merkato_paying");
  const [state, setState] = useState(paymentId ? "checking" : "unknown");

  const check = useCallback(async () => {
    if (!paymentId) return;
    setState("checking");
    try {
      const { status } = await paymentService.verify(paymentId);
      if (status === "PAID") {
        sessionStorage.removeItem("merkato_paying");
        setState("paid");
      } else if (status === "CANCELLED") {
        sessionStorage.removeItem("merkato_paying");
        setState("cancelled");
      } else {
        setState("pending");
      }
    } catch (e) {
      setState(e.code === "PAYMENT_DETAILS_MISMATCH" ? "mismatch" : "error");
    }
  }, [paymentId]);

  useEffect(() => {
    check();
  }, [check]);

  const view = VIEWS[state];

  return (
    <Container className="grid min-h-[60vh] place-items-center py-16">
      <div className="max-w-md space-y-4 text-center">
        <div key={state} className={`mx-auto grid h-20 w-20 animate-pop place-items-center rounded-full ${view.tone ?? "text-emerald-600"}`}>
          {view.icon ? <Icon name={view.icon} className="h-10 w-10" /> : <Spinner className="h-10 w-10" />}
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t(`pay.${view.key}_title`)}</h1>
        <p className="text-slate-600 dark:text-slate-400">{t(`pay.${view.key}_text`)}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {(state === "pending" || state === "error") && <Button variant="accent" onClick={check}>{t("pay.check_again")}</Button>}
          <Button as={Link} to="/orders" variant={state === "paid" ? "primary" : "outline"}>{t("pay.go_orders")}</Button>
        </div>
      </div>
    </Container>
  );
}