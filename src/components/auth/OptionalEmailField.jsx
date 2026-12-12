import { useAuth, useLoginOptions } from '@/hooks/useAuth';
import { validateEmail } from '@/lib/accountFormValidation';
import { useT } from '@/hooks/useT';

/**
 * من سجّل برقمه بلا بريد يضيفه اختيارياً لتصله الإشعارات — فقط متى فُعّل الدخول بالهاتف، ولا لحساب الأخ
 * (يصله بريد الأساسي). الباك يقبله مرة واحدة لحساب بلا بريد (UpdateStudentProfileRequest، UpdateTeacherProfileRequest).
 */
export function useOptionalEmail(email) {
  const { user } = useAuth();
  const loginOptions = useLoginOptions();
  const visible = loginOptions.data?.phone_login === true && !!user && !user.email && !user.is_sibling_account;
  const value = email.trim();
  const error = visible && value !== '' ? validateEmail(value) : null;

  return { visible, error, value: visible && value !== '' && !error ? value : null };
}

export function OptionalEmailField({ value, onChange, error, className = '' }) {
  const t = useT();

  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-semibold text-ink">
        {t('completeProfile.emailLabel')}
        <span className="text-ink-soft"> ({t('completeProfile.optional')})</span>
      </span>
      <input
        type="email"
        dir="ltr"
        autoComplete="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="name@example.com"
        aria-invalid={Boolean(error)}
        className={`w-full rounded-btn border bg-white p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
          error
            ? 'border-accent-pink focus:border-accent-pink focus:ring-accent-pink/20'
            : 'border-line focus:border-primary focus:ring-primary/20'
        }`}
      />
      {error ? (
        <span className="text-xs text-accent-pink">{t('completeProfile.emailInvalid')}</span>
      ) : (
        <span className="text-xs text-ink-soft">{t('completeProfile.emailHint')}</span>
      )}
    </label>
  );
}
