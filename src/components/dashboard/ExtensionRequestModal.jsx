import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { ApiErrorList } from '@/components/ui';
import { ExtensionSlotPicker } from '@/components/dashboard/ExtensionSlotPicker';
import { formatPrice } from '@/lib/currency';
import { useCurrencyStore } from '@/store';
import { useT } from '@/hooks/useT';

/** نفس BookingService::MAX_EXTENSION_SESSIONS */
const MAX_EXTENSION_SESSIONS = 20;

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * نافذة تمديد اشتراك فردي — عدد الجلسات، سعرها (سعر الجلسة المدفوع في الأصلي)، ومواعيدها.
 * مشتركة بين طلب الطالب (PackageExtensionCard) وتمديد المعلم لطالبه (TeacherStudentDetailsPage).
 * onSubmit تستقبل slots بشكل الباك اند: [{ date: 'YYYY-MM-DD', start_time: 'HH:mm' }].
 */
export function ExtensionRequestModal({
  title,
  hint,
  submitLabel,
  pricePerSession,
  // المعلم لا يرى سعر الجلسة — يُخفى مربع السعر والإجمالي في تمديده لطالبه
  showPrice = true,
  packageId,
  schedules,
  durationMinutes = 60,
  teacherAvailabilityTimes = [],
  teacherTimezone = 'UTC',
  useAvailableSlots = false,
  fullDay = false,
  studentId = null,
  // ملاحظة فوق التقويم (توقيت الإدخال وتوقيت الطالب) + توقيت الطرف الآخر لكل موعد مختار
  timezoneNote = null,
  counterpartTimezone = null,
  counterpartLabel = '',
  isPending,
  error,
  onSubmit,
  onClose,
}) {
  const t = useT();
  const currency = useCurrencyStore((s) => s.currency);
  const [count, setCount] = useState(1);
  const [slots, setSlots] = useState([null]);
  const filledCount = slots.filter(Boolean).length;

  const changeCount = (next) => {
    const value = Math.min(MAX_EXTENSION_SESSIONS, Math.max(1, next));
    setCount(value);
    setSlots((prev) => Array.from({ length: value }, (_, i) => prev[i] ?? null));
  };

  const handleSubmit = () => onSubmit(slots.map((s) => ({ date: toISODate(s.date), start_time: s.time })));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.myPackages.extendCancel')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">{title}</h3>
          <span className="w-8" />
        </div>

        {hint && <p className="text-sm text-ink-soft">{hint}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-3 text-sm">
          <span className="font-bold text-ink">{t('dashboard.myPackages.extendSessionsCount')}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeCount(count - 1)}
              disabled={count <= 1}
              aria-label="-"
              className="rounded-full border border-line p-1.5 text-ink hover:bg-line/50 disabled:opacity-40"
            >
              <Minus size={14} />
            </button>
            <span className="w-8 text-center font-bold text-ink">{count}</span>
            <button
              type="button"
              onClick={() => changeCount(count + 1)}
              disabled={count >= MAX_EXTENSION_SESSIONS}
              aria-label="+"
              className="rounded-full border border-line p-1.5 text-ink hover:bg-line/50 disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {showPrice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-light/50 p-3 text-sm">
            <span className="text-ink-soft">
              {t('dashboard.myPackages.extendPricePerSession')}:{' '}
              <span className="font-bold text-ink">{formatPrice(Math.round(pricePerSession * 100) / 100, currency)}</span>
            </span>
            <span className="text-ink-soft">
              {t('dashboard.myPackages.extendTotal')}:{' '}
              <span className="font-bold text-primary">{formatPrice(Math.round(pricePerSession * count * 100) / 100, currency)}</span>
            </span>
          </div>
        )}

        {timezoneNote}

        <ExtensionSlotPicker
          key={count}
          packageId={packageId}
          schedules={schedules}
          sessionsCount={count}
          durationMinutes={durationMinutes}
          teacherAvailabilityTimes={teacherAvailabilityTimes}
          teacherTimezone={teacherTimezone}
          useAvailableSlots={useAvailableSlots}
          fullDay={fullDay}
          studentId={studentId}
          counterpartTimezone={counterpartTimezone}
          counterpartLabel={counterpartLabel}
          slots={slots}
          onChange={setSlots}
        />

        {error && <ApiErrorList error={error} labelFor={() => null} />}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={filledCount < count || isPending}
            onClick={handleSubmit}
            className="flex-1 rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {isPending ? t('dashboard.myPackages.extendSubmitting') : submitLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-6 py-2.5 text-sm text-ink hover:bg-line/40"
          >
            {t('dashboard.myPackages.extendCancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
