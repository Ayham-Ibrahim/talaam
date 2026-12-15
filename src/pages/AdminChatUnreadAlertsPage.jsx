import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { CheckCheck, Clock, Eye, Mail, Phone, ShieldOff } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { ChatUnreadAlertDetailsModal } from "@/components/dashboard/admin/ChatUnreadAlertDetailsModal";
import { Pagination } from "@/components/dashboard/Pagination";
import { SmoothSelect } from "@/components/dashboard/SmoothSelect";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useAdminChatUnreadAlerts } from "@/hooks/useAdminChatUnreadAlerts";
import { formatDateTime } from "@/lib/formatters";
import { useT } from "@/hooks/useT";

const PAGE_SIZE = 20;

/** رابط ملف مقدّم الخدمة في لوحة الأدمن — المعلم أو الداعم المستقل */
const providerProfilePath = (provider) =>
  provider.profile_id
    ? `/dashboard/admin/${provider.role === "teacher" ? "teachers" : "academic-supporters"}/${provider.profile_id}`
    : null;

function PersonCell({ person, to }) {
  return (
    <div className="flex flex-col gap-0.5">
      {to ? (
        <Link to={to} className="font-semibold text-ink hover:text-primary">
          {person.name ?? "—"}
        </Link>
      ) : (
        <span className="font-semibold text-ink">{person.name ?? "—"}</span>
      )}
      {person.phone && (
        <a href={`tel:${person.phone}`} dir="ltr" className="flex items-center justify-end gap-1 text-xs text-ink-soft hover:text-primary">
          {person.phone}
          <Phone size={11} />
        </a>
      )}
      {person.email && (
        <a href={`mailto:${person.email}`} dir="ltr" className="flex items-center justify-end gap-1 text-xs text-ink-soft hover:text-primary">
          {person.email}
          <Mail size={11} />
        </a>
      )}
    </div>
  );
}

function StatusCell({ alert }) {
  const t = useT();

  if (!alert.resolved_at) {
    return (
      <span className="inline-flex items-center gap-1 rounded-pill bg-accent-pink/10 px-3 py-1 text-xs font-bold text-accent-pink">
        <Clock size={12} />
        {t("dashboard.adminChatUnreadAlerts.statusOpen")}
      </span>
    );
  }

  const blocked = alert.resolution === "blocked";
  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center gap-1 rounded-pill px-3 py-1 text-xs font-bold ${
          blocked ? "bg-line text-ink-soft" : "bg-success-light text-success"
        }`}
      >
        {blocked ? <ShieldOff size={12} /> : <CheckCheck size={12} />}
        {t(blocked ? "dashboard.adminChatUnreadAlerts.statusBlocked" : "dashboard.adminChatUnreadAlerts.statusRead")}
      </span>
      <span className="text-xs text-ink-soft">{formatDateTime(alert.resolved_at)}</span>
    </div>
  );
}

/**
 * تنبيهات الإدارة عن رسائل طلاب لم يقرأها المعلم/الداعم بعد مهلة chat_unread_admin_alert_hours.
 * بلا نص الرسائل: اطلاع الأدمن على المحادثة من شكوى مرتبطة بها فقط.
 */
export function AdminChatUnreadAlertsPage() {
  const t = useT();
  const { user } = useAuth();
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useAdminChatUnreadAlerts({
    status: status || undefined,
    search: search || undefined,
    page,
    per_page: PAGE_SIZE,
  });

  if (!user) return <Navigate to="/login" replace />;

  const alerts = data?.data ?? [];
  // تغيير الفلتر أو البحث يعيد للصفحة الأولى — وإلا قد تبقى على صفحة لا وجود لها في النتائج الجديدة
  const changeStatus = (value) => {
    setStatus(value);
    setPage(1);
  };
  const changeSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="text-right">
          <h1 className="text-xl font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.title")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t("dashboard.adminChatUnreadAlerts.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
            placeholder={t("dashboard.adminChatUnreadAlerts.searchPlaceholder")}
            className="w-full max-w-xs rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <SmoothSelect
            className="max-w-xs"
            value={status}
            onChange={changeStatus}
            options={[
              { value: "open", label: t("dashboard.adminChatUnreadAlerts.filterOpen") },
              { value: "resolved", label: t("dashboard.adminChatUnreadAlerts.filterResolved") },
              { value: "", label: t("dashboard.adminChatUnreadAlerts.filterAll") },
            ]}
          />
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <EmptyState title={t("dashboard.adminChatUnreadAlerts.empty")} />
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colProvider")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colStudent")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colUnreadSince")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colCount")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colReminder")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colAlertedAt")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colStatus")}</th>
                  <th className="px-4 py-4 text-right font-bold text-ink">{t("dashboard.adminChatUnreadAlerts.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {alerts.map((alert, i) => (
                  <tr key={alert.id} className={i % 2 === 1 ? "bg-[#FAFBFD]" : ""}>
                    <td className="px-4 py-4 text-right">
                      <PersonCell person={alert.provider} to={providerProfilePath(alert.provider)} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <PersonCell
                        person={alert.student}
                        to={alert.student.student_id ? `/dashboard/admin/students/${alert.student.student_id}` : null}
                      />
                    </td>
                    <td className="px-4 py-4 text-right text-ink-soft">{formatDateTime(alert.unread_since)}</td>
                    <td className="px-4 py-4 text-right font-semibold text-ink">{alert.unread_count}</td>
                    <td className="px-4 py-4 text-right text-ink-soft">
                      {alert.reminder_sent_at ? formatDateTime(alert.reminder_sent_at) : "—"}
                    </td>
                    <td className="px-4 py-4 text-right text-ink-soft">{formatDateTime(alert.alerted_at)}</td>
                    <td className="px-4 py-4 text-right">
                      <StatusCell alert={alert} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(alert.id)}
                        title={t("dashboard.adminChatUnreadAlerts.viewDetails")}
                        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:opacity-70"
                      >
                        <Eye size={16} />
                        {t("dashboard.adminChatUnreadAlerts.viewDetails")}
                      </button>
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

      {selectedId && <ChatUnreadAlertDetailsModal alertId={selectedId} onClose={() => setSelectedId(null)} />}
    </AdminDashboardLayout>
  );
}
