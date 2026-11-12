import { Spinner } from "./Feedback.jsx";

const VARIANTS = {
  primary: "bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 hover:shadow-emerald-500/40",
  accent: "bg-amber-400 text-slate-900 shadow-lg shadow-amber-400/30 hover:bg-amber-300 hover:shadow-amber-300/50",
  outline: "border border-slate-300 text-slate-800 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:text-slate-100 dark:hover:border-emerald-400 dark:hover:text-emerald-400",
  ghost: "text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800",
  danger: "border border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/60",
 "danger-solid": "bg-rose-600 text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500",
};

const SIZES = {
  sm: "px-3.5 py-1.5 text-sm",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base"
};

// Use as={Link} to="/path" to render a router link that looks like a button.
export default function Button({ as: Tag = "button", variant = "primary", size = "md", loading = false, disabled = false, className = "", children, ...rest }) {
  const extra = Tag === "button" ? { disabled: disabled || loading, type: "button" } : {};
  return (
    <Tag
      {...extra}
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 disabled:pointer-events-none disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </Tag>
  );
}