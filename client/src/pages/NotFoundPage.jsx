import { Link } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import Button from "../components/ui/Button.jsx";
import { useI18n } from "../context/I18nContext.jsx";

export default function NotFoundPage() {
  const { t } = useI18n();
  return (
    <Container className="grid min-h-[60vh] place-items-center py-16 text-center">
      <div className="animate-fade-up space-y-4">
        <p className="font-display text-8xl font-extrabold text-emerald-600 dark:text-emerald-400">404</p>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("nf.title")}</h1>
        <p className="text-slate-500 dark:text-slate-400">{t("nf.text")}</p>
        <Button as={Link} to="/">{t("nf.back")}</Button>
      </div>
    </Container>
  );
}