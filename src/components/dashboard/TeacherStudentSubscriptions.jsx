import { useState } from 'react';
import { CalendarPlus, Clock3, Globe, Layers, Repeat, Tag } from 'lucide-react';
import { ExtensionRequestModal } from '@/components/dashboard/ExtensionRequestModal';
import { useCreateExtensionForStudent } from '@/hooks/useBooking';
import { formatPrice } from '@/lib/currency';
import { useCurrencyStore } from '@/store';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTime } from '@/lib/formatters';
import { getBrowserTimezone } from '@/lib/timezone';
import { useT } from '@/hooks/useT';

/** المعلم يحدد مواعيد التمديد بنفسه — أي يوم، بلا تقييد بأيام الباقة أو ساعات توفّره */
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day_of_week: day }));

/** "توقيت دمشق (UTC+3)" — اسم المنطقة بالعربية مع فرقها عن UTC */
function describeTimezone(timeZone) {
  try {
    const name = new Intl.DateTimeFormat('ar', { timeZone, timeZoneName: 'longGeneric' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value;
    const offset = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value
      ?.replace('GMT', 'UTC');
    return `${name ?? timeZone} (${offset === 'UTC' ? 'UTC+0' : offset})`;
  } catch {
    return timeZone;
  }
}

/** فرق الساعات بين منطقتين الآن — موجب: الطالب متقدّم على المعلم */
function hoursDifference(fromZone, toZone) {
  const minutesOf = (timeZone) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(new Date())
      .reduce((acc, { type, value }) => ({ ...acc, [type]: Number(value) }), {});
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) / 60000;
  };
  try {
    return (minutesOf(toZone) - minutesOf(fromZone)) / 60;
  } catch {
    return 0;
  }
}

function TimezoneNote({ teacherZone, studentZone }) {
  const t = useT();
  const diff = studentZone ? hoursDifference(teacherZone, studentZone) : 0;
  const hours = Math.abs(diff);
  const diffText = diff === 0
    ? t('dashboard.teacherStudents.tzSame')
    : t(diff > 0 ? 'dashboard.teacherStudents.tzAhead' : 'dashboard.teacherStudents.tzBehind').replace('{n}', hours);

  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">
      <Globe size={16} className="mt-0.5 shrink-0" />
      <div>
        <div className="font-bold">
          {t('dashboard.teacherStudents.tzYours')}: {describeTimezone(teacherZone)}
        </div>
        {studentZone && (
          <div>
            {t('dashboard.teacherStudents.tzStudent')}: {describeTimezone(studentZone)} — {diffText}
          </div>
        )}
        <div className="text-amber-700">{t('dashboard.teacherStudents.tzHint')}</div>
      </div>
    </div>
  );
}

/** "جلسة واحدة" / "جلستان" / "3 جلسات" / "11 جلسة" — نفس صيغ صفحة اشتراك الطالب */
function sessionsLabel(t, count) {
  if (count === 1) return t('dashboard.myPackages.sessionsWordOne');
  if (count === 2) return t('dashboard.myPackages.sessionsWordTwo');
  return `${count} ${t(count <= 10 ? 'dashboard.myPackages.sessionsWordFew' : 'dashboard.myPackages.sessionsWordMany')}`;
}

/** "تمديد واحد" / "تمديدان" / "3 تمديدات" */
function extensionsLabel(t, count) {
  if (count === 1) return t('dashboard.teacherStudents.extensionsOne');
  if (count === 2) return t('dashboard.teacherStudents.extensionsTwo');
  return `${count} ${t('dashboard.teacherStudents.subscriptionExtensions')}`;
}

const CHIP = 'inline-flex items-center gap-1.5 rounded-pill bg-surface px-3 py-1 text-xs font-medium text-ink-soft';

function SubscriptionRow({ subscription }) {
  const t = useT();
  const currency = useCurrencyStore((s) => s.currency);
  const [isOpen, setIsOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const createExtension = useCreateExtensionForStudent(subscription.bookingId);
  const pending = subscription.pendingExtension;
  const { user } = useAuth();
  const timeZone = user?.timezone || getBrowserTimezone();

  const close = () => {
    setIsOpen(false);
    createExtension.reset();
  };

  const handleSubmit = (slots) => {
    createExtension.mutate(slots, {
      onSuccess: () => {
        setSent(true);
        close();
      },
    });
  };

  return (
    <div className="flex flex-col gap-3 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-2 text-start">
          <div className="font-semibold text-ink">{subscription.packageTitle}</div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={CHIP}>
              <Layers size={13} className="text-primary" />
              {/* مع التمديدات المدفوعة: "المجموع جلستان" بدل "جلسة واحدة · تمديد واحد" */}
              {subscription.extensionsCount > 0
                ? `${t('dashboard.teacherStudents.totalSessionsPrefix')} ${sessionsLabel(t, subscription.totalSessions)}`
                : sessionsLabel(t, subscription.sessionsTotal)}
            </span>
            <span className={CHIP}>
              <Tag size={13} className="text-primary" />
              {t('dashboard.myPackages.extendPricePerSession')}
              {/* bdi: المبلغ ورمز العملة لا يختلطان باتجاه النص العربي حوله */}
              <bdi className="font-bold text-ink">{formatPrice(Math.round(subscription.pricePerSession * 100) / 100, currency)}</bdi>
            </span>
            {subscription.extensionsCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
                <Repeat size={13} />
                {extensionsLabel(t, subscription.extensionsCount)}
              </span>
            )}
          </div>
        </div>

        {pending ? (
          <div className="flex flex-col items-end gap-1 rounded-xl bg-[#FFF6E5] px-3 py-2 text-xs text-[#B8860B]">
            <span className="flex items-center gap-1.5 font-bold">
              <Clock3 size={14} />
              {t(
                pending.status === 'pending_payment'
                  ? 'dashboard.teacherStudents.pendingExtensionPayment'
                  : 'dashboard.teacherStudents.pendingExtensionApproval',
              )}
            </span>
            {/* عدد جلساته ومبلغه، ومتى تنتهي مهلة الدفع (بتوقيت المعلم) */}
            <span className="font-medium">
              {sessionsLabel(t, pending.sessions_total ?? 0)} · <bdi>{formatPrice(Number(pending.amount_paid ?? 0), currency)}</bdi>
              {pending.status === 'pending_payment' && pending.hold_expires_at && (
                <>
                  {' · '}
                  {t('dashboard.teacherStudents.pendingExtensionUntil')} {formatDateTime(pending.hold_expires_at, timeZone)}
                </>
              )}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setIsOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <CalendarPlus size={16} />
            {t('dashboard.teacherStudents.extendButton')}
          </button>
        )}
      </div>

      {sent && (
        <div className="rounded-xl bg-success-light p-3 text-sm font-medium text-success">{t('dashboard.teacherStudents.extendSent')}</div>
      )}

      {isOpen && (
        <ExtensionRequestModal
          title={t('dashboard.teacherStudents.extendTitle')}
          hint={t('dashboard.teacherStudents.extendHint')}
          submitLabel={t('dashboard.teacherStudents.extendSubmit')}
          pricePerSession={subscription.pricePerSession}
          packageId={subscription.packageId}
          schedules={ALL_DAYS}
          fullDay
          studentId={subscription.studentId}
          timezoneNote={<TimezoneNote teacherZone={timeZone} studentZone={subscription.studentTimezone} />}
          counterpartTimezone={subscription.studentTimezone}
          counterpartLabel={t('dashboard.teacherStudents.tzStudentTime')}
          isPending={createExtension.isPending}
          error={createExtension.isError ? createExtension.error : null}
          onSubmit={handleSubmit}
          onClose={close}
        />
      )}
    </div>
  );
}

/**
 * اشتراكات الطالب الفردية المدفوعة مع معلمه — المعلم يمدّد أياً منها بمواعيد يحددها، فتُحجز
 * الجلسات ويصل الطالب طلب دفع (BookingService::createExtensionByTeacher).
 */
export function TeacherStudentSubscriptions({ subscriptions }) {
  const t = useT();

  if (!subscriptions?.length) return null;

  return (
    <div className="rounded-2xl bg-white p-6 shadow-card">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <h3 className="flex items-center gap-2 font-bold text-ink">
          {t('dashboard.teacherStudents.subscriptionsTitle')}
          <CalendarPlus size={20} className="text-primary" />
        </h3>
      </div>
      <div className="divide-y divide-line">
        {subscriptions.map((subscription) => (
          <SubscriptionRow key={subscription.bookingId} subscription={subscription} />
        ))}
      </div>
    </div>
  );
}
