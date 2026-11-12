import { useI18n } from "../../context/I18nContext.jsx";
import Icon from "../ui/Icon.jsx";

export default function AuthShell({ children }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl lg:grid-cols-2">
      <div className="relative m-4 hidden overflow-hidden rounded-3xl bg-linear-to-br from-emerald-600 via-emerald-700 to-emerald-900 p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div aria-hidden className="absolute -right-10 -top-10 h-64 w-64 animate-blob rounded-full bg-amber-300/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-16 -left-10 h-72 w-72 animate-blob rounded-full bg-emerald-300/30 blur-3xl [animation-delay:-7s]" />
        <span className="relative mb-6 grid h-14 w-14 animate-float place-items-center rounded-2xl bg-white/15 backdrop-blur"><Icon name="bag" className="h-7 w-7" /></span>
        <h2 className="relative max-w-sm text-4xl font-extrabold leading-tight">{t("auth.side_title")}</h2>
        <p className="relative mt-3 max-w-sm text-emerald-100">{t("auth.side_text")}</p>
      </div>
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md animate-fade-up">{children}</div>
      </div>
    </div>
  );
}