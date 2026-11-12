import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Container from "../components/layout/Container.jsx";
import Button from "../components/ui/Button.jsx";
import { Alert, Skeleton } from "../components/ui/Feedback.jsx";
import { Field, Input, Textarea } from "../components/ui/Field.jsx";
import Icon from "../components/ui/Icon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { sellerService } from "../services/sellerService.js";
import { formatDate } from "../utils/format.js";

export default function SellerApplyPage() {
  const { user, refresh } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState({ storeName: "", description: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    refresh();
  }, []); 

  const profile = useAsync(
    () => sellerService.me().catch((e) => (e.status === 404 ? null : Promise.reject(e))),
    []
  );

  if (user.role === "SELLER") return <Navigate to="/seller" replace />;
  if (user.role === "ADMIN") return <Navigate to="/admin" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = { storeName: form.storeName.trim() };
      if (form.description.trim()) body.description = form.description.trim();
      await sellerService.apply(body);
      toast.success(t("apply.submitted"));
      profile.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const seller = profile.data;

  return (
    <Container className="max-w-xl animate-fade-in py-12">
      {profile.loading && !seller ? (
        <Skeleton className="h-72 w-full rounded-3xl" />
      ) : seller?.status === "PENDING" ? (
        <div className="animate-fade-up space-y-3 rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-900 dark:bg-amber-500/10">
          <span className="mx-auto grid h-16 w-16 animate-float place-items-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400"><Icon name="clock" className="h-8 w-8" /></span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{t("apply.pending_title")}</h1>
          <p className="text-slate-600 dark:text-slate-300">{t("apply.pending_text", { store: seller.storeName, date: formatDate(seller.createdAt) })}</p>
        </div>
      ) : (
        <div className="animate-fade-up rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"><Icon name="store" className="h-7 w-7" /></span>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("apply.title")}</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">{t("apply.sub")}</p>

          {seller?.status === "REJECTED" && (
            <div className="mt-5">
              <Alert>{t("apply.rejected", { reason: seller.rejectionReason || t("apply.no_reason") })}</Alert>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label={t("apply.store_name")} hint={t("apply.store_hint")}>
              <Input required minLength={2} maxLength={150} value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
            </Field>
            <Field label={t("apply.about")}>
              <Textarea rows={4} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <Alert>{error}</Alert>
            <Button type="submit" size="lg" className="w-full" loading={busy}>{t("apply.submit")}</Button>
          </form>
        </div>
      )}
    </Container>
  );
}