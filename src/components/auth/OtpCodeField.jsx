import { useEffect, useState } from 'react';
import { normalizePhoneDigits } from '@/lib/accountFormValidation';

export const OTP_LENGTH = 6;

export const RESEND_COOLDOWN_SECONDS = 60;

/** حقل رمز التحقق — يقبل الأرقام العربية والهندية، ويستدعي onComplete عند اكتمال الرمز (لصقاً أو كتابة) */
export function OtpCodeField({ label, value, onChange, onComplete, error, disabled = false, autoFocus = true }) {
  return (
    <label className="flex flex-col gap-1.5 text-start">
      {label && <span className="text-sm font-semibold text-ink">{label}</span>}
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        dir="ltr"
        maxLength={OTP_LENGTH}
        disabled={disabled}
        autoFocus={autoFocus}
        placeholder={'•'.repeat(OTP_LENGTH)}
        value={value}
        onChange={(e) => {
          const code = normalizePhoneDigits(e.target.value).replace(/\D/g, '').slice(0, OTP_LENGTH);
          onChange(code);
          if (code.length === OTP_LENGTH && code !== value) onComplete?.(code);
        }}
        className={`w-full rounded-btn border bg-surface py-3 text-center text-2xl font-bold tracking-[0.6em] text-ink placeholder:text-ink-soft/40 focus:outline-none focus:ring-2 ${
          error ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
        }`}
      />
      {error && <span className="text-xs text-accent-pink">{error}</span>}
    </label>
  );
}

/** عدّاد مهلة إعادة الإرسال — نفس مهلة الباك (PhoneOtpService::RESEND_COOLDOWN_SECONDS) */
export function useResendCountdown(startedAt) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!startedAt) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  if (!startedAt) return 0;
  return Math.max(0, RESEND_COOLDOWN_SECONDS - Math.floor((now - startedAt) / 1000));
}
