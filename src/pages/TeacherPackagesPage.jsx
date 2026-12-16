import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { TeacherPackageStatsGrid } from '@/components/dashboard/TeacherPackageStatsGrid';
import { TeacherPackagesFilterBar } from '@/components/dashboard/TeacherPackagesFilterBar';
import { TeacherPackagesTable } from '@/components/dashboard/TeacherPackagesTable';
import { TeacherCoursesTable } from '@/components/dashboard/TeacherCoursesTable';
import { AddPackageModal } from '@/components/dashboard/AddPackageModal';
import { EditPackageTimesModal } from '@/components/dashboard/EditPackageTimesModal';
import { EditApprovedPackageModal } from '@/components/dashboard/EditApprovedPackageModal';
import { ConfirmModal } from '@/components/dashboard/admin/ConfirmModal';
import { AddCourseModal } from '@/components/dashboard/AddCourseModal';
import { Pagination } from '@/components/dashboard/Pagination';
import { ApiErrorList, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import {
  useTeacherPackagesList,
  useSubmitTeacherPackage,
  useDeleteTeacherPackage,
  useApplyAvailabilityToAllPackages,
  useTeacherCoursesList,
  useSubmitTeacherCourse,
  useDisableTeacherCourse,
} from '@/hooks/useDashboard';
import { useT } from '@/hooks/useT';

const PAGE_SIZE = 10;
const DEFAULT_FILTERS = { status: '', type: '', search: '' };

/**
 * تبديل الباقات/الدورات — للمدرس الجامعي فقط (يملك الاثنين). الاختيار بالرابط
 * (?view=courses) حتى يبقى بعد إغلاق نموذج الإضافة أو الرجوع من تفاصيل دورة.
 */
function OfferingTabs({ view, onChange }) {
  const t = useT();
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line" role="tablist">
      {['packages', 'courses'].map((key) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={view === key}
          onClick={() => onChange(key)}
          className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            view === key ? 'border-primary text-primary' : 'border-transparent text-ink-soft hover:text-ink'
          }`}
        >
          {t(`dashboard.teacherPackages.tabs.${key}`)}
        </button>
      ))}
    </div>
  );
}

function PackageListView({ user, tabs }) {
  const t = useT();
  const { data, isLoading, isError, refetch } = useTeacherPackagesList();
  const submitPackage = useSubmitTeacherPackage();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState(null);
  const [viewingPackageId, setViewingPackageId] = useState(null);
  const [editingTimesPackageId, setEditingTimesPackageId] = useState(null);
  const [editingDetailsPackageId, setEditingDetailsPackageId] = useState(null);
  const [confirmApplyAvailability, setConfirmApplyAvailability] = useState(false);
  const applyAvailability = useApplyAvailabilityToAllPackages();
  const deletePackage = useDeleteTeacherPackage();
  const [deletingPackage, setDeletingPackage] = useState(null);

  const filteredPackages = useMemo(() => {
    if (!data?.packages) return [];
    const search = filters.search.trim().toLowerCase();
    return data.packages.filter((pkg) => {
      if (filters.status && pkg.status !== filters.status) return false;
      if (filters.type && pkg.session_format !== filters.type) return false;
      if (search && !pkg.title.toLowerCase().includes(search)) return false;
      return true;
    });
  }, [data, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagePackages = filteredPackages.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  if (!user) return <Navigate to="/login" replace />;

  if (isModalOpen) {
    return (
      <DashboardLayout>
        <AddPackageModal onClose={() => setModalOpen(false)} />
      </DashboardLayout>
    );
  }

  if (editingPackageId) {
    return (
      <DashboardLayout>
        <AddPackageModal packageId={editingPackageId} onClose={() => setEditingPackageId(null)} />
      </DashboardLayout>
    );
  }

  if (editingTimesPackageId) {
    return (
      <DashboardLayout>
        <EditPackageTimesModal packageId={editingTimesPackageId} onClose={() => setEditingTimesPackageId(null)} />
      </DashboardLayout>
    );
  }

  if (editingDetailsPackageId) {
    return (
      <DashboardLayout>
        <EditApprovedPackageModal packageId={editingDetailsPackageId} onClose={() => setEditingDetailsPackageId(null)} />
      </DashboardLayout>
    );
  }

  if (viewingPackageId) {
    return (
      <DashboardLayout>
        <AddPackageModal packageId={viewingPackageId} readOnly onClose={() => setViewingPackageId(null)} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        {tabs}
        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-6" dir="rtl">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-2xl" />
              ))}
            </div>
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        ) : (
          <>
            <TeacherPackageStatsGrid stats={data.stats} />
            <TeacherPackagesFilterBar
              filters={filters}
              onChange={handleFilterChange}
              onCreate={() => setModalOpen(true)}
              onApplyAvailability={() => {
                applyAvailability.reset();
                setConfirmApplyAvailability(true);
              }}
            />
            {applyAvailability.isSuccess && (
              <p className="rounded-xl bg-success-light px-4 py-3 text-sm font-semibold text-success">{applyAvailability.data.message}</p>
            )}
            {applyAvailability.error && <ApiErrorList error={applyAvailability.error} labelFor={() => null} />}
            {confirmApplyAvailability && (
              <ConfirmModal
                title={t('dashboard.teacherPackages.applyAvailabilityTitle')}
                message={t('dashboard.teacherPackages.applyAvailabilityWarning')}
                confirmLabel={applyAvailability.isPending ? t('dashboard.addPackage.saving') : t('dashboard.teacherPackages.applyAvailabilityConfirm')}
                cancelLabel={t('dashboard.addPackage.back')}
                isPending={applyAvailability.isPending}
                onClose={() => setConfirmApplyAvailability(false)}
                onConfirm={() => applyAvailability.mutate(undefined, { onSettled: () => setConfirmApplyAvailability(false) })}
              />
            )}

            {deletePackage.error && <ApiErrorList error={deletePackage.error} labelFor={() => null} />}
            {deletingPackage && (
              <ConfirmModal
                title={t('dashboard.teacherPackages.deleteTitle')}
                message={t(
                  deletingPackage.can_delete
                    ? 'dashboard.teacherPackages.deleteWarning'
                    : 'dashboard.teacherPackages.archiveWarning',
                )}
                confirmLabel={deletePackage.isPending ? t('dashboard.addPackage.saving') : t('dashboard.teacherPackages.deleteConfirm')}
                cancelLabel={t('dashboard.addPackage.back')}
                isPending={deletePackage.isPending}
                onClose={() => setDeletingPackage(null)}
                onConfirm={() => deletePackage.mutate(deletingPackage.id, { onSettled: () => setDeletingPackage(null) })}
              />
            )}

            {filteredPackages.length === 0 ? (
              <EmptyState title={t('dashboard.teacherPackages.empty')} />
            ) : (
              <>
                <TeacherPackagesTable
                  packages={pagePackages}
                  isSubmitting={submitPackage.isPending}
                  onSubmit={(pkg) => submitPackage.mutate(pkg.id)}
                  onEdit={(pkg) => setEditingPackageId(pkg.id)}
                  onView={(pkg) => setViewingPackageId(pkg.id)}
                  onEditTimes={(pkg) => setEditingTimesPackageId(pkg.id)}
                  onEditDetails={(pkg) => setEditingDetailsPackageId(pkg.id)}
                  onDelete={(pkg) => {
                    deletePackage.reset();
                    setDeletingPackage(pkg);
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
                  <span className="text-sm text-ink-soft">
                    {t('dashboard.teacherPackages.showingPrefix')} {(currentPage - 1) * PAGE_SIZE + 1} -{' '}
                    {Math.min(currentPage * PAGE_SIZE, filteredPackages.length)} {t('dashboard.teacherPackages.showingOf')}{' '}
                    {filteredPackages.length} {t('dashboard.teacherPackages.unit')}
                  </span>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

function CourseListView({ user, tabs }) {
  const t = useT();
  const { data: courses, isLoading, isError, refetch } = useTeacherCoursesList();
  const submitCourse = useSubmitTeacherCourse();
  const disableCourse = useDisableTeacherCourse();
  const [isModalOpen, setModalOpen] = useState(false);
  const navigate = useNavigate();

  const handleDisable = (course) => {
    if (!window.confirm(t('dashboard.teacherPackages.disableCourseConfirm'))) return;
    disableCourse.mutate(course.id);
  };

  if (!user) return <Navigate to="/login" replace />;

  if (isModalOpen) {
    return (
      <DashboardLayout>
        <AddCourseModal onClose={() => setModalOpen(false)} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        {tabs}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white hover:bg-primary-hover"
          >
            {t('dashboard.addCourse.createCourse')}
          </button>
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : !courses || courses.length === 0 ? (
          <EmptyState title={t('dashboard.teacherPackages.empty')} />
        ) : (
          <>
            {disableCourse.isError && <ApiErrorList error={disableCourse.error} />}
            <TeacherCoursesTable
              courses={courses}
              isSubmitting={submitCourse.isPending}
              onSubmit={(c) => submitCourse.mutate(c.id)}
              isDisabling={disableCourse.isPending}
              onDisable={handleDisable}
              onView={(c) => navigate(`/dashboard/teacher/courses/${c.id}`)}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

/**
 * teacher_type = training_center → الدورات فقط؛ university → الباقات والدورات
 * التدريبية معاً (تابان)؛ school → الباقات فقط.
 */
export function TeacherPackagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isCenter = user?.teacherType === 'training_center';
  const isUniversity = user?.teacherType === 'university';

  if (isCenter) return <CourseListView user={user} />;
  if (!isUniversity) return <PackageListView user={user} />;

  const view = searchParams.get('view') === 'courses' ? 'courses' : 'packages';
  const tabs = (
    <OfferingTabs view={view} onChange={(next) => setSearchParams(next === 'courses' ? { view: 'courses' } : {}, { replace: true })} />
  );

  return view === 'courses' ? <CourseListView user={user} tabs={tabs} /> : <PackageListView user={user} tabs={tabs} />;
}
