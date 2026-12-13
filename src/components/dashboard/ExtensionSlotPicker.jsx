import { useCallback, useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { AvailabilityCalendar, FULL_DAY_SLOT_TIMES } from '@/components/teacher/AvailabilityCalendar';
import { usePackageBusySlots } from '@/hooks/useBooking';
import { useBookingRules } from '@/hooks/useMeta';
import { useCalendarSessions } from '@/hooks/useDashboard';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';
import { rangesOverlap, findOwnConflict } from '@/lib/scheduleConflict';
import { fitsTeacherAvailabilityHours } from '@/lib/campaignWindows';
import { zonedWallTimeToUtcIso } from '@/lib/zonedDateTime';
import { getBrowserTimezone } from '@/lib/timezone';
import { packageService } from '@/services';

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** أول يوم وآخر يوم من شهر التقويم المعروض، بدءاً من اليوم — مدى جلب الأوقات المتاحة */
function visibleMonthRange(viewDate, today) {
  const first = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const last = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
  const from = first < today ? today : first;
  return from > last ? null : { from: toISODate(from), to: toISODate(last) };
}

/** "17:00" → "5:00 م" — نفس صيغة 12 ساعة في خانات الأوقات وباقي المنصة */
function to12h(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const period = h < 12 ? 'ص' : 'م';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${period}`;
}

function firstEmptyIndex(list) {
  const idx = list.findIndex((s) => !s);
  return idx === -1 ? list.length : idx;
}

/**
 * اختيار مواعيد جلسات التمديد بنفس تقويم وخانات أوقات حجز الباقة (BookingWidget/AvailabilityCalendar):
 * useAvailableSlots (الطالب): نفس الأوقات المتاحة التي يحجز منها الباقة (available-slots — أوقات
 * الباقة ناقص المشغول والإجازات ومهلة التحضير). بلاها (المعلم يحدد وقته، أو باقة معطّلة لا يرجع
 * لها المسار شيئاً): خانات اليوم على أيام الباقة، مع تعطيل الماضي وما خارج ساعات عمل المعلم
 * والمشغول (للمعلم) والمتعارض (لجدول الطالب). كل الأوقات بمنطقة الحساب، والفحص
 * الملزم يبقى في الباك اند.
 *
 * slots: [{ date: Date, time: 'HH:mm' } | null] بطول sessionsCount
 */
export function ExtensionSlotPicker({
  packageId,
  schedules,
  sessionsCount,
  durationMinutes = 60,
  teacherAvailabilityTimes = [],
  teacherTimezone = 'UTC',
  useAvailableSlots = false,
  // المعلم يمدّد لطالبه: اليوم كله (لا من 9:00 فقط)، وانشغال الطالب نفسه يُعلَّم أيضاً
  fullDay = false,
  studentId = null,
  // توقيت الطرف الآخر (الطالب حين يختار المعلم) — يُعرض مقابل كل موعد مختار
  counterpartTimezone = null,
  counterpartLabel = '',
  slots,
  onChange,
}) {
  const t = useT();
  const { user } = useAuth();
  const accountTz = user?.timezone || getBrowserTimezone();
  const today = useMemo(() => startOfDay(new Date()), []);
  const allowedDays = useMemo(() => [...new Set(schedules.map((s) => s.day_of_week))], [schedules]);

  const [viewDate, setViewDate] = useState(today);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState('');
  const [activeIndex, setActiveIndex] = useState(() => firstEmptyIndex(slots));

  const slotInstant = useCallback(
    (date, time) => new Date(zonedWallTimeToUtcIso(toISODate(date), time, accountTz)),
    [accountTz],
  );

  // بلا إعادة محاولة: الباقة المعطّلة يرفضها المسار (404) فنعود لخانات اليوم
  const monthRange = useMemo(() => visibleMonthRange(viewDate, today), [viewDate, today]);
  const { data: availableData, isSuccess: hasAvailableSlots } = useQuery({
    queryKey: ['packages', packageId, 'available-slots', monthRange?.from, monthRange?.to],
    queryFn: () => packageService.getAvailableSlots(packageId, monthRange.from, monthRange.to),
    enabled: useAvailableSlots && !!packageId && !!monthRange,
    staleTime: 30 * 1000,
    retry: false,
  });
  const availableByDate = useMemo(() => {
    const map = new Map();
    for (const slot of availableData?.slots ?? []) {
      const [hour, minute] = slot.startTime.split(':').map(Number);
      if (!map.has(slot.date)) map.set(slot.date, []);
      map.get(slot.date).push({ hour, minute });
    }
    return map;
  }, [availableData]);
  const usesAvailable = useAvailableSlots && hasAvailableSlots;

  // بلا available-slots (المعلم، أو باقة معطّلة): مهلة التحضير والمدى تُحجب هنا — الباك يرفضهما
  const { data: bookingRules } = useBookingRules(!usesAvailable);
  const minNoticeMs = (bookingRules?.minNoticeHours ?? 0) * 3600000;
  const maxAdvanceMs = (bookingRules?.maxAdvanceDays ?? 0) * 86400000;

  const { data: busySlots } = usePackageBusySlots(packageId, selectedDate ? toISODate(selectedDate) : null, studentId);
  const { data: mySessions } = useCalendarSessions();

  const slotStatus = useCallback(
    (time) => {
      if (!selectedDate) return 'available';
      const start = slotInstant(selectedDate, time);
      if (start.getTime() <= Date.now()) return 'past';
      if (!usesAvailable && start.getTime() < Date.now() + minNoticeMs) return 'past';
      if (!usesAvailable && maxAdvanceMs > 0 && start.getTime() > Date.now() + maxAdvanceMs) return 'past';
      // خارج ساعات عمل المعلم — معطّل كالمشغول (الباك يرفضه). الأوقات المتاحة من الباك مفحوصة هناك أصلاً
      if (!usesAvailable && !fitsTeacherAvailabilityHours(start, durationMinutes, teacherAvailabilityTimes, teacherTimezone)) return 'busy';
      const end = new Date(start.getTime() + durationMinutes * 60000);
      if (busySlots?.some((slot) => rangesOverlap(start, end, slot.start, slot.end))) return 'busy';
      if (findOwnConflict(mySessions, start, end)) return 'own';
      // جلسة أخرى من نفس طلب التمديد بوقت متداخل — الباك يرفض الطلب كله بسببها
      const overlapsChosen = slots.some((slot, i) => {
        if (!slot || i === activeIndex) return false;
        const otherStart = slotInstant(slot.date, slot.time);
        return rangesOverlap(start, end, otherStart, new Date(otherStart.getTime() + durationMinutes * 60000));
      });
      return overlapsChosen ? 'own' : 'available';
    },
    [selectedDate, slotInstant, durationMinutes, usesAvailable, minNoticeMs, maxAdvanceMs, teacherAvailabilityTimes, teacherTimezone, busySlots, mySessions, slots, activeIndex],
  );

  // نفس اللحظة بتوقيت الطرف الآخر — فقط حين يختلف توقيتاهما فعلاً
  const counterpartFormat = useMemo(
    () => (counterpartTimezone && counterpartTimezone !== accountTz
      ? new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: counterpartTimezone })
      : null),
    [counterpartTimezone, accountTz],
  );
  const counterpartTime = (date, time) => (counterpartFormat ? counterpartFormat.format(slotInstant(date, time)) : null);

  const isEditingSlot = activeIndex < sessionsCount;
  const canConfirm = selectedDate && selectedTime && slotStatus(selectedTime) === 'available';

  const isDateAllowed = usesAvailable ? (date) => availableByDate.has(toISODate(date)) : undefined;

  const handleSelectDate = (date) => {
    if (isDateAllowed ? !isDateAllowed(date) : !allowedDays.includes(date.getDay())) return;
    setSelectedDate(date);
    setSelectedTime('');
  };

  const handleConfirmSlot = () => {
    if (!canConfirm) return;
    const next = [...slots];
    next[activeIndex] = { date: selectedDate, time: selectedTime };
    onChange(next);
    setActiveIndex(firstEmptyIndex(next));
    setSelectedDate(null);
    setSelectedTime('');
  };

  const handleEditSlot = (index) => {
    setActiveIndex(index);
    setSelectedDate(slots[index]?.date ?? null);
    setSelectedTime(slots[index]?.time ?? '');
  };

  const handleRemoveSlot = (index) => {
    const next = [...slots];
    next[index] = null;
    onChange(next);
    setActiveIndex(index);
    setSelectedDate(null);
    setSelectedTime('');
  };

  if (allowedDays.length === 0 && !usesAvailable) {
    return <p className="py-2 text-center text-sm text-ink-soft">{t('booking.noSlotsAvailable')}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {slots.some(Boolean) && (
        <div>
          <h3 className="mb-2 text-start text-sm font-bold text-ink">{t('booking.chosenSessionsTitle')}</h3>
          <ul className="flex flex-col gap-1.5">
            {slots.map((slot, i) =>
              slot ? (
                <li
                  key={i}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm ${
                    activeIndex === i ? 'border-primary bg-primary-light/40' : 'border-line'
                  }`}
                >
                  <span className="text-ink">
                    {t('booking.sessionLabel')} {i + 1}:{' '}
                    {new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'short' }).format(slot.date)} · {to12h(slot.time)}
                    {counterpartFormat && (
                      <span className="mt-0.5 block text-xs text-amber-700">
                        {counterpartLabel}: {counterpartTime(slot.date, slot.time)}
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEditSlot(i)}
                      aria-label={t('booking.editSlot')}
                      className="rounded-full p-1 text-primary hover:bg-primary/10"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(i)}
                      aria-label={t('booking.removeSlot')}
                      className="rounded-full p-1 text-[#FF383C] hover:bg-[#FF383C]/10"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ) : null,
            )}
          </ul>
        </div>
      )}

      {isEditingSlot && (
        <>
          {sessionsCount > 1 && (
            <p className="text-start text-xs font-medium text-primary">
              {t('booking.sessionLabel')} {activeIndex + 1} {t('booking.ofLabel')} {sessionsCount}
            </p>
          )}

          <AvailabilityCalendar
            allowedDays={allowedDays}
            isDateAllowed={isDateAllowed}
            slotTimes={
              usesAvailable
                ? (selectedDate && availableByDate.get(toISODate(selectedDate))) || []
                : fullDay
                  ? FULL_DAY_SLOT_TIMES
                  : undefined
            }
            viewDate={viewDate}
            onPrevMonth={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
            onNextMonth={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
            today={today}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            selectedTime={selectedTime}
            onSelectTime={setSelectedTime}
            slotStatus={slotStatus}
          />

          {!usesAvailable && bookingRules?.minNoticeHours > 0 && (
            <p className="text-center text-xs text-ink-soft">
              {t('booking.minNoticeHint').replace('{hours}', bookingRules.minNoticeHours)}
            </p>
          )}

          {usesAvailable && availableByDate.size === 0 && (
            <p className="text-center text-xs text-ink-soft">{t('booking.noSlotsThisMonth')}</p>
          )}

          {selectedDate && selectedTime && counterpartFormat && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-800">
              {counterpartLabel}: {counterpartTime(selectedDate, selectedTime)}
            </p>
          )}

          {selectedDate && selectedTime && (
            <button
              type="button"
              disabled={!canConfirm}
              onClick={handleConfirmSlot}
              className="w-full rounded-xl border-2 border-primary bg-primary/5 py-2.5 text-sm font-bold text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:border-line disabled:bg-line/20 disabled:text-ink-soft"
            >
              {slots[activeIndex] ? t('booking.updateSlot') : t('booking.confirmSlot')}
            </button>
          )}
        </>
      )}
    </div>
  );
}
