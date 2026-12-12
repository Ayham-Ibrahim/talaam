import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { ApiErrorList, Button } from '@/components/ui';
import { useLogin } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';

const LOGIN_FIELD_LABELS = { email: 'البريد الإلكتروني', password: 'كلمة المرور' };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * الدخول بالبريد وكلمة المرور — صفحة دخول الإدارة (AdminLoginPage)، وصفحة /login فقط حين يكون
 * الدخول بالهاتف معطّلاً من السيرفر. الطالب والمعلم يدخلان برقمهما (PhoneLoginForm).
 */
export function EmailLoginForm({ onSuccess }) {
  const t = useT();
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', password: '', rememberMe: true } });

  const onSubmit = (values) => {
    login.mutate(
      { email: values.email, password: values.password, rememberMe: values.rememberMe },
      { onSuccess }
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Email */}
      <label className="flex flex-col gap-1.5 text-start">
        <span className="text-sm font-semibold text-ink">{t('auth.emailLabel')}</span>
        <div className="relative">
          <Mail size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input
            type="email"
            dir="ltr"
            maxLength={255}
            placeholder={t('auth.emailPlaceholder')}
            className={`w-full rounded-btn border bg-surface py-3 pl-3.5 pr-10 text-left text-sm text-ink placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 ${
              errors.email ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
            }`}
            {...register('email', {
              required: t('auth.emailRequired'),
              pattern: { value: EMAIL_PATTERN, message: t('auth.emailInvalid') },
              maxLength: { value: 255, message: t('auth.emailTooLong') },
            })}
          />
        </div>
        {errors.email && <span className="text-xs text-accent-pink">{errors.email.message}</span>}
      </label>

      {/* Password */}
      <label className="flex flex-col gap-1.5 text-start">
        <span className="text-sm font-semibold text-ink">{t('auth.passwordLabel')}</span>
        <div className="relative">
          <Lock size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
          <input
            type={showPassword ? 'text' : 'password'}
            dir="ltr"
            maxLength={255}
            placeholder={t('auth.passwordPlaceholder')}
            className={`w-full rounded-btn border bg-surface py-3 pl-10 pr-10 text-left text-sm text-ink placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 ${
              errors.password ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
            }`}
            {...register('password', {
              required: t('auth.passwordRequired'),
              minLength: { value: 6, message: t('auth.passwordMin') },
              maxLength: { value: 255, message: t('auth.passwordTooLong') },
            })}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft transition-colors hover:text-ink"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {errors.password && <span className="text-xs text-accent-pink">{errors.password.message}</span>}
      </label>

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input
            type="checkbox"
            defaultChecked
            {...register('rememberMe')}
            className="h-4 w-4 rounded border-line text-primary focus:ring-primary/30"
          />
          {t('auth.rememberMe')}
        </label>
        <Link to="/forgot-password" className="text-sm font-medium text-primary hover:opacity-70">
          {t('auth.forgotPassword')}
        </Link>
      </div>

      {login.isError && (
        <ApiErrorList
          error={{ ...login.error, message: login.error?.message || t('auth.invalidCredentials') }}
          labelFor={(path) => LOGIN_FIELD_LABELS[path] ?? path}
        />
      )}

      <Button type="submit" disabled={login.isPending} className="w-full justify-center py-3">
        {login.isPending ? t('auth.submitting') : t('auth.submit')}
      </Button>
    </form>
  );
}
