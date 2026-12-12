import { useState } from 'react';
import { ApiErrorList, Button } from '@/components/ui';
import { useConfirmPhoneChange, useSendPhoneChangeCode } from '@/hooks/useProfile';
import { useT } from '@/hooks/useT';
import { useLocaleStore } from '@/store';
import {
  DEFAULT_PHONE_COUNTRY,
  PhoneNumberField,
  isPlausiblePhone,
  toInternationalPhone,
} from '@/components/auth/PhoneNumberField';
import { OTP_LENGTH, OtpCodeField, useResendCountdown } from '@/components/auth/OtpCodeField';

const FIELD_LABELS = { phone: 'رقم الهاتف', code: 'رمز التحقق' };
const errorLabel = (path) => FIELD_LABELS[path] ?? path;

/**
 * رقم الطالب أو المعلم متى كان وسيلة دخوله (الدخول بالهاتف مفعّل): يُعرض للقراءة فقط، ويتغير فقط بتأكيد
 * الرقم الجديد برمز واتساب (PhoneOtpService::confirmPhoneChange) — لا من نموذج البيانات العادي.
 * onChanged(phone): بعد التأكيد، لنموذج يحمل نسخته من الرقم (ملف المعلم).
 */
export function PhoneChangeField({ currentPhone, onChanged }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const sendCode = useSendPhoneChangeCode();
  const confirm = useConfirmPhoneChange();

  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState({ country: DEFAULT_PHONE_COUNTRY, number: '' });
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [code, setCode] = useState('');
  const [sentAt, setSentAt] = useState(null);
  const [done, setDone] = useState(false);

  const secondsLeft = useResendCountdown(sentAt);
  const internationalPhone = toInternationalPhone(phone.country, phone.number);
  const phoneError = phoneTouched && !isPlausiblePhone(phone.number) ? t('auth.phoneLogin.phoneInvalid') : null;

  const reset = () => {
    setOpen(false);
    setPhone({ country: DEFAULT_PHONE_COUNTRY, number: '' });
    setPhoneTouched(false);
    setCode('');
    setSentAt(null);
    sendCode.reset();
    confirm.reset();
  };

  const requestCode = () => {
    setPhoneTouched(true);
    if (!isPlausiblePhone(phone.number)) return;
    confirm.reset();
    sendCode.mutate(internationalPhone, {
      onSuccess: () => {
        setSentAt(Date.now());
        setCode('');
      },
    });
  };

  const submitCode = (value = code) => {
    if (value.length !== OTP_LENGTH || confirm.isPending) return;
    confirm.mutate(
      { phone: internationalPhone, code: value },
      {
        onSuccess: (data) => {
          reset();
          setDone(true);
          onChanged?.(data.phone);
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-1.5 sm:col-span-2">
      <span className="text-sm font-semibold text-ink">{t('studentSettings.phoneLabel')}</span>
      <div className="flex items-center gap-3">
        <div
          dir="ltr"
          className={`flex-1 rounded-btn border border-line bg-surface p-3 text-left text-sm ${currentPhone ? 'text-ink' : 'text-ink-soft'}`}
        >
          {currentPhone || t('studentSettings.phoneEmpty')}
        </div>
        {!open && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDone(false);
              setOpen(true);
            }}
          >
            {currentPhone ? t('studentSettings.phoneChange') : t('studentSettings.phoneAdd')}
          </Button>
        )}
      </div>
      {done ? (
        <span className="text-xs text-primary">{t('studentSettings.phoneChangeSuccess')}</span>
      ) : (
        <span className="text-xs text-ink-soft">{t('studentSettings.phoneLockedHint')}</span>
      )}

      {open && (
        <div className="mt-2 flex flex-col gap-4 rounded-card border border-line bg-surface p-4">
          <p className="text-sm font-semibold text-ink">{t('studentSettings.phoneChangeTitle')}</p>

          {!sentAt ? (
            <PhoneNumberField
              label={t('studentSettings.phoneChangeNewLabel')}
              value={phone}
              onChange={setPhone}
              error={phoneError}
              locale={locale}
              autoFocus
            />
          ) : (
            <>
              <p className="text-sm text-ink-soft">
                {t('studentSettings.phoneChangeCodeSent')}{' '}
                <span dir="ltr" className="font-semibold text-ink">
                  {internationalPhone}
                </span>
              </p>
              <OtpCodeField label={t('auth.phoneLogin.codeLabel')} value={code} onChange={setCode} onComplete={submitCode} />
            </>
          )}

          {sendCode.isError && <ApiErrorList error={sendCode.error} labelFor={errorLabel} />}
          {confirm.isError && <ApiErrorList error={confirm.error} labelFor={errorLabel} />}

          <div className="flex flex-wrap items-center gap-3">
            {!sentAt ? (
              <Button type="button" onClick={requestCode} disabled={sendCode.isPending}>
                {sendCode.isPending ? t('auth.phoneLogin.sending') : t('studentSettings.phoneChangeSend')}
              </Button>
            ) : (
              <>
                <Button type="button" onClick={() => submitCode()} disabled={confirm.isPending || code.length !== OTP_LENGTH}>
                  {confirm.isPending ? t('studentSettings.saving') : t('studentSettings.phoneChangeConfirm')}
                </Button>
                <button
                  type="button"
                  onClick={requestCode}
                  disabled={secondsLeft > 0 || sendCode.isPending}
                  className="text-sm font-medium text-primary hover:opacity-70 disabled:cursor-not-allowed disabled:text-ink-soft"
                >
                  {secondsLeft > 0
                    ? t('auth.phoneLogin.resendIn').replace('{seconds}', secondsLeft)
                    : t('auth.phoneLogin.resend')}
                </button>
              </>
            )}
            <button type="button" onClick={reset} className="text-sm font-medium text-ink-soft hover:text-ink">
              {t('studentSettings.phoneChangeCancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
