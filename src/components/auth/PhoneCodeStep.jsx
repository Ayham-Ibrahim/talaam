import { useState } from 'react';
import { useT } from '@/hooks/useT';
import { useLocaleStore } from '@/store';
import {
  DEFAULT_PHONE_COUNTRY,
  PhoneNumberField,
  isPlausiblePhone,
  toInternationalPhone,
} from '@/components/auth/PhoneNumberField';
import { OTP_LENGTH, OtpCodeField, useResendCountdown } from '@/components/auth/OtpCodeField';

/**
 * حالة "رقم ← رمز على واتساب" لنماذج التسجيل وربط الرقم: الرقم في الخطوة الأولى، ثم الرمز مع
 * الرقم ظاهراً ورابط لتغييره وإعادة إرسال بعد مهلة الباك. send(phone, { onSuccess }) هو mutate
 * الخاص بكل نموذج (رمز تسجيل / رمز ربط).
 */
export function usePhoneCodeStep(initialPhone) {
  const [phone, setPhone] = useState(initialPhone ?? { country: DEFAULT_PHONE_COUNTRY, number: '' });
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [step, setStep] = useState('phone');
  const [code, setCode] = useState('');
  const [sentAt, setSentAt] = useState(null);

  const internationalPhone = toInternationalPhone(phone.country, phone.number);
  const phoneValid = isPlausiblePhone(phone.number);

  return {
    phone,
    setPhone,
    phoneTouched,
    internationalPhone,
    phoneValid,
    step,
    code,
    setCode,
    sentAt,
    codeComplete: code.length === OTP_LENGTH,
    /** يتحقق من الرقم محلياً ثم يرسل — false إن كان الرقم ناقصاً */
    request(send) {
      setPhoneTouched(true);
      if (!phoneValid) return false;
      send(internationalPhone, {
        onSuccess: () => {
          setSentAt(Date.now());
          setCode('');
          setStep('code');
        },
      });
      return true;
    },
    backToPhone() {
      setStep('phone');
      setCode('');
    },
  };
}

/** واجهة الخطوتين — الأزرار والأخطاء عند النموذج الأب */
export function PhoneCodeStepFields({ state, label, hint, onResend, resendPending, onComplete }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const secondsLeft = useResendCountdown(state.sentAt);

  if (state.step === 'phone') {
    return (
      <PhoneNumberField
        label={label}
        value={state.phone}
        onChange={state.setPhone}
        error={state.phoneTouched && !state.phoneValid ? t('auth.phoneLogin.phoneInvalid') : null}
        hint={hint}
        locale={locale}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-btn border border-line bg-surface px-4 py-3 text-sm text-ink-soft">
        {t('auth.phoneLogin.codeSentTo')}{' '}
        <span dir="ltr" className="font-semibold text-ink">
          {state.internationalPhone}
        </span>
        <button type="button" onClick={state.backToPhone} className="ms-2 font-medium text-primary hover:opacity-70">
          {t('auth.phoneLogin.changeNumber')}
        </button>
        <p className="mt-1 text-xs">{t('auth.phoneLogin.codeSentHint')}</p>
      </div>

      <OtpCodeField label={t('auth.phoneLogin.codeLabel')} value={state.code} onChange={state.setCode} onComplete={onComplete} />

      <button
        type="button"
        onClick={onResend}
        disabled={secondsLeft > 0 || resendPending}
        className="text-center text-sm font-medium text-primary transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:text-ink-soft disabled:opacity-100"
      >
        {secondsLeft > 0
          ? t('auth.phoneLogin.resendIn').replace('{seconds}', secondsLeft)
          : resendPending
            ? t('auth.phoneLogin.sending')
            : t('auth.phoneLogin.resend')}
      </button>
    </div>
  );
}
