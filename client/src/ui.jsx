import { Navigate, useLocation } from "react-router-dom";
import { useStore } from "./store.jsx";

export const money = (v, c = "ETB") =>
  `${c} ${Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const date = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const LABELS = { ACTIVE: "Live", PENDING: "Pending" };
const sentence = (s) => s.charAt(0) + s.slice(1).toLowerCase();

export function Chip({ status, label }) {
  return <span className={`chip ${status.toLowerCase()}`}>{label ?? LABELS[status] ?? sentence(status)}</span>;
}

export function Notice({ kind = "error", children }) {
  if (!children) return null;
  return <p role={kind === "error" ? "alert" : "status"} className={`notice ${kind}`}>{children}</p>;
}

export function Thumb({ images, name }) {
  const first = images?.[0];
  return first?.imageUrl
    ? <img className="thumb" src={first.imageUrl} alt={first.altText || name} loading="lazy" />
    : <div className="thumb blank" aria-hidden="true">{name?.[0]?.toUpperCase()}</div>;
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Pager({ page, pages, onPage }) {
  if (!pages || pages < 2) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <button className="btn ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn ghost" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  );
}

export function Protected({ roles, children }) {
  const { user, ready } = useStore();
  const loc = useLocation();
  if (!ready) return <p className="muted">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
