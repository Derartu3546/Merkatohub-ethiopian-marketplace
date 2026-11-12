import { Link, NavLink, Outlet } from "react-router-dom";
import { useI18n } from "../../context/I18nContext.jsx";
import Icon from "../ui/Icon.jsx";
import Container from "./Container.jsx";

const itemClass = ({ isActive }) =>
  `flex shrink-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-bold transition-all duration-200 ${
    isActive
      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/25"
      : "text-slate-600 hover:bg-slate-200/70 lg:hover:translate-x-0.5 dark:text-slate-300 dark:hover:bg-slate-800"
  }`;

export default function DashboardLayout({ title, links }) {
  const { t } = useI18n();
  return (
    <Container className="grid gap-6 py-8 lg:grid-cols-[15rem_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 px-2 font-display text-xl font-extrabold text-slate-900 dark:text-white">{title}</p>
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:px-0">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={itemClass}>
              <Icon name={l.icon} className="h-4 w-4" /> {l.label}
            </NavLink>
          ))}
          <Link to="/shop" className="flex shrink-0 items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400">
            <Icon name="arrow" className="h-4 w-4 rotate-180" /> {t("dash.back")}
          </Link>
        </nav>
      </aside>
      <section className="min-w-0 animate-fade-in"><Outlet /></section>
    </Container>
  );
}