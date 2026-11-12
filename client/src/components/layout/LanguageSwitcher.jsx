import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../context/I18nContext.jsx";
import { LANGUAGES } from "../../i18n/index.js";
import Icon from "../ui/Icon.jsx";

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const current = LANGUAGES.find((l) => l.code === lang);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("nav.language")}
        className="flex h-10 items-center gap-1 rounded-full px-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-200/70 hover:text-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
      >
        <Icon name="globe" className="h-5 w-5" />
        <span className="hidden sm:inline">{current.short}</span>
        <Icon name="chevron" className={`hidden h-4 w-4 transition-transform duration-300 sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul role="menu" className="absolute right-0 z-50 mt-2 w-48 origin-top-right animate-pop overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button
                role="menuitem"
                onClick={() => { setLang(l.code); setOpen(false); }}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm font-semibold transition-colors ${
                  l.code === lang
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {l.label}
                {l.code === lang && <Icon name="check" className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}