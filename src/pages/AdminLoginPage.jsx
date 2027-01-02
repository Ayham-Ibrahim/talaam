import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Seo } from '@/components/seo/Seo';
import { EmailLoginForm } from '@/components/auth/EmailLoginForm';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';
import { roleHome } from '@/pages/LoginPage';

/**
 * دخول الإدارة بالبريد وكلمة المرور — رابط مستقل لا يظهر في واجهة الموقع، فصفحة /login للطالب
 * والمعلم برقم الهاتف فقط. السيرفر نفسه يرفض هنا من يدخل برقمه (PhoneOtpService::requiresPhoneLogin).
 */
export function AdminLoginPage() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname || roleHome(user.role)} replace />;
  }

  const redirectAfterLogin = (data) => {
    navigate(location.state?.from?.pathname || roleHome(data.user.role), { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6 py-12">
      <Seo title="دخول الإدارة | TAALAM" path="/admin/login" noindex />
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-card">
        <Link to="/" className="inline-block">
          <Logo />
        </Link>

        <h1 className="mt-8 flex items-center gap-2 text-2xl font-bold text-ink">
          <ShieldCheck size={24} className="text-primary" />
          {t('auth.adminLogin.title')}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">{t('auth.adminLogin.subtitle')}</p>

        <EmailLoginForm onSuccess={redirectAfterLogin} />
      </div>
    </div>
  );
}
