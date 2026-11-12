import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import Icon from "../components/ui/Icon.jsx";

const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

const STYLES = {
  success: "border-emerald-300 bg-emerald-50/95 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-100",
  error: "border-rose-300 bg-rose-50/95 text-rose-900 dark:border-rose-800 dark:bg-rose-950/95 dark:text-rose-100"
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const nextId = useRef(0);

  const remove = useCallback((id) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback((kind, message) => {
    const id = ++nextId.current;
    setItems((l) => [...l, { id, kind, message }]);
    setTimeout(() => remove(id), 4000);
  }, [remove]);

  const api = useMemo(() => ({ success: (m) => push("success", m), error: (m) => push("error", m) }), [push]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end">
        {items.map((t) => (
          <div key={t.id} role="status" className={`pointer-events-auto flex max-w-sm animate-fade-up items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl backdrop-blur ${STYLES[t.kind]}`}>
            <Icon name={t.kind === "success" ? "check" : "alert"} className="h-5 w-5 shrink-0" />
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}