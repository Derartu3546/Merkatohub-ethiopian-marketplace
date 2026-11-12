import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import ProductGallery from "../components/product/ProductGallery.jsx";
import QuantityStepper from "../components/product/QuantityStepper.jsx";
import Button from "../components/ui/Button.jsx";
import Icon from "../components/ui/Icon.jsx";
import { Alert, Badge, Skeleton } from "../components/ui/Feedback.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { catalogService } from "../services/catalogService.js";
import { money } from "../utils/format.js";

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { add } = useCart();
  const { t } = useI18n();
  const toast = useToast();
  const { data: product, error, loading } = useAsync(() => catalogService.product(id), [id]);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  async function addToCart() {
    if (!user) return navigate("/login", { state: { from: `/products/${id}` } });
    setBusy(true);
    try {
      await add(product.id, qty);
      toast.success(t("product.added", { name: product.name }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <Container className="grid gap-10 py-10 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-3xl" />
        <div className="space-y-4"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-4/5" /><Skeleton className="h-8 w-40" /><Skeleton className="h-32 w-full" /></div>
      </Container>
    );
  }
  if (error || !product) {
    return <Container className="py-16"><Alert>{error || t("product.not_found")}</Alert></Container>;
  }

  const out = product.stockQuantity < 1;
  const maxQty = Math.min(100, product.stockQuantity);

  return (
    <Container className="animate-fade-in py-8 sm:py-10">
      <nav aria-label={t("breadcrumb.label")} className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        <Link to="/shop" className="hover:text-emerald-600 dark:hover:text-emerald-400">{t("nav.shop")}</Link>
        <span className="mx-2">/</span>
        <Link to={`/shop?categoryId=${product.category.id}`} className="hover:text-emerald-600 dark:hover:text-emerald-400">{product.category.name}</Link>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <ProductGallery images={product.images} name={product.name} />

        <div className="animate-fade-up space-y-5">
          <h1 className="text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl dark:text-white">{product.name}</h1>
          <p className="text-slate-500 dark:text-slate-400">{t("product.sold_by", { store: product.seller.storeName })}</p>

          <div className="flex flex-wrap items-center gap-3">
            <p className="font-display text-4xl font-extrabold text-emerald-600 dark:text-emerald-400">{money(product.price, product.currency)}</p>
            {out
              ? <Badge tone="rose">{t("product.out")}</Badge>
              : product.stockQuantity <= 5
                ? <Badge tone="amber">{t("product.low", { count: product.stockQuantity })}</Badge>
                : <Badge tone="emerald">{t("product.in_stock")}</Badge>}
          </div>

          <p className="max-w-prose whitespace-pre-wrap leading-relaxed text-slate-600 dark:text-slate-300">{product.description}</p>

          {!out && (
            <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 pt-6 dark:border-slate-800">
              <QuantityStepper value={qty} max={maxQty} onChange={setQty} />
              <Button size="lg" loading={busy} onClick={addToCart} className="flex-1 sm:flex-none">
                <Icon name="cart" className="h-5 w-5" /> {t("product.add")}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}