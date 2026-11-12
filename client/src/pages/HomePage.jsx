import { Link } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import Button from "../components/ui/Button.jsx";
import Icon from "../components/ui/Icon.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import { EmptyState } from "../components/ui/Feedback.jsx";
import ProductGrid from "../components/product/ProductGrid.jsx";
import HeroCollage from "../components/product/HeroCollage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { catalogService } from "../services/catalogService.js";

const FEATURES = [
  { icon: "shield", key: "home.f1" },
  { icon: "bolt", key: "home.f2" },
  { icon: "package", key: "home.f3" }
];

export default function HomePage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const latest = useAsync(() => catalogService.products({ page: 1, limit: 8 }), []);
  const cats = useAsync(() => catalogService.categories(), []);
  const products = latest.data?.products ?? [];

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-emerald-50 via-white to-slate-50 dark:from-emerald-950/40 dark:via-slate-950 dark:to-slate-950" />
        <div aria-hidden className="absolute -left-24 top-10 -z-10 h-80 w-80 animate-blob rounded-full bg-emerald-400/30 blur-3xl dark:bg-emerald-500/20" />
        <div aria-hidden className="absolute -right-16 top-40 -z-10 h-96 w-96 animate-blob rounded-full bg-amber-300/40 blur-3xl [animation-delay:-6s] dark:bg-amber-400/15" />

        <Container className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-2 lg:py-28">
          <div className="animate-fade-up space-y-6 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-4 py-1.5 text-sm font-bold text-emerald-700 backdrop-blur dark:border-emerald-800 dark:bg-slate-900/60 dark:text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> {t("home.badge")}
            </span>
            <h1 className="text-balance text-4xl font-extrabold leading-[1.05] text-slate-900 sm:text-6xl dark:text-white">{t("home.title")}</h1>
            <p className="mx-auto max-w-xl text-lg text-slate-600 lg:mx-0 dark:text-slate-400">{t("home.subtitle")}</p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Button as={Link} to="/shop" size="lg">{t("home.cta_shop")} <Icon name="arrow" className="h-5 w-5" /></Button>
              {!user && <Button as={Link} to="/register" variant="outline" size="lg">{t("home.cta_register")}</Button>}
            </div>
          </div>
          <HeroCollage products={products} />
        </Container>
      </section>

      <Container className="py-12">
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.key} delay={i * 100}>
              <div className="group h-full rounded-3xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-emerald-500/10 dark:border-slate-800 dark:bg-slate-900">
                <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <Icon name={f.icon} className="h-6 w-6" />
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{t(`${f.key}_title`)}</h3>
                <p className="mt-1 text-slate-600 dark:text-slate-400">{t(`${f.key}_text`)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>

      {cats.data?.length > 0 && (
        <Container className="py-6">
          <Reveal>
            <h2 className="mb-4 text-2xl font-extrabold text-slate-900 dark:text-white">{t("home.categories")}</h2>
            <div className="flex flex-wrap gap-2">
              {cats.data.map((c) => (
                <Link key={c.id} to={`/shop?categoryId=${c.id}`} className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-bold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-300">
                  {c.name}
                </Link>
              ))}
            </div>
          </Reveal>
        </Container>
      )}

      <Container className="py-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">{t("home.latest")}</h2>
          <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {t("home.see_all")} <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
        {latest.error && <p className="text-rose-600">{latest.error}</p>}
        {!latest.loading && products.length === 0 && !latest.error ? (
          <EmptyState title={t("home.no_products_title")} text={t("home.no_products_text")} />
        ) : (
          <ProductGrid products={products} loading={latest.loading} />
        )}
      </Container>
    </>
  );
}