import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/auth/AuthShell.jsx";
import Button from "../components/ui/Button.jsx";
import { Alert } from "../components/ui/Feedback.jsx";
import { Field, Input } from "../components/ui/Field.jsx";
import Icon from "../components/ui/Icon.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { authService } from "../services/authService.js";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendCode(e) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authService.forgotPassword(email.trim());
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await authService.resetPassword({ email: email.trim(), code, password });
      toast.success(t("forgot.done"));
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div key={step} className="animate-fade-up">
        <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
          <Icon name={step === 1 ? "lock" : "mail"} className="h-7 w-7" />
        </span>

        {step === 1 ? (
          <>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("forgot.title")}</h1>
            <p className="mt-1 text-slate-500 dark:text-slate-400">{t("forgot.sub")}</p>
            <form onSubmit={sendCode} className="mt-8 space-y-4">
              <Field label={t("auth.email")}>
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
              </Field>
              <Alert>{error}</Alert>
              <Button type="submit" size="lg" className="w-full" loading={busy}>{t("forgot.send")}</Button>
            </form>
          </>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("forgot.check_title")}</h1>
            <p className="mt-1 text-slate-500 dark:text-slate-400">{t("forgot.sent", { email })}</p>
            <form onSubmit={reset} className="mt-8 space-y-4">
              <Field label={t("forgot.code")}>
                <Input required inputMode="numeric" maxLength={6} pattern="\d{6}" autoComplete="one-time-code" value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className="text-center font-display text-2xl font-extrabold tracking-[0.5em]" />
              </Field>
              <Field label={t("forgot.new_password")} hint={t("auth.password_hint")}>
                <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Field>
              <Alert>{error}</Alert>
              <Button type="submit" size="lg" className="w-full" loading={busy}>{t("forgot.reset")}</Button>
              <button type="button" onClick={sendCode} disabled={busy} className="w-full text-sm font-bold text-emerald-600 hover:underline disabled:opacity-50 dark:text-emerald-400">
                {t("forgot.resend")}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-bold text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400">{t("forgot.back")}</Link>
        </p>
      </div>
    </AuthShell>
  );
}