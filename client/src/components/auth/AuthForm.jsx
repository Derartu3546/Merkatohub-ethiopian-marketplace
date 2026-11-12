import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useI18n } from "../../context/I18nContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { isValidName, sanitizeName } from "../../utils/validation.js";
import Button from "../ui/Button.jsx";
import { Alert } from "../ui/Feedback.jsx";
import { Field, Input } from "../ui/Field.jsx";
import AuthShell from "./AuthShell.jsx";

export default function AuthForm({ mode }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? "/";

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [nameWarning, setNameWarning] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Digits and symbols are removed as the person types, with a hint explaining why.
  const setName = (key) => (e) => {
    const raw = e.target.value;
    const clean = sanitizeName(raw);
    setNameWarning(clean !== raw);
    setForm({ ...form, [key]: clean });
  };

  function destinationFor(user) {
    if (from !== "/") return from;
    if (user.role === "ADMIN") return "/admin";
    if (user.role === "SELLER") return "/seller";
    return "/";
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    if (!isLogin && (!isValidName(form.firstName) || !isValidName(form.lastName))) {
      setError(t("auth.name_letters"));
      return;
    }

    setBusy(true);
    try {
      const user = isLogin
        ? await login({ email: form.email, password: form.password })
        : await register(form);
      toast.success(t("auth.welcome", { name: user.firstName }));
      navigate(destinationFor(user), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
        {isLogin ? t("auth.login_title") : t("auth.register_title")}
      </h1>
      <p className="mt-1 text-slate-500 dark:text-slate-400">
        {isLogin ? t("auth.login_sub") : t("auth.register_sub")}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        {!isLogin && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("auth.first_name")}>
                <Input required value={form.firstName} onChange={setName("firstName")} autoComplete="given-name" />
              </Field>
              <Field label={t("auth.last_name")}>
                <Input required value={form.lastName} onChange={setName("lastName")} autoComplete="family-name" />
              </Field>
            </div>
            {nameWarning && (
              <p className="animate-fade-in text-xs font-semibold text-amber-600 dark:text-amber-400">{t("auth.name_letters")}</p>
            )}
          </>
        )}

        <Field label={t("auth.email")}>
          <Input type="email" required value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" />
        </Field>

        <Field label={t("auth.password")} hint={isLogin ? undefined : t("auth.password_hint")}>
          <Input type="password" required minLength={isLogin ? 1 : 8} value={form.password} onChange={set("password")} autoComplete={isLogin ? "current-password" : "new-password"} />
        </Field>

        {isLogin && (
          <div className="text-right">
            <Link to="/forgot-password" className="text-sm font-bold text-emerald-600 hover:underline dark:text-emerald-400">{t("auth.forgot")}</Link>
          </div>
        )}

        <Alert>{error}</Alert>
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          {isLogin ? t("nav.login") : t("auth.register_btn")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
        {isLogin ? t("auth.new_here") : t("auth.have_account")}{" "}
        <Link to={isLogin ? "/register" : "/login"} state={{ from }} className="font-bold text-emerald-600 hover:underline dark:text-emerald-400">
          {isLogin ? t("auth.create_link") : t("nav.login")}
        </Link>
      </p>
    </AuthShell>
  );
}