import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Button from "../components/ui/Button.jsx";
import { inputClass } from "../components/ui/Field.jsx";
import Icon from "../components/ui/Icon.jsx";
import { useI18n } from "./I18nContext.jsx";

const Ctx = createContext(null);

// confirm({ title, text, confirmLabel, tone: "danger", icon, input: { label } })
// resolves to false when cancelled, or { value } when confirmed.
export const useConfirm = () => useContext(Ctx);

export function ConfirmProvider({ children }) {
  const { t } = useI18n();
  const [dialog, setDialog] = useState(null);
  const [text, setText] = useState("");
  const resolver = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setText("");
        setDialog(options);
      }),
    []
  );

  const close = useCallback((ok, value = "") => {
    resolver.current?.(ok ? { value } : false);
    resolver.current = null;
    setDialog(null);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => { if (e.key === "Escape") close(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, close]);

  const danger = dialog?.tone === "danger";

  return (
    <Ctx.Provider value={confirm}>
      {children}
      {dialog && (
        <div className="fixed inset-0 z-[200] grid place-items-center p-4">
          <div className="absolute inset-0 animate-fade-in bg-slate-950/60 backdrop-blur-sm" onClick={() => close(false)} />
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="relative w-full max-w-sm animate-pop rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <span className={`mb-4 grid h-12 w-12 place-items-center rounded-2xl ${danger ? "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400" : "bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"}`}>
              <Icon name={dialog.icon ?? "alert"} className="h-6 w-6" />
            </span>
            <h2 id="confirm-title" className="text-xl font-extrabold text-slate-900 dark:text-white">{dialog.title}</h2>
            {dialog.text && <p className="mt-1 text-slate-600 dark:text-slate-400">{dialog.text}</p>}
            {dialog.input && (
              <label className="mt-4 block space-y-1.5">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{dialog.input.label}</span>
                <textarea rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
              </label>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" autoFocus onClick={() => close(false)}>{t("common.cancel")}</Button>
              <Button variant={danger ? "danger-solid" : "primary"} onClick={() => close(true, text.trim())}>
                {dialog.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}