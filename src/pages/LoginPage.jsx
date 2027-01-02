import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '@/components/layout/Logo';
import { Seo } from '@/components/seo/Seo';
import { EmailLoginForm } from '@/components/auth/EmailLoginForm';
import { PhoneLoginForm } from '@/components/auth/PhoneLoginForm';
import { useAuth, useLoginOptions } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';

export function roleHome(role) {
  if (role === 'teacher') return '/dashboard/teacher';
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'accountant') return '/dashboard/accountant/payouts';
  if (role === 'academic_support') return '/dashboard/supporter';
  return '/dashboard/student';
}

export function LoginPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  // الطالب والمعلم يدخلان برقمهما ورمز واتساب متى فعّله السيرفر — لا خيار بريد هنا؛ الإدارة تدخل
  // من صفحتها (/admin/login). البريد يظهر هنا فقط إن كان الدخول بالهاتف معطّلاً، وإلا لا دخول لأحد
  const loginOptions = useLoginOptions();
  const phoneLoginEnabled = loginOptions.data?.phone_login === true;
  // أثناء جلب الخيارات لا نعرض أي نموذج — وإلا ظهر نموذج البريد ثم انقلب للهاتف تحت يد من بدأ الكتابة
  const activeMethod = loginOptions.isLoading ? null : phoneLoginEnabled ? 'phone' : 'email';

  if (isAuthenticated) {
    const redirectTo = location.state?.from?.pathname || roleHome(user.role);
    return <Navigate to={redirectTo} replace />;
  }

  const redirectAfterLogin = (data) => {
    const redirectTo = location.state?.from?.pathname || roleHome(data.user.role);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-canvas">
      <Seo
        title="تسجيل الدخول | TAALAM"
        description="سجّل دخولك إلى منصة TAALAM لمتابعة حجوزاتك وجلساتك وتقاريرك الدراسية."
        path="/login"
        noindex
      />
      {/* Brand panel — right side in RTL */}
      <div className="relative hidden w-1/2 items-center justify-center overflow-hidden bg-hero-gradient p-12 lg:flex">
        <div className="pointer-events-none absolute -top-10 right-1/4 h-72 w-3/5 rounded-full bg-white/20 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-black/10 blur-[100px]" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-md text-center text-white"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
            <GraduationCap size={40} />
          </div>
          <h1 className="mt-8 text-3xl font-bold">{t('auth.heroTitle')}</h1>
          <p className="mt-4 text-base leading-relaxed text-white/90">{t('auth.heroSubtitle')}</p>
        </motion.div>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-1 flex-col justify-center px-6 py-12 sm:px-10 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <Link to="/">
              <Logo />
            </Link>
            <Link
              to="/"
              className="flex items-center gap-1.5 text-sm font-medium text-ink-soft transition-colors hover:text-primary"
            >
              {t('auth.backHome')}
              <ArrowRight size={15} />
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-2xl font-bold text-ink">{t('auth.title')}</h2>
            <p className="mt-2 text-sm text-ink-soft">{t('auth.subtitle')}</p>

            {activeMethod === null && <div className="mt-6 h-48 animate-pulse rounded-btn bg-line/40" aria-hidden />}

            {activeMethod === 'phone' && (
              <>
                <PhoneLoginForm onSuccess={redirectAfterLogin} initialPhone={location.state?.phone} />
                {/* من سجّل قديماً بالبريد بلا رقم — يربط رقمه بحسابه بدل إنشاء حساب مكرر فارغ */}
                <p className="mt-4 text-center text-sm text-ink-soft">
                  {t('auth.phoneLogin.legacyPrompt')}{' '}
                  <Link to="/login/link-phone" className="font-medium text-primary hover:opacity-70">
                    {t('auth.phoneLogin.actionLink')}
                  </Link>
                </p>
              </>
            )}

            {activeMethod === 'email' && <EmailLoginForm onSuccess={redirectAfterLogin} />}

            <div className="mt-5 flex flex-col gap-5">
              <p className="text-center text-sm text-ink-soft">
                {t('auth.dontHaveAccount')}{' '}
                <Link to="/register" state={{ from: location.state?.from }} className="font-medium text-primary hover:opacity-70">
                  {t('auth.registerNow')}
                </Link>
              </p>
              <p className="text-center text-sm text-ink-soft">
                {t('auth.areYouATeacher')}{' '}
                <Link to="/register/teacher" className="font-medium text-primary hover:opacity-70">
                  {t('auth.registerAsTeacher')}
                </Link>
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
