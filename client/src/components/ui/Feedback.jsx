import Icon from "./Icon.jsx";

export function Spinner({ className = "h-5 w-5" }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
      <path fill="currentColor" className="opacity-75" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function Skeleton({ className = "" }) {
  return (
    <div className={`animate-shimmer rounded-xl bg-linear-to-r from-slate-200 via-slate-100 to-slate-200 bg-[length:200%_100%] dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 ${className}`} />
  );
}

const TONES = {
  emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  rose: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  sky: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  violet: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
  slate: "bg-slate-200 text-slate-700 dark:bg-slate-700/50 dark:text-slate-300"
};

export function Badge({ tone = "slate", children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${TONES[tone]}`}>{children}</span>;
}

export function Alert({ kind = "error", children }) {
  if (!children) return null;
  const style = kind === "error"
    ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
    : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`flex animate-fade-in items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${style}`}>
      <Icon name={kind === "error" ? "alert" : "check"} className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ icon = "bag", title, text, action }) {
  return (
    <div className="mx-auto flex max-w-md animate-fade-up flex-col items-center gap-3 rounded-3xl border border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-700">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
        <Icon name={icon} className="h-8 w-8" />
      </span>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
      {text && <p className="text-slate-500 dark:text-slate-400">{text}</p>}
      {action}
    </div>
  );
}