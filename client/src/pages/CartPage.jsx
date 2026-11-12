import { useState } from "react";
import { Link } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import CartItem from "../components/cart/CartItem.jsx";
import OrderSummary from "../components/cart/OrderSummary.jsx";
import Button from "../components/ui/Button.jsx";
import { EmptyState, Skeleton } from "../components/ui/Feedback.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function CartPage() {
  const { cart, setQuantity, remove } = useCart();
  const { t } = useI18n();
  const toast = useToast();
  const [busyId, setBusyId] = useState("");

  async function run(id, fn) {
    setBusyId(id);
    try { await fn(); } catch (e) { toast.error(e.message); } finally { setBusyId(""); }
  }

  if (!cart) {
    return <Container className="space-y-4 py-10"><Skeleton className="h-10 w-48" /><Skeleton className="h-32 w-full rounded-3xl" /><Skeleton className="h-32 w-full rounded-3xl" /></Container>;
  }

  if (cart.items.length === 0) {
    return (
      <Container className="py-16">
        <EmptyState icon="cart" title={t("cart.empty_title")} text={t("cart.empty_text")}
          action={<Button as={Link} to="/shop">{t("cart.browse")}</Button>} />
      </Container>
    );
  }

  const blocked = cart.items.some((i) => !i.available);

  return (
    <Container className="animate-fade-in py-10">
      <h1 className="mb-6 text-4xl font-extrabold text-slate-900 dark:text-white">{t("cart.title")}</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="space-y-4">
          {cart.items.map((item) => (
            <CartItem
              key={item.id}
              item={item}
              busy={busyId === item.id}
              onQuantity={(q) => run(item.id, () => setQuantity(item.id, q))}
              onRemove={() => run(item.id, () => remove(item.id))}
            />
          ))}
        </ul>
        <OrderSummary cart={cart}>
          {blocked
            ? <Button size="lg" className="w-full" disabled>{t("cart.fix")}</Button>
            : <Button as={Link} to="/checkout" size="lg" className="w-full">{t("cart.checkout")}</Button>}
        </OrderSummary>
      </div>
    </Container>
  );
}