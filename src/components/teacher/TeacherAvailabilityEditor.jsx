import { useState } from 'react';
import { CalendarCheck, Clock, X } from 'lucide-react';
import { ApiErrorList, ErrorState, Skeleton } from '@/components/ui';
import {
  useAvailabilityDays,
  useAddAvailabilityDay,
  useRemoveAvailabilityDay,
  useAvailabilityTimes,
  useAddAvailabilityTime,
  useRemoveAvailabilityTime,
} from '@/hooks/useAvailability';
import { useT } from '@/hooks/useT';

const DAY_KEYS = [0, 1, 2, 3, 4, 5, 6];

/**
 * أيام التوفر العامة وساعاتها — تُحفظ فوراً عند كل تغيير (بلا زر حفظ). الأيام مصدر
 * ما يختار منه المعلم عند إنشاء باقة فردية (PackageWizardScheduling)، والساعات تحدد
 * مواعيد الحجز ضمنها. مشتركة بين الإعدادات وإكمال الملف — المركز التدريبي لا يستخدمها
 * (لا باقات فردية له)، والمستدعي يخفيها عنه.
 */
export function TeacherAvailabilityEditor({ teacherId, className = '', required = false }) {
  const t = useT();
  const weekdays = t('booking.weekdays');
  const { data: days, isLoading, isError, refetch } = useAvailabilityDays(teacherId);
  const addDay = useAddAvailabilityDay(teacherId);
  const removeDay = useRemoveAvailabilityDay(teacherId);
  const { data: availabilityTimes, isLoading: timesLoading } = useAvailabilityTimes(teacherId);
  const addTime = useAddAvailabilityTime(teacherId);
  const removeTime = useRemoveAvailabilityTime(teacherId);
  const [newTime, setNewTime] = useState({ dayOfWeek: '', startTime: '', endTime: '' });

  const toggleDay = (dayOfWeek) => {
    const existing = days?.find((d) => d.dayOfWeek === dayOfWeek);
    if (existing) {
      removeDay.mutate(existing.id);
    } else {
      addDay.mutate(dayOfWeek);
    }
  };

  const handleAddTime = () => {
    if (!newTime.dayOfWeek || !newTime.startTime || !newTime.endTime) return;
    addTime.mutate(
      { dayOfWeek: Number(newTime.dayOfWeek), startTime: newTime.startTime, endTime: newTime.endTime },
      { onSuccess: () => setNewTime({ dayOfWeek: '', startTime: '', endTime: '' }) },
    );
  };

  return (
    <div className={className}>
      <h2 className="flex items-center gap-2 font-bold text-ink">
        <CalendarCheck size={20} className="text-primary" />
        {t('dashboard.availability.title')}
        {required && <span className="text-accent-pink">*</span>}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">{t('dashboard.availability.hint')}</p>

      {isError ? (
        <div className="mt-4">
          <ErrorState onRetry={refetch} />
        </div>
      ) : isLoading ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DAY_KEYS.map((dayOfWeek) => {
            const isActive = days?.some((d) => d.dayOfWeek === dayOfWeek);
            return (
              <button
                key={dayOfWeek}
                type="button"
                onClick={() => toggleDay(dayOfWeek)}
                disabled={addDay.isPending || removeDay.isPending}
                className={`rounded-2xl border-2 px-4 py-4 text-sm font-bold transition-colors disabled:opacity-50 ${
                  isActive
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-white text-ink hover:border-primary'
                }`}
              >
                {weekdays[dayOfWeek]}
              </button>
            );
          })}
        </div>
      )}
      {(addDay.isError || removeDay.isError) && (
        <ApiErrorList error={addDay.error ?? removeDay.error} labelFor={() => null} className="mt-2 text-xs" />
      )}

      {!isLoading && !isError && (
        <div className="mt-6 border-t border-line pt-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Clock size={16} className="text-primary" />
            {t('dashboard.availability.hoursTitle')}
          </h3>
          <p className="mt-1 text-xs text-ink-soft">{t('dashboard.availability.hoursHint')}</p>

          {timesLoading ? (
            <div className="mt-3 flex flex-col gap-2">
              <Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-10 rounded-xl" />
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-2">
              {(availabilityTimes ?? []).length === 0 ? (
                <p className="text-xs text-ink-soft">{t('dashboard.availability.noHoursSet')}</p>
              ) : (
                availabilityTimes.map((time) => (
                  <div key={time.id} className="flex items-center justify-between rounded-xl bg-canvas px-4 py-2.5 text-sm">
                    <span className="font-bold text-ink">{weekdays[time.dayOfWeek]}</span>
                    <span dir="ltr" className="text-ink-soft">{time.startTime} – {time.endTime}</span>
                    <button
                      type="button"
                      onClick={() => removeTime.mutate(time.id)}
                      disabled={removeTime.isPending}
                      className="text-accent-pink hover:opacity-70 disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {(days ?? []).length > 0 && (
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-soft">
                {t('dashboard.availability.dayLabel')}
                <select
                  value={newTime.dayOfWeek}
                  onChange={(e) => setNewTime((prev) => ({ ...prev, dayOfWeek: e.target.value }))}
                  className="rounded-btn border border-line bg-white p-2 text-sm text-ink"
                >
                  <option value="">—</option>
                  {days.map((d) => (
                    <option key={d.dayOfWeek} value={d.dayOfWeek}>
                      {weekdays[d.dayOfWeek]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-soft">
                {t('dashboard.availability.fromLabel')}
                <input
                  type="time"
                  value={newTime.startTime}
                  onChange={(e) => setNewTime((prev) => ({ ...prev, startTime: e.target.value }))}
                  className="rounded-btn border border-line bg-white p-2 text-sm text-ink"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-ink-soft">
                {t('dashboard.availability.toLabel')}
                <input
                  type="time"
                  value={newTime.endTime}
                  onChange={(e) => setNewTime((prev) => ({ ...prev, endTime: e.target.value }))}
                  className="rounded-btn border border-line bg-white p-2 text-sm text-ink"
                />
              </label>
              <button
                type="button"
                onClick={handleAddTime}
                disabled={addTime.isPending || !newTime.dayOfWeek || !newTime.startTime || !newTime.endTime}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {t('dashboard.availability.addHoursButton')}
              </button>
            </div>
          )}
          {addTime.isError && <ApiErrorList error={addTime.error} labelFor={() => null} className="mt-2 text-xs" />}
        </div>
      )}
    </div>
  );
}
