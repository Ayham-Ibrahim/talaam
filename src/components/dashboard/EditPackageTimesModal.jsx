import { useEffect, useState } from 'react';
import { CalendarClock, Info, X } from 'lucide-react';
import { ApiErrorList, Skeleton } from '@/components/ui';
import { PackageTimesBuilder, packageTimeRowError } from './PackageTimesBuilder';
import { useTeacherPackage, useUpdateTeacherPackageSchedules } from '@/hooks/useDashboard';
import { useT } from '@/hooks/useT';

/** صفوف الباك → صفوف الشبكة. صفوف "يوم فقط" القديمة بلا ساعات لا تُعرض — يحدد المعلم ساعاتها */
function toRows(schedules) {
  return (schedules ?? [])
    .filter((s) => s.start_time)
    .map((s) => ({
      day_of_week: s.day_of_week,
      type: s.type ?? (s.end_time ? 'range' : 'fixed'),
      start_time: s.start_time.slice(0, 5),
      end_time: s.end_time?.slice(0, 5) ?? '',
    }));
}

/**
 * تعديل أوقات باقة فردية معتمدة (PUT /packages/{id}/schedules) — الأوقات وحدها، بلا إعادة
 * مراجعة. الجلسات المحجوزة سابقاً تبقى بمواعيدها، والتعديل يسري على الحجوزات الجديدة فقط.
 */
export function EditPackageTimesModal({ packageId, onClose }) {
  const t = useT();
  const { data: pkg, isLoading } = useTeacherPackage(packageId);
  const updateSchedules = useUpdateTeacherPackageSchedules();
  const [schedules, setSchedules] = useState(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (pkg && schedules === null) setSchedules(toRows(pkg.schedules));
  }, [pkg, schedules]);

  const isValid = !!schedules?.length && schedules.every((row) => !packageTimeRowError(row, t));

  const handleSave = () => {
    setTouched(true);
    if (!isValid) return;
    updateSchedules.mutate(
      {
        id: packageId,
        schedules: schedules.map(({ day_of_week, type, start_time, end_time }) => ({
          day_of_week,
          type,
          start_time,
          end_time: type === 'range' ? end_time : null,
        })),
      },
      { onSuccess: () => onClose?.() },
    );
  };

  return (
    <div className="relative rounded-2xl bg-white p-6 shadow-card sm:p-8">
      <button
        type="button"
        onClick={onClose}
        aria-label={t('dashboard.teacherPackages.close')}
        className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
      >
        <X size={18} />
      </button>

      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
          <CalendarClock size={20} className="text-primary" />
          {t('dashboard.teacherPackages.editTimesTitle')}
        </h2>
        {pkg && <p className="text-sm text-ink-soft">{pkg.title}</p>}
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-primary/5 px-3 py-2.5 text-sm text-primary">
        <Info size={16} className="mt-0.5 shrink-0" />
        {t('dashboard.teacherPackages.editTimesNote')}
      </p>

      <div className="mt-6">
        {isLoading || schedules === null ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        ) : (
          <PackageTimesBuilder schedules={schedules} onChange={setSchedules} showErrors={touched} />
        )}
      </div>

      {touched && !isValid && <p className="mt-3 text-sm text-accent-pink">{t('dashboard.addPackage.scheduleRequired')}</p>}
      {updateSchedules.error && <ApiErrorList error={updateSchedules.error} labelFor={() => null} className="mt-3" />}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-line px-8 py-3 text-sm font-medium text-ink-soft hover:bg-line/30"
        >
          {t('dashboard.addPackage.back')}
        </button>
        <button
          type="button"
          disabled={updateSchedules.isPending || schedules === null}
          onClick={handleSave}
          className="rounded-xl border-2 border-primary bg-primary px-8 py-3 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {updateSchedules.isPending ? t('dashboard.addPackage.saving') : t('dashboard.teacherPackages.saveTimes')}
        </button>
      </div>
    </div>
  );
}
