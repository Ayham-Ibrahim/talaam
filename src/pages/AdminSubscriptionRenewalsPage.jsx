import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Check, Download, Mail, Phone, StickyNote } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { Pagination } from "@/components/dashboard/Pagination";
import { SmoothSelect } from "@/components/dashboard/SmoothSelect";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  useAdminSubscriptionRenewals,
  useAdminSubscriptionRenewalsStats,
  useExportSubscriptionRenewals,
  useUpdateSubscriptionRenewal,
} from "@/hooks/useAdminSubscriptionRenewals";
import { saveBlob } from "@/lib/download";
import { formatDateTime } from "@/lib/formatters";
import { useT } from "@/hooks/useT";

const PAGE_SIZE = 20;

/** الحالات التي يختارها الأدمن — "جدّد" تلقائية من الباك فلا تظهر في القائمة المنسدلة */
const MANUAL_STATUSES = ["new", "contacted", "will_renew", "not_interested"];

const STATUS_STYLES = {
  new: "bg-accent-pink/10 text-accent-pink",
  contacted: "bg-primary-light text-primary",
  will_renew: "bg-[#FFF6E5] text-[#B8860B]",
  not_interested: "bg-line text-ink-soft",
  renewed: "bg-success-light text-success",
};

const RENEWED_AFTER = ["last_session", "ended", "reminder", "admin_alert"];

const key = (k) => `dashboard.adminRenewals.${k}`;

function StatTile({ label, value, hint }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-white p-4 text-right shadow-card">
      <span className="text-xs text-ink-soft">{label}</span>
      <span className="text-2xl font-bold text-ink">{value}</span>
      {hint && <span className="text-xs text-ink-soft">{hint}</span>}
    </div>
  );
}

function ContactCell({ student }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Link to={`/dashboard/admin/students/${student.id}`} className="font-semibold text-ink hover:text-primary">
        {student.name ?? "—"}
      </Link>
      {student.phone && (
        <a href={`tel:${student.phone}`} dir="ltr" className="flex items-center justify-end gap-1 text-xs text-ink-soft hover:text-primary">
          {student.phone}
          <Phone size={11} />
        </a>
      )}
      {student.email && (
        <a href={`mailto:${student.email}`} dir="ltr" className="flex items-center justify-end gap-1 text-xs text-ink-soft hover:text-primary">
          {student.email}
          <Mail size={11} />
        </a>
      )}
    </div>
  );
}

/** حالة المتابعة: قائمة منسدلة للأدمن، أو شارة "جدّد" ثابتة مع آخر رسالة سبقت التجديد */
function StatusCell({ renewal, onChange, disabled }) {
  const t = useT();

  if (renewal.follow_up_status === "renewed") {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className={`inline-flex items-center gap-1 rounded-pill px-3 py-1 text-xs font-bold ${STATUS_STYLES.renewed}`}>
          <Check size={12} />
          {t(key("status.renewed"))}
        </span>
        <span className="text-xs text-ink-soft">
          {formatDateTime(renewal.renewed_at)}
          {renewal.renewed_after && ` — ${t(key(`after.${renewal.renewed_after}`))}`}
        </span>
      </div>
    );
  }

  // select أصلي لا SmoothSelect: لوحة خياراته المطلقة تُقصّ داخل حاوية الجدول ذات overflow
  return (
    <select
      value={renewal.follow_up_status}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`rounded-pill border-0 px-3 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 ${STATUS_STYLES[renewal.follow_up_status] ?? ""}`}
    >
      {MANUAL_STATUSES.map((status) => (
        <option key={status} value={status}>
          {t(key(`status.${status}`))}
        </option>
      ))}
    </select>
  );
}

/** ملاحظة الأدمن: نص يُحفظ بزر صغير — لا حفظ مع كل حرف */
function NoteCell({ renewal, onSave, isSaving }) {
  const t = useT();
  const [draft, setDraft] = useState(renewal.note ?? "");
  const dirty = draft !== (renewal.note ?? "");

  return (
    <div className="flex items-start gap-2">
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={2}
        maxLength={2000}
        placeholder={t(key("notePlaceholder"))}
        className="w-48 resize-y rounded-btn border border-line bg-white p-2 text-xs text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
      {dirty && (
        <button
          type="button"
          onClick={() => onSave(draft)}
          disabled={isSaving}
          title={t(key("saveNote"))}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:opacity-50"
        >
          <StickyNote size={14} />
        </button>
      )}
    </div>
  );
}

/**
 * "لم يجدّدوا": كل اشتراك انتهى مع حالة متابعته — قائمة عمل يومية للتواصل مع الطلاب. بانتظار المتابعة
 * أولاً. "لا يرغب" توقف التذكيرات الآلية للطالب، و"جدّد" تُضبط تلقائياً بأول حجز جديد له.
 */
export function AdminSubscriptionRenewalsPage() {
  const t = useT();
  const { user } = useAuth();
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const range = { from: from || undefined, to: to || undefined };
  const listFilters = { ...range, status: status || undefined, search: search || undefined };
  const { data, isLoading, isError, refetch } = useAdminSubscriptionRenewals({ ...listFilters, page, per_page: PAGE_SIZE });
  const { data: stats } = useAdminSubscriptionRenewalsStats(range);
  const update = useUpdateSubscriptionRenewal();
  const exportRenewals = useExportSubscriptionRenewals();

  if (!user) return <Navigate to="/login" replace />;

  const renewals = data?.data ?? [];
  // تغيير أي فلتر يعيد للصفحة الأولى — وإلا قد تبقى على صفحة لا وجود لها في النتائج الجديدة
  const withPageReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  // نفس الفلاتر الظاهرة، كل الصفحات
  const handleExport = async () => {
    try {
      saveBlob(await exportRenewals.mutateAsync(listFilters), "subscription-renewals.xlsx");
    } catch (err) {
      window.alert(err?.message || t(key("exportFailed")));
    }
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t(key("title"))}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t(key("subtitle"))}</p>
          </div>
          <button
            type="button"
            disabled={exportRenewals.isPending}
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
          >
            <Download size={16} />
            {exportRenewals.isPending ? t(key("exporting")) : t(key("exportExcel"))}
          </button>
        </div>

        {stats && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label={t(key("statRate"))} value={`${stats.renewal_rate}%`} hint={`${stats.renewed} / ${stats.total}`} />
            <StatTile label={t(key("statPending"))} value={stats.pending} />
            <StatTile label={t(key("statNotInterested"))} value={stats.not_interested} />
            <StatTile
              label={t(key("statByMessage"))}
              value={stats.renewed}
              hint={RENEWED_AFTER.map((stage) => `${t(key(`after.${stage}`))}: ${stats.renewed_after?.[stage] ?? 0}`).join(" · ")}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => withPageReset(setSearch)(e.target.value)}
            placeholder={t(key("searchPlaceholder"))}
            className="w-full max-w-xs rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <SmoothSelect
            className="max-w-xs"
            value={status}
            onChange={withPageReset(setStatus)}
            options={[
              { value: "pending", label: t(key("filterPending")) },
              ...[...MANUAL_STATUSES, "renewed"].map((s) => ({ value: s, label: t(key(`status.${s}`)) })),
              { value: "", label: t(key("filterAll")) },
            ]}
          />
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            {t(key("from"))}
            <input
              type="date"
              value={from}
              onChange={(e) => withPageReset(setFrom)(e.target.value)}
              className="rounded-btn border border-line bg-white p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-soft">
            {t(key("to"))}
            <input
              type="date"
              value={to}
              onChange={(e) => withPageReset(setTo)(e.target.value)}
              className="rounded-btn border border-line bg-white p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        {update.isError && (
          <div className="rounded-2xl bg-[#FDF0F0] p-3 text-right text-sm font-medium text-[#C03A2B]">
            {update.error?.response?.data?.message || t(key("saveError"))}
          </div>
        )}

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : renewals.length === 0 ? (
          <EmptyState title={t(key("empty"))} />
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
            <table className="w-full min-w-[1080px] text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="px-4 py-4 text-right font-bold text-ink">{t(key("colStudent"))}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t(key("colTeacherPackage"))}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t(key("colEndedAt"))}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t(key("colMessages"))}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t(key("colStatus"))}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t(key("colNote"))}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {renewals.map((renewal, i) => (
                  <tr key={renewal.id} className={i % 2 === 1 ? "bg-[#FAFBFD]" : ""}>
                    <td className="px-4 py-4 text-right">
                      <ContactCell student={renewal.student} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col gap-0.5">
                        <Link to={`/dashboard/admin/teachers/${renewal.teacher.id}`} className="font-semibold text-ink hover:text-primary">
                          {renewal.teacher.name ?? "—"}
                        </Link>
                        <span className="text-xs text-ink-soft">{renewal.package.title ?? "—"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-ink">{formatDateTime(renewal.ended_at)}</span>
                        <span className="text-xs text-ink-soft">
                          {t(key("daysAgo")).replace("{n}", renewal.days_since_ended)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right text-xs text-ink-soft">
                      <div className="flex flex-col gap-0.5">
                        <span>
                          {t(key("reminder"))}: {renewal.reminder_sent_at ? formatDateTime(renewal.reminder_sent_at) : "—"}
                        </span>
                        <span>
                          {t(key("adminAlert"))}: {renewal.admin_alerted_at ? formatDateTime(renewal.admin_alerted_at) : "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <StatusCell
                        renewal={renewal}
                        disabled={update.isPending}
                        onChange={(value) => update.mutate({ id: renewal.id, follow_up_status: value })}
                      />
                      {renewal.followed_up_by && (
                        <div className="mt-1 text-xs text-ink-soft">
                          {renewal.followed_up_by} — {formatDateTime(renewal.followed_up_at)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <NoteCell
                        key={`${renewal.id}-${renewal.note ?? ""}`}
                        renewal={renewal}
                        isSaving={update.isPending}
                        onSave={(note) => update.mutate({ id: renewal.id, note: note || null })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-center">
          <Pagination page={data?.currentPage ?? page} totalPages={data?.lastPage ?? 1} onChange={setPage} />
        </div>
      </div>
    </AdminDashboardLayout>
  );
}
