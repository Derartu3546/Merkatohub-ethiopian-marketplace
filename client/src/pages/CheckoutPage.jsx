import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import OrderSummary from "../components/cart/OrderSummary.jsx";
import Button from "../components/ui/Button.jsx";
import { Alert, EmptyState } from "../components/ui/Feedback.jsx";
import { Field, Input, Textarea } from "../components/ui/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { orderService } from "../services/orderService.js";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refresh } = useCart();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState({ shippingName: `${user.firstName} ${user.lastName}`, shippingPhone: "", shippingAddress: "", notes: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  if (cart && cart.items.length === 0) {
    return (
      <Container className="py-16">
        <EmptyState icon="cart" title={t("checkout.nothing_title")} text={t("checkout.nothing_text")} action={<Button as={Link} to="/shop">{t("cart.browse")}</Button>} />
      </Container>
    );
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = { ...form };
      if (!body.notes.trim()) delete body.notes;
      const { orders } = await orderService.checkout(body);
      await refresh();
      navigate("/orders", { state: { placed: orders.length } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Container className="animate-fade-in py-10">
      <h1 className="mb-6 text-4xl font-extrabold text-slate-900 dark:text-white">{t("checkout.title")}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <form onSubmit={submit} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("checkout.name")}><Input required minLength={2} value={form.shippingName} onChange={set("shippingName")} autoComplete="name" /></Field>
            <Field label={t("checkout.phone")}><Input required minLength={7} type="tel" value={form.shippingPhone} onChange={set("shippingPhone")} autoComplete="tel" placeholder="09…" /></Field>
          </div>
          <Field label={t("checkout.address")} hint={t("checkout.address_hint")}>
            <Textarea required minLength={5} rows={3} value={form.shippingAddress} onChange={set("shippingAddress")} autoComplete="street-address" />
          </Field>
          <Field label={t("checkout.notes")}><Textarea rows={2} value={form.notes} onChange={set("notes")} /></Field>
          <Alert>{error}</Alert>
          <Button type="submit" size="lg" className="w-full sm:w-auto" loading={busy}>{t("checkout.place")}</Button>
        </form>

        {cart && (
          <OrderSummary cart={cart}>
            <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
              {cart.items.map((i) => <li key={i.id} className="truncate">{i.quantity} × {i.product.name}</li>)}
            </ul>
          </OrderSummary>
        )}
      </div>
    </Container>
  );
}