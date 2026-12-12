import { Link } from 'react-router-dom';
import { ApiErrorList } from '@/components/ui';
import { useT } from '@/hooks/useT';

const FIELD_LABELS = { phone: 'رقم الهاتف', code: 'رمز التحقق', email: 'البريد الإلكتروني', password: 'كلمة المرور' };
const errorLabel = (path) => FIELD_LABELS[path] ?? path;

/**
 * خطأ رمز الهاتف مع الخطوة التالية حسب سببه (reason من الباك) بدل رسالة يقف عندها المستخدم:
 * رقم غير مسجل ← إنشاء حساب أو ربط الرقم بحساب قديم؛ رقم مسجل ← الدخول به. phone يُمرَّر للصفحة
 * التالية ({ country, number }) كي لا يكتبه مرة أخرى.
 */
export function PhoneReasonNotice({ error, phone, className = '' }) {
  const t = useT();
  if (!error) return null;

  const linkState = phone ? { phone } : undefined;
  const actions = {
    phone_not_registered: [
      { to: '/register', label: t('auth.phoneLogin.actionRegister') },
      { to: '/login/link-phone', label: t('auth.phoneLogin.actionLink') },
    ],
    phone_registered: [{ to: '/login', label: t('auth.phoneLogin.actionLogin') }],
    uses_phone_login: [{ to: '/login', label: t('auth.phoneLogin.actionLogin') }],
  }[error.reason];

  return (
    <div className={className}>
      <ApiErrorList error={error} labelFor={errorLabel} />
      {actions && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {actions.map(({ to, label }) => (
            <Link key={to} to={to} state={linkState} className="font-semibold text-primary hover:opacity-70">
              {label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
