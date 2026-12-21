import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Calendar, Download, GraduationCap, Layers, PlayCircle, Search, Users, Wallet } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTeacherStudentsReport, useExportTeacherStudentsReport } from '@/hooks/useReports';
import { formatPrice, formatLatinNumber as formatNumber } from '@/lib/formatters';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';

/**
 * تقرير "طلاب المعلمين المشتركون" (الأدمن): من دفع اشتراكاً عند كل معلم خلال فترة بالأشهر —
 * جدول واحد مجمّع حسب المعلم (خلية المعلم مدموجة على صفوف طلابه)، وصف واحد لكل طالب وباقاته
 * مجموعة داخله فلا يتكرر، وإجمالي واحد بآخره. الأرقام من
 * TeacherStudentsReportService بالباك، والتصدير بنفس الفلاتر المطبّقة.
 */
const COLUMNS = ['teacher', 'student', 'contact', 'packages', 'subjects', 'sessions', 'amount'];

const inputClass =
  'rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

export function TeacherStudentsReportPage() {
  const t = useT();
  const { user } = useAuth();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({});
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, refetch } = useTeacherStudentsReport(appliedFilters);
  const exportReport = useExportTeacherStudentsReport();

  // البحث يصفّي الطلاب داخل كل معلم ويُخفي المعلم الذي لم يبقَ له طالب
  const groups = useMemo(() => {
    const all = data?.groups ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all
      .map((group) => ({
        ...group,
        rows: group.rows.filter((row) => [row.studentName, row.email, row.phone].some((v) => v && String(v).toLowerCase().includes(q))),
      }))
      .filter((group) => group.rows.length > 0);
  }, [data, search]);

  if (!user) return <Navigate to="/login" replace />;

  const totals = data?.totals ?? { teachersCount: 0, studentsCount: 0, subscriptionsCount: 0, sessionsUsed: 0, amountPaid: 0 };
  const teacherOptions = [{ value: '', label: t('dashboard.teacherStudentsReport.allTeachers') }, ...(data?.teacherOptions ?? [])];
  // اختيار المعلم يُطبَّق فوراً، والأشهر بزر "تطبيق" (حتى لا يُرسل طلب عند كل تعديل جزئي)
  const handleTeacherChange = (value) => {
    setTeacherId(value);
    setAppliedFilters((prev) => ({ ...prev, teacherId: value || undefined }));
  };
  const handleApply = () => setAppliedFilters({ from: from || undefined, to: to || undefined, teacherId: teacherId || undefined });
  const handleReset = () => {
    setFrom('');
    setTo('');
    setTeacherId('');
    setAppliedFilters({});
  };

  const handleExport = async () => {
    try {
      const blob = await exportReport.mutateAsync(appliedFilters);
      saveBlob(blob, 'teacher-students-report.xlsx');
    } catch (err) {
      window.alert(err?.message || t('dashboard.teacherStudentsReport.exportFailed'));
    }
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t('dashboard.teacherStudentsReport.title')}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t('dashboard.teacherStudentsReport.subtitle')}</p>
          </div>
          <button
            type="button"
            disabled={exportReport.isPending}
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
          >
            <Download size={16} />
            {exportReport.isPending ? t('dashboard.teacherStudentsReport.exporting') : t('dashboard.teacherStudentsReport.exportExcel')}
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-card">
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{t('dashboard.teacherStudentsReport.fromLabel')}</span>
            <input type="month" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{t('dashboard.teacherStudentsReport.toLabel')}</span>
            <input type="month" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={inputClass} />
          </label>
          <div className="flex min-w-[240px] flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{t('dashboard.teacherStudentsReport.teacherLabel')}</span>
            <SmoothSelect value={teacherId} onChange={handleTeacherChange} options={teacherOptions} placeholder={t('dashboard.teacherStudentsReport.allTeachers')} />
          </div>
          <button
            type="button"
            onClick={handleApply}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <Calendar size={16} />
            {t('dashboard.teacherStudentsReport.apply')}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30"
          >
            {t('dashboard.teacherStudentsReport.reset')}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard icon={Users} bg="#EDF0F5" color="#4B6898" label={t('dashboard.teacherStudentsReport.stats.students')} value={formatNumber(totals.studentsCount)} />
          <StatCard icon={Layers} bg="#F0FAFD" color="#2F80ED" label={t('dashboard.teacherStudentsReport.stats.subscriptions')} value={formatNumber(totals.subscriptionsCount)} />
          <StatCard icon={PlayCircle} bg="#FEF3E2" color="#B7791F" label={t('dashboard.teacherStudentsReport.stats.sessionsUsed')} value={formatNumber(totals.sessionsUsed)} />
          <StatCard icon={Wallet} bg="#E3F5EC" color="#2E9E6B" label={t('dashboard.teacherStudentsReport.stats.amountPaid')} value={formatPrice(formatNumber(totals.amountPaid), 'AED')} />
          <StatCard icon={GraduationCap} bg="#F3EEFB" color="#7B4FC9" label={t('dashboard.teacherStudentsReport.stats.teachers')} value={formatNumber(totals.teachersCount)} />
        </div>

        <p className="text-right text-xs leading-5 text-ink-soft">{t('dashboard.teacherStudentsReport.hint')}</p>

        <div className="flex max-w-md items-center gap-2 rounded-xl border border-line bg-white px-4 py-3">
          <Search size={16} className="shrink-0 text-ink-soft" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('dashboard.teacherStudentsReport.search')}
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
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
        ) : groups.length === 0 ? (
          <EmptyState title={t('dashboard.teacherStudentsReport.empty')} />
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
            <table className="w-full min-w-[1100px] text-sm">
              <thead>
                <tr className="border-b border-line text-right">
                  {COLUMNS.map((col) => (
                    <th key={col} className="px-4 py-3 font-bold text-ink">
                      {t(`dashboard.teacherStudentsReport.cols.${col}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              {groups.map((group) => (
                <tbody key={group.teacherId} className="border-b-2 border-line">
                  {group.rows.map((row, i) => (
                    <tr key={row.studentId} className="border-t border-line align-top">
                      {i === 0 && (
                        <td rowSpan={group.rows.length} className="border-e border-line bg-[#FAFBFD] px-4 py-3 align-middle font-bold text-ink">
                          {group.teacherName ?? '—'}
                        </td>
                      )}
                      <td className="px-4 py-3 font-semibold text-ink">{row.studentName ?? '—'}</td>
                      <td className="px-4 py-3 text-ink-soft">
                        <div dir="ltr" className="text-right">{row.email ?? '—'}</div>
                        <div dir="ltr" className="text-right">{row.phone ?? '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <ul className="flex flex-col gap-1">
                          {row.subscriptions.map((s) => (
                            <li key={s.bookingId} className="text-ink">
                              {s.package ?? '—'}{' '}
                              <span className="text-xs text-ink-soft">
                                ({formatNumber(s.sessionsUsed)}/{formatNumber(s.sessionsTotal)})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{row.subjects.length ? row.subjects.join('، ') : '—'}</td>
                      <td className="px-4 py-3 text-ink-soft">
                        {formatNumber(row.sessionsUsed)}/{formatNumber(row.sessionsTotal)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-success">{formatPrice(formatNumber(row.amountPaid), row.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              ))}
              <tfoot>
                <tr className="bg-[#EDF0F5] font-bold text-ink">
                  <td colSpan={COLUMNS.length - 2} className="px-4 py-3 text-right">
                    {t('dashboard.teacherStudentsReport.total')}
                  </td>
                  <td className="px-4 py-3">
                    {formatNumber(totals.sessionsUsed)}/{formatNumber(totals.sessionsTotal ?? 0)}
                  </td>
                  <td className="px-4 py-3 text-success">{formatPrice(formatNumber(totals.amountPaid), 'AED')}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  );
}

function StatCard({ icon: Icon, bg, color, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#F2F2F7] bg-white p-4 text-right shadow-card">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl" style={{ background: bg }}>
        <Icon size={24} style={{ color }} />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-bold text-[#2D2D2D]">{label}</div>
        <div className="mt-1 break-words text-xl font-bold text-[#2D2D2D]">{value}</div>
      </div>
    </div>
  );
}
