import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Crown, GraduationCap, Mail } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { ApiErrorList } from '@/components/ui';
import { useCurrencyStore } from '@/store';
import { convertPrice } from '@/lib/currency';
import { useSendGuestSupportPackageCode, useGuestPurchaseSupportPackage } from '@/hooks/useAcademicSupporterBrowse';
import { useT } from '@/hooks/useT';
import { useCheckoutRedirect } from '@/hooks/useCheckoutRedirect';

const CURRENCY_SYMBOL = { USD: '$', EUR: '€', GBP: '£', AED: 'د.إ' };

function priceLabel(amount, code) {
  const value = convertPrice(amount ?? 0, code).toLocaleString('en-US');
  return `${value} ${CURRENCY_SYMBOL[code] ?? code}`;
}

/**
 * شراء باقة دعم عبر رابط مشاركة بلا حساب: اسم + رقم هاتف، رمز تحقق عبر واتساب، ثم الدفع —
 * يوازي SupportPackageDetailsDrawer (الدفع نفسه ذات الآلية بعد الشراء) وخطوة الزائر بـ
 * BookingWidget.jsx (guestTrial)، بس برقم هاتف/واتساب بدل بريد، ودفع فعلي بدل حجز مجاني.
 */
export function GuestSupportPackageCheckoutDrawer({ supportPackage, onClose }) {
  const t = useT();
  const location = useLocation();
  const currency = useCurrencyStore((s) => s.currency);
  const [couponCode, setCouponCode] = useState('');
  const [guest, setGuest] = useState({ name: '', phone: '', code: '' });
  const [codeSent, setCodeSent] = useState(false);

  const sendCode = useSendGuestSupportPackageCode(supportPackage?.id);
  const purchase = useGuestPurchaseSupportPackage(supportPackage?.id);
  const { isRedirecting, goToCheckout } = useCheckoutRedirect();
  const isPaying = purchase.isPending || isRedirecting;

  const reset = () => {
    setGuest({ name: '', phone: '', code: '' });
    setCodeSent(false);
    sendCode.reset();
    purchase.reset();
  };

  const handleClose = () => {
    reset();
    onClose?.();
  };

  const handleSendCode = () => {
    if (!guest.phone.trim()) return;
    sendCode.mutate(guest.phone.trim(), { onSuccess: () => setCodeSent(true) });
  };

  const handlePay = () => {
    if (!supportPackage || !guest.name.trim() || !guest.phone.trim() || !guest.code.trim()) return;
    purchase.mutate(
      { phone: guest.phone.trim(), code: guest.code.trim(), name: guest.name.trim(), couponCode: couponCode.trim() || undefined },
      {
        onSuccess: (data) => {
          if (!data?.checkout_url) return;
          goToCheckout(
            {
              value: data.purchase?.amount,
              target: data.purchase?.id && `support-package-purchase-${data.purchase.id}`,
              contentCategory: 'support_package_purchase',
            },
            data.checkout_url,
          );
        },
      },
    );
  };

  const canSendCode = guest.name.trim().length > 0 && guest.phone.trim().length > 0 && !sendCode.isPending;
  const canPay = codeSent && guest.code.trim().length === 6 && !isPaying;

  return (
    <Drawer open={Boolean(supportPackage)} onClose={handleClose} title={supportPackage?.title}>
      {supportPackage && (
        <div className="flex flex-col gap-5 text-start">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            {supportPackage.tier === 'premium' ? <Crown size={13} className="text-amber-500" /> : <GraduationCap size={13} />}
            {t(`academicSupporter.supportPackages.tier${supportPackage.tier === 'premium' ? 'Premium' : 'Basic'}`)}
          </span>

          <div className="rounded-2xl bg-primary-light p-4">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-primary" dir="ltr">
                {priceLabel(supportPackage.price, currency)}
              </span>
              <span className="text-sm text-ink-soft">{t('academicSupporter.supportPackages.priceLabel')}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-3 text-start">
            <div>
              <h3 className="text-sm font-bold text-ink">{t('academicSupporter.supportPackages.guestCheckout.title')}</h3>
              <p className="mt-0.5 text-xs text-ink-soft">{t('academicSupporter.supportPackages.guestCheckout.subtitle')}</p>
            </div>

            <input
              type="text"
              maxLength={150}
              value={guest.name}
              disabled={codeSent}
              onChange={(e) => setGuest((g) => ({ ...g, name: e.target.value }))}
              placeholder={t('academicSupporter.supportPackages.guestCheckout.namePlaceholder')}
              className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />
            <input
              type="tel"
              dir="ltr"
              maxLength={25}
              value={guest.phone}
              disabled={codeSent}
              onChange={(e) => setGuest((g) => ({ ...g, phone: e.target.value }))}
              placeholder={t('academicSupporter.supportPackages.guestCheckout.phonePlaceholder')}
              className="w-full rounded-xl border border-line bg-surface p-3 text-left text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />

            {sendCode.isError && <ApiErrorList error={sendCode.error} labelFor={() => null} />}

            {!codeSent && (
              <button
                type="button"
                disabled={!canSendCode}
                onClick={handleSendCode}
                className="rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {sendCode.isPending
                  ? t('academicSupporter.supportPackages.subscribing')
                  : t('academicSupporter.supportPackages.guestCheckout.sendCode')}
              </button>
            )}

            {codeSent && (
              <>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Mail size={13} />
                  {t('academicSupporter.supportPackages.guestCheckout.codeSent')}
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  maxLength={6}
                  value={guest.code}
                  onChange={(e) => setGuest((g) => ({ ...g, code: e.target.value.replace(/\D/g, '') }))}
                  placeholder={t('academicSupporter.supportPackages.guestCheckout.codePlaceholder')}
                  className="w-full rounded-xl border border-line bg-surface p-3 text-center text-lg tracking-[0.5em] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => {
                    setCodeSent(false);
                    sendCode.reset();
                    purchase.reset();
                    setGuest((g) => ({ ...g, code: '' }));
                  }}
                  className="self-start text-xs font-medium text-primary hover:opacity-70"
                >
                  {t('academicSupporter.supportPackages.guestCheckout.changeNumber')}
                </button>
              </>
            )}

            <p className="text-xs text-ink-soft">
              {t('academicSupporter.supportPackages.guestCheckout.haveAccount')}{' '}
              <Link to="/login" state={{ from: location }} className="font-medium text-primary hover:opacity-70">
                {t('academicSupporter.supportPackages.guestCheckout.login')}
              </Link>
            </p>
          </div>

          {codeSent && (
            <label className="flex flex-col gap-1.5 text-start">
              <span className="text-sm font-bold text-ink">{t('booking.couponLabel')}</span>
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder={t('booking.couponPlaceholder')}
                dir="ltr"
                className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink placeholder:text-ink-soft/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
          )}

          {purchase.isError && <ApiErrorList error={purchase.error} labelFor={() => null} />}

          {codeSent && (
            <button
              type="button"
              disabled={!canPay}
              onClick={handlePay}
              className="rounded-2xl bg-primary py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isPaying ? t('academicSupporter.supportPackages.subscribing') : t('academicSupporter.supportPackages.payNow')}
            </button>
          )}
        </div>
      )}
    </Drawer>
  );
}
