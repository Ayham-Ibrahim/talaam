import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CopyCheck, UserCheck } from 'lucide-react';
import { Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAvailabilityDays, useAvailabilityTimes } from '@/hooks/useAvailability';
import { useT } from '@/hooks/useT';

/** مدة الجلسة الثابتة (session_duration_minutes) — النطاق يجب أن يتسع لجلسة كاملة */
const SESSION_MINUTES = 60;

const HOURS = Array.from({ length: 24 }, (_, h) => h);

function minutesOf(time) {
  if (!time) return null;
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

const hh = (hour) => `${String(hour).padStart(2, '0')}:00`;

/** صف ناقص أو غير منطقي — نفس فحوص PackageService::syncIndividualSchedules */
export function packageTimeRowError(row, t) {
  if (!row.start_time) return t('dashboard.addPackage.times.startRequired');
  const start = minutesOf(row.start_time);

  if (row.type === 'range') {
    if (!row.end_time) return t('dashboard.addPackage.times.endRequired');
    if (start % 30 !== 0 || minutesOf(row.end_time) % 30 !== 0) return t('dashboard.addPackage.times.rangeHalfHours');
    if (minutesOf(row.end_time) - start < SESSION_MINUTES) return t('dashboard.addPackage.times.rangeTooShort');
    return null;
  }

  return start + SESSION_MINUTES > 24 * 60 ? t('dashboard.addPackage.times.fixedTooLate') : null;
}

/** صفوف يوم واحد → الساعات المختارة فيه (ساعة = متاح من بدايتها لنهايتها) */
function rowsToHours(rows) {
  const hours = new Set();
  for (const row of rows) {
    const start = minutesOf(row.start_time);
    if (start === null) continue;
    if (row.type === 'range' && row.end_time) {
      for (let h = Math.floor(start / 60); h < Math.ceil(minutesOf(row.end_time) / 60); h++) hours.add(h);
    } else {
      hours.add(Math.floor(start / 60));
    }
  }
  return hours;
}

/**
 * الساعات المختارة → صفوف الباك: ساعات متتالية = نطاق (الطالب يبدأ كل نصف ساعة داخله)،
 * وساعة منفردة = ساعة محددة. 24:00 ليست قيمة H:i صالحة، فكتلة تنتهي بمنتصف الليل تصبح
 * نطاقاً حتى 23:00 + ساعة محددة 23:00.
 */
function hoursToRows(day, hours) {
  const sorted = [...hours].sort((a, b) => a - b);
  const rows = [];
  let i = 0;

  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    const first = sorted[i];
    const last = sorted[j];

    if (first === last) {
      rows.push({ day_of_week: day, type: 'fixed', start_time: hh(first), end_time: '' });
    } else if (last === 23) {
      rows.push({ day_of_week: day, type: 'range', start_time: hh(first), end_time: hh(23) });
      rows.push({ day_of_week: day, type: 'fixed', start_time: hh(23), end_time: '' });
    } else {
      rows.push({ day_of_week: day, type: 'range', start_time: hh(first), end_time: hh(last + 1) });
    }
    i = j + 1;
  }

  return rows;
}

/**
 * ساعات يوم من نوافذ توفّر الملف الشخصي (teacher_availability_times) — الساعة التي تقع كلها
 * داخل نافذة فقط. يوم توفّر بلا أي نافذة متاح طوال اليوم (نفس معنى الملف الشخصي والباك).
 */
function profileHoursFor(day, windows) {
  const dayWindows = windows.filter((w) => w.dayOfWeek === day);
  if (dayWindows.length === 0) return new Set(HOURS);
  const hours = new Set();
  for (const w of dayWindows) {
    for (let h = Math.ceil(minutesOf(w.startTime) / 60); (h + 1) * 60 <= minutesOf(w.endTime); h++) hours.add(h);
  }
  return hours;
}

/** 14 → "2 م" */
function hourLabel(hour) {
  return `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? 'ص' : 'م'}`;
}

/**
 * أوقات الباقة الفردية التي يحجز منها الطالب فوراً: المعلم يختار أياماً من أيام توفّره العامة
 * (availability_slots)، ثم يضغط على الساعات المتاحة في كل يوم — بلا إدخال أوقات يدوياً.
 * الساعات تُحوَّل لصفوف {day_of_week, type, start_time, end_time} كما يستقبلها الباك
 * (hoursToRows). الأوقات بتوقيت المعلم. يوم مختار بلا ساعات لا يُرسل.
 */
export function PackageTimesBuilder({ schedules, onChange, showErrors = false }) {
  const t = useT();
  const weekdays = t('booking.weekdays');
  const { user } = useAuth();
  const { data: availableDays, isLoading } = useAvailabilityDays(user?.teacher?.id);
  const { data: profileWindows } = useAvailabilityTimes(user?.teacher?.id);
  const [emptyDays, setEmptyDays] = useState([]);

  const daysWithTimes = [...new Set(schedules.map((s) => s.day_of_week))];
  const selectedDays = [...new Set([...daysWithTimes, ...emptyDays])].sort((a, b) => a - b);
  // صفوف مسودة قديمة قد تقع في يوم لم يعد ضمن أيام التوفّر — تُعرض كي يمكن إلغاؤها
  const dayOptions = [...new Set([...(availableDays ?? []).map((d) => d.dayOfWeek), ...daysWithTimes])].sort((a, b) => a - b);

  const hoursOf = (day) => rowsToHours(schedules.filter((s) => s.day_of_week === day));

  const setDaysHours = (days, hours) => {
    const others = schedules.filter((s) => !days.includes(s.day_of_week));
    const next = [...others, ...days.flatMap((day) => hoursToRows(day, hours))].sort((a, b) => a.day_of_week - b.day_of_week);
    setEmptyDays((prev) => (hours.size === 0 ? [...new Set([...prev, ...days])] : prev.filter((d) => !days.includes(d))));
    onChange(next);
  };

  // يستبدل كل أوقات الباقة بأوقات توفّر الملف الشخصي — أيامه كلها وساعات كل يوم منها
  const applyProfileTimes = () => {
    const days = (availableDays ?? []).map((d) => d.dayOfWeek);
    const rows = days.flatMap((day) => hoursToRows(day, profileHoursFor(day, profileWindows ?? [])));
    setEmptyDays(days.filter((day) => !rows.some((r) => r.day_of_week === day)));
    onChange(rows.sort((a, b) => a.day_of_week - b.day_of_week));
  };

  const toggleDay = (day) => {
    if (selectedDays.includes(day)) {
      setEmptyDays((prev) => prev.filter((d) => d !== day));
      if (daysWithTimes.includes(day)) onChange(schedules.filter((s) => s.day_of_week !== day));
    } else {
      setEmptyDays((prev) => [...prev, day]);
    }
  };

  const toggleHour = (day, hour) => {
    const hours = hoursOf(day);
    if (hours.has(hour)) hours.delete(hour);
    else hours.add(hour);
    setDaysHours([day], hours);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-12 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (dayOptions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-ink-soft">
        {t('dashboard.addPackage.noAvailabilityDays')}{' '}
        <Link to="/dashboard/teacher/settings" className="font-bold text-primary hover:underline">
          {t('dashboard.addPackage.goToSettings')}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink">{t('dashboard.addPackage.times.pickDays')}</p>
          {(availableDays ?? []).length > 0 && (
            <button
              type="button"
              onClick={applyProfileTimes}
              className="flex items-center gap-1.5 rounded-xl border border-primary bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10"
            >
              <UserCheck size={14} />
              {t('dashboard.addPackage.times.useProfileTimes')}
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
          {dayOptions.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              className={`rounded-2xl border-2 px-3 py-3 text-sm font-bold transition-colors ${
                selectedDays.includes(day) ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink hover:border-primary'
              }`}
            >
              {weekdays[day]}
            </button>
          ))}
        </div>
      </div>

      {selectedDays.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-ink-soft">
          {t('dashboard.addPackage.times.empty')}
        </div>
      )}

      {selectedDays.map((day) => {
        const hours = hoursOf(day);
        const otherDays = dayOptions.filter((d) => d !== day);

        return (
          <div key={day} className="flex flex-col gap-3 rounded-2xl border border-[#F2F2F7] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">{weekdays[day]}</span>
              {hours.size > 0 && otherDays.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDaysHours(dayOptions, hours)}
                  className="flex items-center gap-1 rounded-xl border border-dashed border-primary px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/5"
                >
                  <CopyCheck size={14} />
                  {t('dashboard.addPackage.times.copyToAllDays')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
              {HOURS.map((hour) => {
                const active = hours.has(hour);
                return (
                  <button
                    key={hour}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleHour(day, hour)}
                    className={`rounded-lg border px-1 py-2 text-xs font-semibold transition-colors ${
                      active ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink-soft hover:border-primary hover:text-primary'
                    }`}
                  >
                    {hourLabel(hour)}
                  </button>
                );
              })}
            </div>

            {hours.size === 0 && (
              <p className={`text-xs ${showErrors ? 'text-accent-pink' : 'text-ink-soft'}`}>{t('dashboard.addPackage.times.dayNeedsTime')}</p>
            )}
          </div>
        );
      })}

      <p className="text-xs text-ink-soft">{t('dashboard.addPackage.times.hint')}</p>
    </div>
  );
}
