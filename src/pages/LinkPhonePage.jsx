import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Link2, Lock, Mail } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui';
import { PhoneCodeStepFields, usePhoneCodeStep } from '@/components/auth/PhoneCodeStep';
import { PhoneReasonNotice } from '@/components/auth/PhoneReasonNotice';
import { useAuth, useLinkPhone, useSendLinkPhoneCode } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';
import { roleHome } from '@/pages/LoginPage';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * ربط رقم بحساب قديم سُجّل بالبريد بلا رقم — صار الدخول برقم الهاتف فقط، فبدل أن ينشئ صاحبه
 * حساباً جديداً فارغاً (بلا حجوزاته وباقاته) يثبت بريده وكلمة مروره ثم رقمه برمز واتساب، فيُربط
 * الرقم ويدخل. الباك يفحص كلمة المرور قبل إرسال أي رمز (PhoneOtpService::sendLinkCode).
 */
export function LinkPhonePage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const sendCode = useSendLinkPhoneCode();
  const linkPhone = useLinkPhone();
  const phoneStep = usePhoneCodeStep(location.state?.phone);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', password: '' } });

  if (isAuthenticated && !linkPhone.isSuccess) return <Navigate to={roleHome(user.role)} replace />;

  const credentials = () => ({ email: getValues('email').trim(), password: getValues('password') });

  const requestCode = () => {
    linkPhone.reset();
    phoneStep.request((phone, options) => sendCode.mutate({ ...credentials(), phone }, options));
  };

  const submitCode = (code = phoneStep.code) => {
    if (code.length !== 6 || linkPhone.isPending) return;
    linkPhone.mutate(
      { ...credentials(), phone: phoneStep.internationalPhone, code },
      { onSuccess: (data) => navigate(roleHome(data.user.role), { replace: true }) },
    );
  };

  const onSubmit = () => (phoneStep.step === 'phone' ? requestCode() : submitCode());
  const inCodeStep = phoneStep.step === 'code';

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-card">
        <div className="flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>
          <Link to="/login" className="flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-primary">
            {t('auth.linkPhone.backToLogin')}
            <ArrowRight size={15} />
          </Link>
        </div>

        <h1 className="mt-8 flex items-center gap-2 text-2xl font-bold text-ink">
          <Link2 size={24} className="text-primary" />
          {t('auth.linkPhone.title')}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">{t('auth.linkPhone.subtitle')}</p>

        <form className="mt-6 flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1.5 text-start">
            <span className="text-sm font-semibold text-ink">{t('auth.emailLabel')}</span>
            <div className="relative">
              <Mail size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                type="email"
                dir="ltr"
                maxLength={255}
                readOnly={inCodeStep}
                placeholder={t('auth.emailPlaceholder')}
                className={`w-full rounded-btn border bg-surface py-3 pl-3.5 pr-10 text-left text-sm text-ink placeholder:text-ink-soft/60 read-only:opacity-70 focus:outline-none focus:ring-2 ${
                  errors.email ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
                {...register('email', {
                  required: t('auth.emailRequired'),
                  pattern: { value: EMAIL_PATTERN, message: t('auth.emailInvalid') },
                })}
              />
            </div>
            {errors.email && <span className="text-xs text-accent-pink">{errors.email.message}</span>}
          </label>

          <label className="flex flex-col gap-1.5 text-start">
            <span className="text-sm font-semibold text-ink">{t('auth.passwordLabel')}</span>
            <div className="relative">
              <Lock size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                maxLength={255}
                readOnly={inCodeStep}
                placeholder={t('auth.passwordPlaceholder')}
                className={`w-full rounded-btn border bg-surface py-3 pl-10 pr-10 text-left text-sm text-ink placeholder:text-ink-soft/60 read-only:opacity-70 focus:outline-none focus:ring-2 ${
                  errors.password ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
                {...register('password', { required: t('auth.passwordRequired') })}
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
            <Link to="/forgot-password" className="self-start text-xs font-medium text-primary hover:opacity-70">
              {t('auth.forgotPassword')}
            </Link>
          </label>

          <PhoneCodeStepFields
            state={phoneStep}
            label={t('auth.linkPhone.phoneLabel')}
            hint={t('auth.linkPhone.phoneHint')}
            onResend={requestCode}
            resendPending={sendCode.isPending}
            onComplete={submitCode}
          />

          {sendCode.isError && <PhoneReasonNotice error={sendCode.error} phone={phoneStep.phone} />}
          {linkPhone.isError && <PhoneReasonNotice error={linkPhone.error} phone={phoneStep.phone} />}

          <Button
            type="submit"
            disabled={sendCode.isPending || linkPhone.isPending || (inCodeStep && !phoneStep.codeComplete)}
            className="w-full justify-center py-3"
          >
            {inCodeStep
              ? linkPhone.isPending
                ? t('auth.submitting')
                : t('auth.linkPhone.submit')
              : sendCode.isPending
                ? t('auth.phoneLogin.sending')
                : t('auth.phoneLogin.sendCode')}
          </Button>
        </form>
      </div>
    </div>
  );
}
