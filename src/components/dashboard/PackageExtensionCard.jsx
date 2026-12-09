import { useState } from 'react';
import { CalendarClock, CalendarDays, CalendarPlus, ChevronLeft, Clock3, CreditCard, Layers, Tag } from 'lucide-react';
import { ExtensionRequestModal } from '@/components/dashboard/ExtensionRequestModal';
import { ExtensionDetailsModal } from '@/components/dashboard/ExtensionDetailsModal';
import { useCheckoutBooking, useRequestBookingExtension } from '@/hooks/useBooking';
import { useCheckoutRedirect } from '@/hooks/useCheckoutRedirect';
import { useAuth } from '@/hooks/useAuth';
import { formatPrice } from '@/lib/currency';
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

/** حالات التمديد المدفوع — جلساته تُحسب ضمن الاشتراك */
const PAID_STATUSES = ['confirmed', 'active', 'completed'];

/** "جلسة واحدة" / "جلستان" / "3 جلسات" / "11 جلسة" */
function sessionsLabel(t, count) {
  if (count === 1) return t('dashboard.myPackages.sessionsWordOne');
  if (count === 2) return t('dashboard.myPackages.sessionsWordTwo');
  return `${count} ${t(count <= 10 ? 'dashboard.myPackages.sessionsWordFew' : 'dashboard.myPackages.sessionsWordMany')}`;
}

function StatTile({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
        <Icon size={16} />
      </span>
      <div className="text-start">
        <div className="text-xs text-ink-soft">{label}</div>
        <div className="text-sm font-bold text-ink">{value}</div>
      </div>
    </div>
  );
}

function ExtensionItem({ extension, number, onOpen }) {
  const t = useT();
  const { user } = useAuth();
  const currency = useCurrencyStore((s) => s.currency);
  const timeZone = user?.timezone || getBrowserTimezone();
  const sessionFormat = new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone });
  const isVoid = ['cancelled', 'expired'].includes(extension.status);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group flex w-full flex-col gap-3 rounded-xl border p-4 text-start transition-colors hover:border-primary/40 hover:bg-surface ${
        isVoid ? 'border-line/70 opacity-70' : 'border-line'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">
            {number}
          </span>
          <div className="text-start">
            <div className="font-bold text-ink">
              {t('dashboard.myPackages.extensionNumber')} {number}
              <span className="ms-2 font-medium text-ink-soft">· {sessionsLabel(t, extension.sessionsTotal)}</span>
            </div>
            <div className="mt-0.5 text-xs text-ink-soft">
              {t('dashboard.myPackages.extensionRequestedAt')} {formatDate(extension.createdAt)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-bold text-primary">{formatPrice(extension.price, currency)}</span>
          <span className={`rounded-pill px-3 py-1 text-xs font-bold ${STATUS_STYLES[extension.status] ?? 'bg-line/60 text-ink-soft'}`}>
            {t(`dashboard.myPackages.extensionStatus.${extension.status}`)}
          </span>
          <ChevronLeft size={16} className="text-ink-soft transition-transform group-hover:-translate-x-0.5" />
        </div>
      </div>

      {extension.sessions.length > 0 && !isVoid && (
        <div className="flex flex-wrap gap-2">
          {extension.sessions.map((session) => (
            <span
              key={session.scheduledAt}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs text-ink shadow-sm ring-1 ring-line"
            >
              <CalendarDays size={13} className="text-primary" />
              {sessionFormat.format(new Date(session.scheduledAt))}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

/**
 * تمديد اشتراك فردي: ملخص (سعر الجلسة، الجلسات المضافة، المهلة)، حالة الطلب المعلَّق، وسجل
 * التمديدات بمواعيد جلسات كل منها. النافذة نفسها في ExtensionRequestModal؛ الفحص الملزم في الباك اند.
 */
export function PackageExtensionCard({ pkg }) {
  const t = useT();
  const currency = useCurrencyStore((s) => s.currency);
  const [isOpen, setIsOpen] = useState(false);
  const [sentId, setSentId] = useState(null);
  // التمديد المعروض في نافذة التفاصيل (بدل الانتقال لصفحته)
  const [openedId, setOpenedId] = useState(null);
  const requestExtension = useRequestBookingExtension(pkg.bookingId);

  const reset = () => {
    setIsOpen(false);
    requestExtension.reset();
  };

  const checkout = useCheckoutBooking();
  const { isRedirecting, goToCheckout } = useCheckoutRedirect();

  // فوري كالحجز الفردي: المواعيد تُحجز ثم التحويل لـ Stripe مباشرة. إن فشل جلب رابط الدفع يبقى
  // التمديد قائماً بانتظار الدفع، ويكمله الطالب من هنا أو من "مطلوب منك" خلال المهلة
  const handleSubmit = (slots) => {
    requestExtension.mutate(slots, {
      onSuccess: (extension) => {
        setSentId(extension?.id ?? null);
        if (extension?.status !== 'pending_payment') {
          reset();
          return;
        }
        checkout.mutate(extension.id, {
          onSuccess: (result) => {
            if (!result?.checkout_url) return;
            goToCheckout({ value: extension.amount_paid, target: `booking-${extension.id}`, contentCategory: 'booking' }, result.checkout_url);
          },
          onSettled: reset,
        });
      },
    });
  };

  if (!pkg.canExtend && !pkg.extensionWindowExpired && pkg.extensions.length === 0) return null;

  // الأقدم أولاً — "التمديد 1" أول تمديد للاشتراك
  const ordered = [...pkg.extensions].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const addedSessions = pkg.extensions
    .filter((e) => PAID_STATUSES.includes(e.status))
    .reduce((sum, e) => sum + e.sessionsTotal, 0);
  const pending = ordered.find(
    (e) => e.status === 'pending_teacher_confirmation'
      || (e.status === 'pending_payment' && (!e.holdExpiresAt || new Date(e.holdExpiresAt) > new Date())),
  );

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white">
            <CalendarPlus size={18} />
          </span>
          <div className="text-start">
            <h3 className="text-base font-bold text-ink">{t('dashboard.myPackages.extendTitle')}</h3>
            <p className="text-xs text-ink-soft">{t('dashboard.myPackages.extendSubtitle')}</p>
          </div>
        </div>
        {pkg.canExtend && !pkg.hasPendingExtension && (
          <button
            type="button"
            onClick={() => {
              setSentId(null);
              setIsOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <CalendarPlus size={16} />
            {t('dashboard.myPackages.extendButton')}
          </button>
        )}
      </div>

      {(pkg.canExtend || pkg.extensions.length > 0) && (
        <div className="grid gap-2 sm:grid-cols-3">
          <StatTile
            icon={Tag}
            label={t('dashboard.myPackages.extendStatPrice')}
            value={formatPrice(Math.round(pkg.pricePerSession * 100) / 100, currency)}
          />
          <StatTile icon={Layers} label={t('dashboard.myPackages.extendStatAdded')} value={addedSessions} />
          <StatTile
            icon={CalendarClock}
            label={t('dashboard.myPackages.extendStatUntil')}
            value={pkg.extendableUntil ? formatDate(pkg.extendableUntil) : t('dashboard.myPackages.extendStatNoDeadline')}
          />
        </div>
      )}

      {pkg.extensionWindowExpired && (
        <div className="rounded-xl bg-line/40 p-3 text-sm font-medium text-ink-soft">{t('dashboard.myPackages.extendExpired')}</div>
      )}

      {sentId && (
        <div className="rounded-xl bg-success-light p-3 text-sm font-medium text-success">{t('dashboard.myPackages.extendSent')}</div>
      )}

      {pending && !sentId && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-3 text-sm font-medium ${
            pending.status === 'pending_payment' ? 'bg-primary-light text-primary' : 'bg-[#FFF6E5] text-[#B8860B]'
          }`}
        >
          <span className="flex items-center gap-2">
            {pending.status === 'pending_payment' ? <CreditCard size={16} /> : <Clock3 size={16} />}
            {t(pending.status === 'pending_payment' ? 'dashboard.myPackages.extendPendingPayment' : 'dashboard.myPackages.extendPendingApproval')}
          </span>
          <button
            type="button"
            onClick={() => setOpenedId(pending.id)}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold ${
              pending.status === 'pending_payment' ? 'bg-primary text-white hover:bg-primary-hover' : 'bg-white text-[#B8860B] hover:bg-white/80'
            }`}
          >
            {pending.status === 'pending_payment' ? t('dashboard.myPackages.payNow') : t('dashboard.myPackages.extendViewRequest')}
          </button>
        </div>
      )}

      {isOpen && (
        <ExtensionRequestModal
          title={t('dashboard.myPackages.extendTitle')}
          hint={t('dashboard.myPackages.extendHint')}
          submitLabel={t('dashboard.myPackages.extendSubmit')}
          pricePerSession={pkg.pricePerSession}
          packageId={pkg.packageId}
          schedules={pkg.schedules}
          durationMinutes={pkg.sessionDurationMinutes || 60}
          teacherAvailabilityTimes={pkg.teacherAvailabilityTimes}
          teacherTimezone={pkg.teacherTimezone}
          // نفس الأوقات المتاحة لحجز الباقة (available-slots)
          useAvailableSlots
          isPending={requestExtension.isPending || checkout.isPending || isRedirecting}
          error={requestExtension.isError ? requestExtension.error : null}
          onSubmit={handleSubmit}
          onClose={reset}
        />
      )}

      {ordered.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <span className="text-sm font-bold text-ink">
            {t('dashboard.myPackages.extensionsTitle')} ({ordered.length})
          </span>
          {ordered.map((extension, index) => (
            <ExtensionItem key={extension.id} extension={extension} number={index + 1} onOpen={() => setOpenedId(extension.id)} />
          ))}
        </div>
      )}

      {openedId && ordered.some((e) => e.id === openedId) && (() => {
        const index = ordered.findIndex((e) => e.id === openedId);
        const extension = ordered[index];
        return (
          <ExtensionDetailsModal
            extension={extension}
            number={index + 1}
            sessionsLabel={sessionsLabel(t, extension.sessionsTotal)}
            onClose={() => setOpenedId(null)}
          />
        );
      })()}
    </div>
  );
}
