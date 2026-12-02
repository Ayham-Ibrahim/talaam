import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { BarChart3, Download, Wallet, Calendar } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTeacherSessionsReport, useExportTeacherSessionsReport } from '@/hooks/useReports';
// أرقام إنجليزية (Latin) في هذا التقرير — لا بالأرقام العربية الافتراضية لبقية اللوحة
import { formatPrice, formatLatinNumber as formatNumber } from '@/lib/formatters';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';

/**
 * تقرير "كل مدرس: عدد الحصص والعائد" — للأدمن والمحاسب (variant). كل الأرقام من
 * TeacherSessionsReportService بالباك، على نفس حساب كشوف المستحقات (الحضور التلقائي،
 * النسبة، السقف، التسويات) — مستحق المعلم = المُدرَج في كشوف + ما لم يُدرَج بعد.
 */
const REPORT_COLUMNS = [
  'teacher',
  'sessionsCount',
  // جلسات باقات الحملة — مغطاة براتب المعلم الثابت، خارج مستحقه، وقيمتها ضمن عائد المنصة
  'campaignSessionsCount',
  'studentNoShowCount',
  'teacherAbsentCount',
  'teacherRevenue',
  'inPayoutsAmount',
  'notInPayoutsAmount',
  'settlementsAmount',
  'platformRevenue',
];

export function TeacherSessionsReportPage({ variant = 'admin' }) {
  const t = useT();
  const { user } = useAuth();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({});

  const { data, isLoading, isError, refetch } = useTeacherSessionsReport(appliedFilters);
  const exportReport = useExportTeacherSessionsReport();

  if (!user) return <Navigate to="/login" replace />;

  const rows = data?.rows ?? [];
  const totals = data?.totals ?? { sessionsCount: 0, teacherRevenue: 0, inPayoutsAmount: 0, notInPayoutsAmount: 0, platformRevenue: 0 };

  const handleApplyFilters = () => setAppliedFilters({ from: from || undefined, to: to || undefined });

  const handleExport = async () => {
    try {
      const blob = await exportReport.mutateAsync(appliedFilters);
      saveBlob(blob, 'teacher-sessions-report.xlsx');
    } catch (err) {
      window.alert(err?.message || t('dashboard.teacherSessionsReport.exportFailed'));
    }
  };

  return (
    <AdminDashboardLayout variant={variant}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t('dashboard.teacherSessionsReport.title')}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t('dashboard.teacherSessionsReport.subtitle')}</p>
          </div>
          <button
            type="button"
            disabled={exportReport.isPending}
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
          >
            <Download size={16} />
            {exportReport.isPending ? t('dashboard.teacherSessionsReport.exporting') : t('dashboard.teacherSessionsReport.exportExcel')}
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-card">
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{t('dashboard.teacherSessionsReport.fromLabel')}</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{t('dashboard.teacherSessionsReport.toLabel')}</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <button
            type="button"
            onClick={handleApplyFilters}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <Calendar size={16} />
            {t('dashboard.teacherSessionsReport.apply')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          <StatCard
            icon={BarChart3}
            bg="#EDF0F5"
            color="#4B6898"
            label={t('dashboard.teacherSessionsReport.totalSessions')}
            value={formatNumber(totals.sessionsCount)}
            hint={t('dashboard.teacherSessionsReport.cardHints.totalSessions')}
          />
          <StatCard
            icon={Wallet}
            bg="#E3F5EC"
            color="#2E9E6B"
            label={t('dashboard.teacherSessionsReport.totalPlatformRevenue')}
            value={formatPrice(totals.platformRevenue)}
            hint={t('dashboard.teacherSessionsReport.cardHints.totalPlatformRevenue')}
          />
          <StatCard
            icon={Wallet}
            bg="#F0FAFD"
            color="#2F80ED"
            label={t('dashboard.teacherSessionsReport.totalTeacherRevenue')}
            value={formatPrice(totals.teacherRevenue)}
            hint={t('dashboard.teacherSessionsReport.cardHints.totalTeacherRevenue')}
          />
          <StatCard
            icon={Wallet}
            bg="#E3F5EC"
            color="#2E9E6B"
            label={t('dashboard.teacherSessionsReport.totalInPayouts')}
            value={formatPrice(totals.inPayoutsAmount)}
            hint={t('dashboard.teacherSessionsReport.cardHints.totalInPayouts')}
          />
          <StatCard
            icon={Wallet}
            bg="#FEF3E2"
            color="#B7791F"
            label={t('dashboard.teacherSessionsReport.totalNotInPayouts')}
            value={formatPrice(totals.notInPayoutsAmount)}
            hint={t('dashboard.teacherSessionsReport.cardHints.totalNotInPayouts')}
          />
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title={t('dashboard.teacherSessionsReport.empty')} />
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
            <table className="w-full min-w-[1000px] text-sm">
              <thead>
                <tr className="border-b border-line text-right">
                  {REPORT_COLUMNS.map((col) => (
                    <th key={col} className="px-4 py-3 font-bold text-ink">
                      {t(`dashboard.teacherSessionsReport.cols.${col}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row, i) => (
                  <tr key={row.teacherId} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                    <td className="px-4 py-3 font-semibold text-ink">{row.teacherName ?? '—'}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatNumber(row.sessionsCount)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatNumber(row.campaignSessionsCount ?? 0)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatNumber(row.studentNoShowCount)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatNumber(row.teacherAbsentCount)}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{formatPrice(row.teacherRevenue)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatPrice(row.inPayoutsAmount)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatPrice(row.notInPayoutsAmount)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatPrice(row.settlementsAmount)}</td>
                    <td className="px-4 py-3 font-semibold text-success">{formatPrice(row.platformRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  );
}

/** بطاقة إحصائية: الأيقونة والعنوان في صف، والقيمة والشرح بعرض البطاقة كاملاً كي لا تنضغط أو تُقصّ عند التكبير. */
function StatCard({ icon: Icon, bg, color, label, value, hint }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#F2F2F7] bg-white p-4 text-right shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ background: bg }}>
          <Icon size={24} style={{ color }} />
        </div>
        <div className="min-w-0 text-sm font-bold leading-5 text-[#2D2D2D]">{label}</div>
      </div>
      <div className="break-words text-2xl font-bold text-[#2D2D2D]">{value}</div>
      <div className="text-xs leading-5 text-ink-soft">{hint}</div>
    </div>
  );
}
