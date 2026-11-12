import { useI18n } from "../../context/I18nContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import Icon from "../ui/Icon.jsx";

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const { t } = useI18n();
  const dark = theme === "dark";
  return (
    <button
      onClick={toggle}
      aria-label={dark ? t("nav.theme_light") : t("nav.theme_dark")}
      className="relative grid h-10 w-10 place-items-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-amber-500 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      <Icon name="sun" className={`absolute h-5 w-5 transition-all duration-500 ${dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`} />
      <Icon name="moon" className={`absolute h-5 w-5 transition-all duration-500 ${dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} />
    </button>
  );
}