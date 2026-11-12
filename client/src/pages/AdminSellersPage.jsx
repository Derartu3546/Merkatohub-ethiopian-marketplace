import { useState } from "react";
import Button from "../components/ui/Button.jsx";
import { Alert, Badge, EmptyState, Skeleton } from "../components/ui/Feedback.jsx";
import { useConfirm } from "../context/ConfirmContext.jsx";
import { useI18n } from "../context/I18nContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { adminService } from "../services/adminService.js";
import { formatDate } from "../utils/format.js";

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"];
const TONES = { PENDING: "amber", APPROVED: "emerald", REJECTED: "rose", SUSPENDED: "slate" };

export default function AdminSellersPage() {
  const { t } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const [status, setStatus] = useState("PENDING");
  const list = useAsync(() => adminService.sellers(status), [status]);
  const sellers = list.data ?? [];

  async function approve(seller) {
    try {
      await adminService.approve(seller.id);
      toast.success(t("ad.approved_toast"));
      list.reload();
    } catch (e) { toast.error(e.message); }
  }

  async function reject(seller) {
    const result = await confirm({
      title: t("ad.reject_title"),
      text: t("ad.reject_text"),
      confirmLabel: t("ad.reject"),
      tone: "danger",
      input: { label: t("ad.reason") }
    });
    if (!result) return;
    try {
      await adminService.reject(seller.id, result.value);
      toast.success(t("ad.rejected_toast"));
      list.reload();
    } catch (e) { toast.error(e.message); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{t("dash.sellers")}</h1>

      <div role="group" className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`rounded-full border px-4 py-1.5 text-sm font-bold transition-all duration-200 hover:-translate-y-0.5 ${
              status === s
                ? "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-600/25"
                : "border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}>
            {t(`st.${s}`)}
          </button>
        ))}
      </div>

      <Alert>{list.error}</Alert>
      {list.loading && !list.data && <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-32 w-full rounded-3xl" />)}</div>}
      {list.data && sellers.length === 0 && <EmptyState icon="users" title={t("ad.empty")} />}

      <div className="space-y-4">
        {sellers.map((s) => (
          <article key={s.id} className="animate-fade-up space-y-3 rounded-3xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{s.storeName}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {s.user.firstName} {s.user.lastName} · {s.user.email} · {t("ad.applied", { date: formatDate(s.createdAt) })}
                </p>
              </div>
              <Badge tone={TONES[s.status]}>{t(`st.${s.status}`)}</Badge>
            </header>
            {s.description && <p className="text-slate-600 dark:text-slate-300">{s.description}</p>}
            {s.rejectionReason && <p className="text-sm text-slate-500 dark:text-slate-400">{s.rejectionReason}</p>}
            {s.status === "PENDING" && (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => approve(s)}>{t("ad.approve")}</Button>
                <Button size="sm" variant="danger" onClick={() => reject(s)}>{t("ad.reject")}</Button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}