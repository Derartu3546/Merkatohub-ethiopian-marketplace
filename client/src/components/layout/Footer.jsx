import { Link } from "react-router-dom";
import { useI18n } from "../../context/I18nContext.jsx";
import Container from "./Container.jsx";

const link = "block text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50">
      <Container className="grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-3">
          <p className="font-display text-xl font-extrabold text-slate-900 dark:text-white">MerkatoHub</p>
          <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">{t("footer.tagline")}</p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-bold text-slate-900 dark:text-white">{t("footer.explore")}</p>
          <Link to="/shop" className={link}>{t("footer.shop")}</Link>
          <Link to="/orders" className={link}>{t("nav.orders")}</Link>
          <Link to="/cart" className={link}>{t("nav.cart")}</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-bold text-slate-900 dark:text-white">{t("footer.payments")}</p>
          <p className="text-slate-500 dark:text-slate-400">{t("footer.payments_text")}</p>
        </div>
      </Container>
      <div className="border-t border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-800">
        © {new Date().getFullYear()} MerkatoHub. {t("footer.rights")}
      </div>
    </footer>
  );
}