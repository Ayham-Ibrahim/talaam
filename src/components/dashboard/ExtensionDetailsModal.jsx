import { CalendarDays, Clock3, CreditCard, Hash, Layers, Tag, X } from 'lucide-react';
import { ApiErrorList } from '@/components/ui';
import { PolicyNotice } from '@/components/common/PolicyNotice';
import { useCheckoutBooking } from '@/hooks/useBooking';
import { useCheckoutRedirect } from '@/hooks/useCheckoutRedirect';
import { useAuth } from '@/hooks/useAuth';
import { formatPrice } from '@/lib/currency';
import { formatDateTime } from '@/lib/formatters';
import { getBrowserTimezone } from '@/lib/timezone';
import { useCurrencyStore } from '@/store';
import { useT } from '@/hooks/useT';

/** "13 يناير 2026" بأرقام لاتينية — كأوقات الجلسات المعروضة بجانبها (formatDate بـ ar-SA أرقامه هندية) */
const dateFormat = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' });
function formatDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date);
}

const STATUS_STYLES = {
  pending_teacher_confirmation: 'bg-[#FFF6E5] text-[#B8860B]',
  pending_payment: 'bg-primary-light text-primary',
  confirmed: 'bg-success-light text-success',
  active: 'bg-success-light text-success',
  completed: 'bg-line/60 text-ink-soft',
  cancelled: 'bg-[#FDF0F0] text-[#C03A2B]',
  expired: 'bg-line/60 text-ink-soft',
};

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-3 text-sm">
      <span className="flex items-center gap-2 text-ink-soft">
        <Icon size={15} className="text-primary" />
        {label}
      </span>
      <span className="font-semibold text-ink">{children}</span>
    </div>
  );
}

/**
 * تفاصيل تمديد واحد في نافذة — حالته، عدد جلساته وسعرها، مواعيده (الجلسات الفعلية، أو المطلوبة
 * قبل موافقة المعلم)، سبب الرفض إن وُجد، والدفع مباشرة إن كان بانتظار الدفع.
 */
export function ExtensionDetailsModal({ extension, number, title, sessionsLabel, onClose }) {
  const t = useT();
  const { user } = useAuth();
  const currency = useCurrencyStore((s) => s.currency);
  const checkout = useCheckoutBooking();
  const { isRedirecting, goToCheckout } = useCheckoutRedirect();
  const timeZone = user?.timezone || getBrowserTimezone();
  const sessionFormat = new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long', timeZone });
  const timeFormat = new Intl.DateTimeFormat('ar', { hour: 'numeric', minute: '2-digit', timeZone });

  const rawId = String(extension.id).split('-')[1];
  const isPayable = extension.status === 'pending_payment' && (!extension.holdExpiresAt || new Date(extension.holdExpiresAt) > new Date());
  const isAwaitingTeacher = extension.status === 'pending_teacher_confirmation';
  const showSessions = extension.sessions.length > 0 && !['cancelled', 'expired'].includes(extension.status);

  const handlePay = () => {
    checkout.mutate(rawId, {
      onSuccess: (result) => {
        if (!result?.checkout_url) return;
        goToCheckout({ value: extension.price, target: extension.id, contentCategory: 'booking' }, result.checkout_url);
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.myPackages.extendCancel')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">
            {title ?? `${t('dashboard.myPackages.extensionNumber')} ${number}`}
          </h3>
          <span className="w-8" />
        </div>

        <div className="flex justify-center">
          <span className={`rounded-pill px-4 py-1.5 text-sm font-bold ${STATUS_STYLES[extension.status] ?? 'bg-line/60 text-ink-soft'}`}>
            {t(`dashboard.myPackages.extensionStatus.${extension.status}`)}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <InfoRow icon={Layers} label={t('dashboard.myPackages.extendSessionsCount')}>
            {sessionsLabel}
          </InfoRow>
          <InfoRow icon={Tag} label={t('dashboard.myPackages.extendTotal')}>
            <span className="text-primary">{formatPrice(extension.price, currency)}</span>
          </InfoRow>
          {extension.createdAt && (
            <InfoRow icon={CalendarDays} label={t('dashboard.myPackages.extensionRequestedAt')}>
              {formatDate(extension.createdAt)}
            </InfoRow>
          )}
          {extension.reference && (
            <InfoRow icon={Hash} label={t('dashboard.myPackages.extensionReference')}>
              <span dir="ltr" className="font-mono text-xs">{extension.reference}</span>
            </InfoRow>
          )}
        </div>

        {(showSessions || (isAwaitingTeacher && extension.requestedSlots.length > 0)) && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-bold text-ink">
              {t(showSessions ? 'dashboard.myPackages.extensionScheduleTitle' : 'dashboard.myPackages.extensionRequestedTimes')}
            </span>
            <ul className="flex flex-col gap-1.5">
              {showSessions
                ? extension.sessions.map((session) => {
                    const start = new Date(session.scheduledAt);
                    return (
                      <li key={session.scheduledAt} className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm text-ink">
                        <CalendarDays size={15} className="shrink-0 text-primary" />
                        <span className="font-medium">{sessionFormat.format(start)}</span>
                        <span className="text-ink-soft">·</span>
                        <span>{timeFormat.format(start)}</span>
                        {session.durationMin && (
                          <span className="ms-auto text-xs text-ink-soft">
                            {session.durationMin} {t('dashboard.myPackages.minutesShort')}
                          </span>
                        )}
                      </li>
                    );
                  })
                : extension.requestedSlots.map((slot, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-sm text-ink">
                      <CalendarDays size={15} className="shrink-0 text-primary" />
                      {/* startsAt: اللحظة الفعلية بتوقيت الحساب؛ الاحتياط وقت الحائط الخام كما طُلب */}
                      <span className="font-medium">{slot.startsAt ? sessionFormat.format(new Date(slot.startsAt)) : slot.date}</span>
                      <span className="text-ink-soft">·</span>
                      <span>{slot.startsAt ? timeFormat.format(new Date(slot.startsAt)) : slot.start_time?.slice(0, 5)}</span>
                    </li>
                  ))}
            </ul>
          </div>
        )}

        {isAwaitingTeacher && (
          <div className="flex items-center gap-2 rounded-xl bg-[#FFF6E5] p-3 text-sm font-medium text-[#B8860B]">
            <Clock3 size={16} />
            {t('dashboard.myPackages.extendPendingApproval')}
          </div>
        )}

        {extension.status === 'cancelled' && extension.cancellationReason && (
          <div className="rounded-xl bg-[#FDF0F0] p-3 text-sm text-[#C03A2B]">
            <span className="font-bold">{t('dashboard.myPackages.extensionRejectReason')}: </span>
            {extension.cancellationReason}
          </div>
        )}

        {isPayable && (
          <div className="flex flex-col gap-3 rounded-xl bg-primary-light p-4">
            <span className="flex items-center gap-2 text-sm font-medium text-primary">
              <CreditCard size={16} />
              {t('dashboard.myPackages.extendPendingPayment')}
            </span>
            {extension.holdExpiresAt && (
              <span className="text-xs text-ink-soft">
                {t('notifications.bookingExtensionPaymentDeadline')} {formatDateTime(extension.holdExpiresAt, timeZone)}
              </span>
            )}
            <button
              type="button"
              disabled={checkout.isPending || isRedirecting}
              onClick={handlePay}
              className="rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {checkout.isPending || isRedirecting ? t('dashboard.myPackages.processingPayment') : t('dashboard.myPackages.payNow')}
            </button>
            {checkout.isError && <ApiErrorList error={checkout.error} labelFor={() => null} />}
            <PolicyNotice policySlug="student-policy" className="bg-white/70">
              {t('policyNotice.payment')}
            </PolicyNotice>
          </div>
        )}
      </div>
    </div>
  );
}
