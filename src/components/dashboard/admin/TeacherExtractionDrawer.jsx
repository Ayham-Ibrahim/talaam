import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileSpreadsheet } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { AdminTeachersTable } from '@/components/dashboard/admin/AdminTeachersTable';
import { Pagination } from '@/components/dashboard/Pagination';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { ExportColumnsModal } from '@/components/dashboard/admin/ExportColumnsModal';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAdminTeachers, useExportAdminTeachers, useTeachersExportColumns } from '@/hooks/useAdmin';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { TEACHER_STATUS_STYLES, TEACHER_TYPE_LABELS } from '@/mocks/admin.mock';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';

const GRADE_OPTIONS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
const PAGE_SIZE = 10;
const FILTER_KEYS = [
  'status',
  'type',
  'has_sessions',
  'subject_id',
  'curriculum_id',
  'grade',
  'joined_from',
  'joined_to',
  'sessions_from',
  'sessions_to',
];
// كل بارامترات هالدرج ببادئة extract_ (عدا علم الفتح نفسه) كي ما تتصادم مع بارامترات أي درج/صفحة تانية بنفس الرابط
const PARAM_PREFIX = 'extract_';
const OPEN_PARAM = 'extract';
const PAGE_PARAM = 'extract_page';

/**
 * زر + درج "استخراج فئة معينة من المعلمين" من صفحة نمو المنصة — نفس فلاتر صفحة "إدارة
 * المعلمين" الكاملة (قبل ما تُبسَّط لتصير تقريرية)، بلا أي رابط/تصفّح داخل الدرج نفسه،
 * مع تصدير Excel خاص بفلاتر هذا الدرج فقط. الفتح والفلاتر والصفحة كلها بارامترات URL
 * كي يبقى نفس الاختيار عند الريفرش أو مشاركة الرابط.
 */
export function TeacherExtractionDrawer() {
  const t = useT();
  const k = (key) => t(`dashboard.growthReport.extraction.${key}`);
  const [searchParams, setSearchParams] = useSearchParams();
  const [showExportModal, setShowExportModal] = useState(false);

  const open = searchParams.get(OPEN_PARAM) === '1';
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(PARAM_PREFIX + key) ?? '']));
  const rawPage = Number(searchParams.get(PAGE_PARAM));
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const { data: subjects = [] } = useTaxonomyList('subjects');
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data, isLoading, isError, refetch } = useAdminTeachers(
    { ...filters, page, per_page: PAGE_SIZE },
    { enabled: open },
  );
  const exportColumns = useTeachersExportColumns(showExportModal);
  const exportTeachers = useExportAdminTeachers();

  const updateParams = (mutate) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        mutate(next);
        return next;
      },
      { replace: true },
    );
  };

  const handleOpen = () => updateParams((next) => next.set(OPEN_PARAM, '1'));
  const handleClose = () => updateParams((next) => next.delete(OPEN_PARAM));

  const handleChange = (key, value) =>
    updateParams((next) => {
      if (value) next.set(PARAM_PREFIX + key, value);
      else next.delete(PARAM_PREFIX + key);
      next.delete(PAGE_PARAM);
    });

  const handleReset = () =>
    updateParams((next) => {
      FILTER_KEYS.forEach((key) => next.delete(PARAM_PREFIX + key));
      next.delete(PAGE_PARAM);
    });

  const handlePageChange = (p) =>
    updateParams((next) => {
      if (p > 1) next.set(PAGE_PARAM, String(p));
      else next.delete(PAGE_PARAM);
    });

  const handleExport = (columns) =>
    exportTeachers.mutate(
      { ...filters, columns },
      {
        onSuccess: (blob) => {
          saveBlob(blob, 'teachers-extraction.xlsx');
          setShowExportModal(false);
        },
      },
    );

  const teachers = data?.data ?? [];
  const totalPages = data?.lastPage ?? 1;
  const currentPage = data?.currentPage ?? page;

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
      >
        {k('triggerButton')}
      </button>

      <Drawer open={open} onClose={handleClose} title={k('title')} size="lg">
        <div className="flex flex-col gap-4">
          <p className="text-right text-xs text-ink-soft">{k('subtitle')}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SmoothSelect
              value={filters.status}
              onChange={(v) => handleChange('status', v ?? '')}
              placeholder={t('dashboard.adminTeachers.allStatuses')}
              options={Object.entries(TEACHER_STATUS_STYLES).map(([value, style]) => ({ value, label: style.label }))}
              clearable
            />
            <SmoothSelect
              value={filters.type}
              onChange={(v) => handleChange('type', v ?? '')}
              placeholder={t('dashboard.adminTeachers.allTypes')}
              options={Object.entries(TEACHER_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
              clearable
            />
            <SmoothSelect
              value={filters.has_sessions}
              onChange={(v) => handleChange('has_sessions', v ?? '')}
              placeholder={t('dashboard.adminTeachers.allSessions')}
              options={[
                { value: 'yes', label: t('dashboard.adminTeachers.hasSessionsYes') },
                { value: 'no', label: t('dashboard.adminTeachers.hasSessionsNo') },
              ]}
              clearable
            />
            <SmoothSelect
              value={filters.subject_id}
              onChange={(v) => handleChange('subject_id', v ?? '')}
              placeholder={t('dashboard.adminTeachers.allSubjects')}
              options={subjects.map((s) => ({ value: String(s.id), label: s.name_ar }))}
              clearable
            />
            <SmoothSelect
              value={filters.curriculum_id}
              onChange={(v) => handleChange('curriculum_id', v ?? '')}
              placeholder={t('dashboard.adminTeachers.allCurricula')}
              options={curricula.map((c) => ({ value: String(c.id), label: c.name_ar }))}
              clearable
            />
            <SmoothSelect
              value={filters.grade}
              onChange={(v) => handleChange('grade', v ?? '')}
              placeholder={t('dashboard.adminTeachers.allGrades')}
              options={GRADE_OPTIONS}
              clearable
            />

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-ink-soft">{k('joinedRangeLabel')}</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={filters.joined_from}
                  onChange={(e) => handleChange('joined_from', e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                />
                <input
                  type="date"
                  value={filters.joined_to}
                  onChange={(e) => handleChange('joined_to', e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-ink-soft">{k('sessionsRangeLabel')}</span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={filters.sessions_from}
                  onChange={(e) => handleChange('sessions_from', e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                />
                <input
                  type="date"
                  value={filters.sessions_to}
                  onChange={(e) => handleChange('sessions_to', e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-line/30"
            >
              {t('dashboard.growthReport.reset')}
            </button>
            <button
              type="button"
              onClick={() => {
                exportTeachers.reset();
                setShowExportModal(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30"
            >
              <FileSpreadsheet size={16} className="text-success" />
              {t('dashboard.adminTeachers.exportExcel')}
            </button>
          </div>

          {!isLoading && !isError && (
            <p className="text-right text-sm font-medium text-ink-soft">
              {t('dashboard.adminTeachers.resultsCount').replace('{count}', data?.total ?? 0)}
            </p>
          )}

          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-2xl" />
              ))}
            </div>
          ) : teachers.length === 0 ? (
            <EmptyState title={t('dashboard.adminTeachers.empty')} />
          ) : (
            <div className="flex flex-col gap-3">
              <AdminTeachersTable teachers={teachers} showPasswordAction={false} />
              <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
            </div>
          )}
        </div>
      </Drawer>

      {showExportModal && (
        <ExportColumnsModal
          title={t('dashboard.adminTeachers.exportTitle')}
          columns={exportColumns.data}
          isLoading={exportColumns.isLoading}
          storageKey="taalam-export-columns:teachers"
          isPending={exportTeachers.isPending}
          error={exportTeachers.isError ? exportTeachers.error : null}
          onExport={handleExport}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </>
  );
}
