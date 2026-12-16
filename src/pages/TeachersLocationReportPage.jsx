import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Banknote, Download, GraduationCap, MapPinOff, PlayCircle, RotateCcw, UserCheck, Users } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { ShareBar, StatCard, Table, cell, percentOf, rowClass } from '@/components/dashboard/admin/ReportWidgets';
import { useLocationOptions } from '@/components/dashboard/CountryRegionFields';
import { Pagination } from '@/components/dashboard/Pagination';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useExportTeachersLocationReport, useTeachersLocationReport, useTeachersLocationTeachers } from '@/hooks/useReports';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
// تقرير التسويق بأرقام إنجليزية (Latin) — لا بالأرقام العربية الافتراضية لبقية اللوحة
import { formatLatinNumber as formatNumber, formatPrice } from '@/lib/formatters';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';

/**
 * تقرير التسويق للمعلمين: المعلمون حسب الدولة × المنهج، وحسب المادة والنوع والحالة —
 * TeachersLocationReportService بالباك. لكل شريحة: العدد، من باع (نسبة التحويل)، من يدرّس حالياً،
 * الطلاب الدافعون، والإيراد. المناهج والمواد من ملفه وباقاته ودوراته المعتمدة معاً — يُعد في كل منهج/مادة له. الضغط على صف
 * أو خلية يضيّق الفلاتر عليها ويفتح قائمة معلميها.
 */
const EMPTY_FILTERS = { countryId: '', curriculumId: '', subjectId: '', teacherType: '', status: '', from: '', to: '' };
const TABS = ['location', 'curriculum', 'subject', 'type', 'status', 'matrix', 'subjectMatrix', 'teachers'];
const EMPTY_MATRIX = { columns: [], rows: [] };
/** TeachersLocationReportService::TEACHER_TYPES / STATUSES بالباك */
const TEACHER_TYPES = ['school', 'university', 'training_center'];
const STATUSES = ['created', 'invited', 'active_unverified', 'pending_verification', 'verified', 'suspended', 'rejected'];
/** قيمة فلتر الدولة لمن لم يحددها — TeachersLocationReportService::NO_LOCATION بالباك */
const NO_LOCATION = 'none';

const inputClass =
  'w-full rounded-btn border border-line bg-white p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

/** شدّة لون خلية المصفوفة بنسبتها لأكبر خلية — درجات الأزرق الأساسي نفسه */
function heatStyle(value, max) {
  if (!value || !max) return undefined;
  const ratio = value / max;
  return { background: `rgba(59, 89, 152, ${0.08 + ratio * 0.62})`, color: ratio > 0.55 ? '#fff' : undefined };
}

export function TeachersLocationReportPage() {
  const t = useT();
  const L = (key) => t(`dashboard.teachersLocationReport.${key}`);
  const { user } = useAuth();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [activeTab, setActiveTab] = useState('location');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch, isFetching } = useTeachersLocationReport(filters);
  const teachers = useTeachersLocationTeachers(filters, page, activeTab === 'teachers');
  const exportReport = useExportTeachersLocationReport();
  const location = useLocationOptions(filters.countryId === NO_LOCATION ? '' : filters.countryId);
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: subjects = [] } = useTaxonomyList('subjects');

  if (!user) return <Navigate to="/login" replace />;

  const totals = data?.totals ?? {};
  const hasFilters = Object.values(filters).some(Boolean);

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  /** تضييق الفلاتر على شريحة ثم عرض معلميها */
  const drillDown = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
    setActiveTab('teachers');
  };
  const locationPatch = (row) => ({ countryId: row.countryId ?? NO_LOCATION });
  const locationLabel = (row) => row.country ?? L('unknownLocation');

  /**
   * جداول التجميع: عنوان عمودها، مفتاح الصف واسمه، والفلتر الذي يضيّقه "عرض المعلمين" (null = بلا زر).
   * multi: المعلم يُعد في كل منهج/مادة له — تلميح تحت الجدول.
   */
  const groups = {
    location: {
      rows: data?.byLocation ?? [],
      column: L('cols.location'),
      key: (r) => r.countryId ?? 'none',
      label: locationLabel,
      patch: locationPatch,
    },
    curriculum: {
      rows: data?.byCurriculum ?? [],
      column: L('cols.curriculum'),
      key: (r) => r.curriculumId ?? 'none',
      label: (r) => r.curriculum ?? L('noCurriculum'),
      patch: (r) => (r.curriculumId ? { curriculumId: r.curriculumId } : null),
      multi: true,
    },
    subject: {
      rows: data?.bySubject ?? [],
      column: L('cols.subject'),
      key: (r) => r.subjectId ?? 'none',
      label: (r) => r.subject ?? L('noSubject'),
      patch: (r) => (r.subjectId ? { subjectId: r.subjectId } : null),
      multi: true,
    },
    type: {
      rows: data?.byType ?? [],
      column: L('cols.type'),
      key: (r) => r.teacherType,
      label: (r) => L(`types.${r.teacherType}`),
      patch: (r) => ({ teacherType: r.teacherType }),
    },
    status: {
      rows: data?.byStatus ?? [],
      column: L('cols.status'),
      key: (r) => r.status,
      label: (r) => L(`statuses.${r.status}`),
      patch: (r) => ({ status: r.status }),
    },
  };

  /** لكل مصفوفة: بياناتها، عنوان عمودها، والفلتر الذي يضيّقه الضغط على خلية (null = غير قابلة للضغط) */
  const matrices = {
    matrix: {
      data: data?.matrix ?? EMPTY_MATRIX,
      label: (c) => c.curriculum ?? L('noCurriculum'),
      patch: (c) => (c.curriculumId ? { curriculumId: c.curriculumId } : null),
    },
    subjectMatrix: {
      data: data?.subjectMatrix ?? EMPTY_MATRIX,
      label: (c) => c.subject ?? L('noSubject'),
      patch: (c) => (c.subjectId ? { subjectId: c.subjectId } : null),
    },
  };

  const handleExport = () =>
    exportReport.mutate(filters, { onSuccess: (blob) => saveBlob(blob, 'teachers-location-report.xlsx') });

  const metricCells = (row) => (
    <>
      <td className={cell}>{formatNumber(row.teachers)}</td>
      <td className="px-4 py-3">
        <ShareBar value={percentOf(row.teachers, totals.teachers)} format={formatNumber} />
      </td>
      <td className={cell}>{formatNumber(row.selling)}</td>
      <td className="px-4 py-3">
        <ShareBar value={row.conversionRate} color="#2E9E6B" format={formatNumber} />
      </td>
      <td className={cell}>{formatNumber(row.running)}</td>
      <td className={cell}>{formatNumber(row.students)}</td>
      <td className={cell}>{formatPrice(formatNumber(row.revenue), 'AED')}</td>
    </>
  );
  const metricColumns = ['teachers', 'share', 'selling', 'conversion', 'running', 'students', 'revenue'].map((c) => L(`cols.${c}`));

  const renderGroup = (group) => (
    <div className="flex flex-col gap-2">
      {group.multi && <p className="text-right text-xs text-ink-soft">{L('multiHint')}</p>}
      <Table minWidth={960} columns={[group.column, ...metricColumns, '']}>
        {group.rows.map((row, i) => {
          const patch = group.patch(row);
          return (
            <tr key={group.key(row)} className={rowClass(i)}>
              <td className="px-4 py-3 font-semibold text-ink">{group.label(row)}</td>
              {metricCells(row)}
              <td className="px-4 py-3">
                {patch && (
                  <button type="button" onClick={() => drillDown(patch)} className="whitespace-nowrap text-primary hover:opacity-70">
                    {L('viewTeachers')}
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </Table>
    </div>
  );

  const renderMatrix = ({ data: matrix, label, patch }) => {
    const max = Math.max(0, ...matrix.rows.flatMap((r) => r.counts));
    return (
      <div className="flex flex-col gap-2">
        <p className="text-right text-xs text-ink-soft">
          {L('matrixHint')} — {L('multiHint')}
        </p>
        <Table minWidth={Math.max(560, 220 + matrix.columns.length * 120)} columns={[L('cols.location'), ...matrix.columns.map(label), L('cols.total')]}>
          {matrix.rows.map((row, i) => (
            <tr key={row.countryId ?? 'none'} className={rowClass(i)}>
              <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">{locationLabel(row)}</td>
              {row.counts.map((count, c) => {
                const cellPatch = count > 0 ? patch(matrix.columns[c]) : null;
                return (
                  <td key={c} className="px-2 py-2">
                    <button
                      type="button"
                      disabled={!cellPatch}
                      onClick={() => drillDown({ ...locationPatch(row), ...cellPatch })}
                      style={heatStyle(count, max)}
                      className="w-full rounded-lg px-2 py-2 text-sm font-semibold text-ink enabled:hover:ring-2 enabled:hover:ring-primary/40 disabled:cursor-default"
                    >
                      {count ? formatNumber(count) : '—'}
                    </button>
                  </td>
                );
              })}
              <td className="px-4 py-3 font-bold text-ink">{formatNumber(row.total)}</td>
            </tr>
          ))}
        </Table>
      </div>
    );
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{L('title')}</h1>
            <p className="mt-1 text-sm text-ink-soft">{L('subtitle')}</p>
          </div>
          <button
            type="button"
            disabled={exportReport.isPending}
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            <Download size={16} />
            {exportReport.isPending ? L('exporting') : L('export')}
          </button>
        </div>

        {/* الفلاتر */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-3">
          <SmoothSelect
            label={L('filters.country')}
            value={filters.countryId}
            onChange={(v) => setFilter('countryId', v)}
            options={[...location.countryOptions, { value: NO_LOCATION, label: L('unknownLocation') }]}
            placeholder={L('filters.all')}
          />
          <SmoothSelect
            label={L('filters.curriculum')}
            value={filters.curriculumId}
            onChange={(v) => setFilter('curriculumId', v)}
            options={curricula.map((c) => ({ value: c.id, label: c.name_ar }))}
            placeholder={L('filters.all')}
          />
          <SmoothSelect
            label={L('filters.subject')}
            value={filters.subjectId}
            onChange={(v) => setFilter('subjectId', v)}
            options={subjects.map((s) => ({ value: s.id, label: s.name_ar }))}
            placeholder={L('filters.all')}
          />
          <SmoothSelect
            label={L('filters.teacherType')}
            value={filters.teacherType}
            onChange={(v) => setFilter('teacherType', v)}
            options={TEACHER_TYPES.map((v) => ({ value: v, label: L(`types.${v}`) }))}
            placeholder={L('filters.all')}
          />
          <SmoothSelect
            label={L('filters.status')}
            value={filters.status}
            onChange={(v) => setFilter('status', v)}
            options={STATUSES.map((v) => ({ value: v, label: L(`statuses.${v}`) }))}
            placeholder={L('filters.all')}
          />
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{L('filters.from')}</span>
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from', e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{L('filters.to')}</span>
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to', e.target.value)} className={inputClass} />
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setPage(1);
              }}
              className="flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:opacity-70"
            >
              <RotateCcw size={14} />
              {L('filters.reset')}
            </button>
          )}
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6 ${isFetching ? 'opacity-60' : ''}`}>
              <StatCard
                icon={Users}
                label={L('stats.teachers')}
                value={formatNumber(totals.teachers ?? 0)}
                hint={L('stats.teachersHint')}
                bg="#EDF0F5"
                color="#4B6898"
              />
              <StatCard
                icon={UserCheck}
                label={L('stats.selling')}
                value={formatNumber(totals.selling ?? 0)}
                hint={
                  <>
                    {`${L('stats.conversion')} ${formatNumber(totals.conversionRate ?? 0)}%`}
                    <div className="mt-0.5">{L('stats.sellingHint')}</div>
                  </>
                }
                bg="#E3F5EC"
                color="#2E9E6B"
              />
              <StatCard
                icon={PlayCircle}
                label={L('stats.running')}
                value={formatNumber(totals.running ?? 0)}
                hint={L('stats.runningHint')}
                bg="#EAF2FD"
                color="#2F80ED"
              />
              <StatCard
                icon={GraduationCap}
                label={L('stats.students')}
                value={formatNumber(totals.students ?? 0)}
                hint={L('stats.studentsHint')}
                bg="#F1ECFB"
                color="#7A5AC8"
              />
              <StatCard
                icon={Banknote}
                label={L('stats.revenue')}
                value={formatPrice(formatNumber(totals.revenue ?? 0), 'AED')}
                hint={L('stats.revenueHint')}
                bg="#FFF4E0"
                color="#B7791F"
              />
              <StatCard
                icon={MapPinOff}
                label={L('stats.withoutLocation')}
                value={formatNumber(totals.withoutLocation ?? 0)}
                hint={L('stats.withoutLocationHint')}
                bg="#FDECEC"
                color="#D64545"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === tab ? 'bg-primary text-white' : 'bg-white text-ink shadow-card hover:bg-line/30'
                  }`}
                >
                  {L(`tabs.${tab}`)}
                </button>
              ))}
            </div>

            {activeTab !== 'teachers' && totals.teachers === 0 ? (
              <EmptyState title={L('empty')} />
            ) : groups[activeTab] ? (
              renderGroup(groups[activeTab])
            ) : matrices[activeTab] ? (
              renderMatrix(matrices[activeTab])
            ) : teachers.isError ? (
              <ErrorState onRetry={teachers.refetch} />
            ) : teachers.isLoading ? (
              <Skeleton className="h-64 rounded-2xl" />
            ) : (teachers.data?.data ?? []).length === 0 ? (
              <EmptyState title={L('emptyTeachers')} />
            ) : (
              <div className="flex flex-col gap-4">
                <p className="text-right text-xs text-ink-soft">
                  {L('teachersCount')} {formatNumber(teachers.data.meta?.total ?? 0)} — {L('teachersHint')}
                </p>
                <Table
                  minWidth={1300}
                  columns={['teacher', 'phone', 'location', 'type', 'status', 'curricula', 'subjects', 'registered', 'selling', 'students', 'revenue'].map((c) =>
                    L(`teacherCols.${c}`),
                  )}
                >
                  {teachers.data.data.map((s, i) => (
                    <tr key={s.teacherId} className={rowClass(i)}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">{s.name}</div>
                        <div className="text-xs text-ink-soft" dir="ltr">
                          {s.email}
                        </div>
                      </td>
                      <td className={cell} dir="ltr">
                        {s.phone || '—'}
                      </td>
                      <td className={cell}>{[s.country ?? L('unknownLocation'), s.city].filter(Boolean).join(' · ')}</td>
                      <td className={cell}>{L(`types.${s.teacherType}`)}</td>
                      <td className={cell}>{L(`statuses.${s.status}`)}</td>
                      <td className={cell}>{s.curricula?.length ? s.curricula.join('، ') : '—'}</td>
                      <td className={cell}>{s.subjects?.length ? s.subjects.join('، ') : '—'}</td>
                      <td className={cell}>{s.registeredAt}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            s.isSelling ? 'bg-[#E3F5EC] text-success' : 'bg-line/50 text-ink-soft'
                          }`}
                        >
                          {s.isSelling ? L('yes') : L('no')}
                        </span>
                      </td>
                      <td className={cell}>{formatNumber(s.students)}</td>
                      <td className={cell}>{formatPrice(formatNumber(s.revenue), 'AED')}</td>
                    </tr>
                  ))}
                </Table>
                <div className="flex justify-center">
                  <Pagination page={page} totalPages={teachers.data.meta?.last_page ?? 1} onChange={setPage} />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
