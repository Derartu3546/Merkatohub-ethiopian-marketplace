import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useConfirm } from "../../context/ConfirmContext.jsx";
import { useI18n } from "../../context/I18nContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import Button from "../ui/Button.jsx";
import Icon from "../ui/Icon.jsx";
import Container from "./Container.jsx";
import LanguageSwitcher from "./LanguageSwitcher.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

const desktopLink = ({ isActive }) =>
  `relative py-2 text-sm font-bold transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-emerald-500 after:transition-transform after:duration-300 ${
    isActive
      ? "text-emerald-600 after:scale-x-100 dark:text-emerald-400"
      : "text-slate-600 after:scale-x-0 hover:text-slate-900 hover:after:scale-x-100 dark:text-slate-300 dark:hover:text-white"
  }`;

const mobileLink = ({ isActive }) =>
  `block rounded-xl px-4 py-3 text-base font-bold transition-colors ${
    isActive
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
  }`;

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { t } = useI18n();
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const dashboardPath = user?.role === "SELLER" ? "/seller" : user?.role === "ADMIN" ? "/admin" : null;
  const links = [
    { to: "/shop", label: t("nav.shop") },
    ...(user ? [{ to: "/orders", label: t("nav.orders") }] : []),
    ...(dashboardPath ? [{ to: dashboardPath, label: t("nav.dashboard") }] : []),
    ...(user?.role === "CUSTOMER" ? [{ to: "/sell", label: t("nav.sell") }] : [])
  ];

  async function handleLogout() {
    const ok = await confirm({
      title: t("logout.title"),
      text: t("logout.text"),
      confirmLabel: t("logout.confirm"),
      icon: "logout"
    });
    if (!ok) return;
    await logout();
    toast.success(t("logout.done"));
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-950/75">
      <Container className="flex h-16 items-center gap-2 sm:gap-3">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-linear-to-br from-emerald-500 to-emerald-700 font-display text-lg font-extrabold text-white shadow-lg shadow-emerald-600/30 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">M</span>
          <span className="hidden font-display text-xl font-extrabold tracking-tight text-slate-900 min-[420px]:inline dark:text-white">
            Merkato<span className="text-emerald-600 dark:text-emerald-400">Hub</span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-8 hidden gap-7 md:flex">
          {links.map((l) => <NavLink key={l.to} to={l.to} className={desktopLink}>{l.label}</NavLink>)}
        </nav>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
          <Link to="/cart" aria-label={`${t("nav.cart")}, ${count}`} className="relative grid h-10 w-10 place-items-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-emerald-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-400">
            <Icon name="cart" />
            {count > 0 && (
              <span key={count} className="absolute -right-0.5 -top-0.5 grid min-w-5 animate-pop place-items-center rounded-full bg-amber-400 px-1 text-[11px] font-extrabold text-slate-900">{count}</span>
            )}
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-sm font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" title={`${user.firstName} ${user.lastName}`}>
                  {user.firstName[0]?.toUpperCase()}
                </span>
                <Button variant="ghost" size="sm" onClick={handleLogout}>{t("nav.logout")}</Button>
              </>
            ) : (
              <>
                <Button as={Link} to="/login" variant="ghost" size="sm">{t("nav.login")}</Button>
                <Button as={Link} to="/register" size="sm">{t("nav.signup")}</Button>
              </>
            )}
          </div>

          <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t("nav.menu")} className="grid h-10 w-10 place-items-center rounded-full text-slate-700 transition hover:bg-slate-200/70 md:hidden dark:text-slate-200 dark:hover:bg-slate-800">
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </Container>

      <div className={`grid transition-all duration-300 md:hidden ${open ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}>
        <div className="overflow-hidden">
          <Container className="space-y-1 pb-4 pt-1">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={mobileLink}>{l.label}</NavLink>)}
            <div className="flex gap-2 pt-3">
              {user ? (
                <Button variant="outline" className="w-full" onClick={handleLogout}>
                  <Icon name="logout" className="h-4 w-4" /> {t("nav.logout")} ({user.firstName})
                </Button>
              ) : (
                <>
                  <Button as={Link} to="/login" variant="outline" className="flex-1">{t("nav.login")}</Button>
                  <Button as={Link} to="/register" className="flex-1">{t("nav.signup")}</Button>
                </>
              )}
            </div>
          </Container>
        </div>
      </div>
    </header>
  );
}