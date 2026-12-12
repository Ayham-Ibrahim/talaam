import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, X, LogOut, LayoutDashboard, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Logo } from './Logo';
import { LanguageSwitcher } from './LanguageSwitcher';
import { CurrencySwitcher } from './CurrencySwitcher';
import { Button, Avatar } from '@/components/ui';
import { NotificationsBell } from '@/components/notifications/NotificationsBell';
import { useFavorites } from '@/hooks/useFavorites';
import { useAuth, useLogout } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';

/**
 * كانت صورة البروفايل تنقل مباشرة للوحة التحكم بلا أي خيار آخر — تسجيل
 * الخروج كان زر أيقونة منفصلاً بجانبها، مما جعل نية الضغط على الصورة نفسها
 * غامضة (تنقّل فوري بلا تأكيد ولا خيارات). الآن الضغط عليها يفتح قائمة صغيرة
 * فيها الخياران معاً — نفس نمط NotificationsBell (زر تبديل + طبقة شفافة
 * لإغلاقها بالضغط خارجها).
 */
function AccountMenu({ user, dashboardPath, dashboardTitle, onLogout }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={dashboardTitle}
        className="flex items-center gap-2 rounded-pill py-1 pl-3 pr-1 hover:bg-line/50 transition-colors mr-2"
      >
        <Avatar name={user.name} size="sm" className="!w-8 !h-8 text-xs" />
        <span className="text-sm font-medium text-ink max-w-[110px] truncate">{user.name}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            dir="rtl"
            className="absolute left-0 top-full z-20 mt-2 w-48 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-lift"
          >
            <NavLink
              to={dashboardPath}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30"
            >
              <LayoutDashboard size={16} className="text-ink-soft" />
              {t('nav.dashboard')}
            </NavLink>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-accent-pink hover:bg-line/30"
            >
              <LogOut size={16} />
              {t('dashboard.logout')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function Navbar() {
  const t = useT();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menuAnimationComplete, setMenuAnimationComplete] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { data: favorites } = useFavorites();
  const favoritesCount = favorites?.length ?? 0;
  const { user, isAuthenticated } = useAuth();
  const logout = useLogout();

  const dashboardPath =
    user?.role === 'teacher'
      ? '/dashboard/teacher'
      : user?.role === 'admin'
        ? '/dashboard/admin'
        : user?.role === 'accountant'
          ? '/dashboard/accountant/payouts'
          : user?.role === 'academic_support'
            ? '/dashboard/supporter'
            : '/dashboard/student';

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/search', label: t('nav.search') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/about', label: t('nav.about') },
    { to: '/contact', label: t('nav.contact') },
  ];

  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-surface/80 backdrop-blur-md shadow-sm border-b border-line/50 py-0' : 'bg-transparent py-2 border-transparent'
      }`}
    >
      <div className="container-app flex items-center justify-between h-16">
        {/* Right (RTL start): mobile toggle (outermost) + logo.
            The burger must sit on the OUTER edge (first in DOM → renders
            furthest right in RTL flex), with the logo inside it — not the
            other way around. */}
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            className="lg:hidden w-11 h-11 flex items-center justify-center shrink-0 disabled:opacity-50"
            onClick={() => {
              if (open) setMenuAnimationComplete(false);
              setOpen((v) => !v);
            }}
            aria-label={t('nav.menu')}
          >
            <motion.div initial={false} animate={{ rotate: open ? 90 : 0 }}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </motion.div>
          </button>
          <NavLink to="/" aria-label={t('nav.home')}>
            <Logo />
          </NavLink>
        </div>

        {/* Center: nav links */}
        <nav className="hidden lg:flex items-center gap-8">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `text-sm font-medium transition-all ${
                  isActive ? 'text-primary' : 'text-ink-soft hover:text-ink hover:scale-105 inline-block'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Left (RTL end): login + icons */}
        <div className="flex items-center gap-1 sm:gap-2 text-ink-soft">
          <LanguageSwitcher className="flex w-10 h-10 rounded-full hover:bg-line/50 transition-colors items-center justify-center shrink-0" />
          <CurrencySwitcher className="flex items-center gap-1 h-10 px-1 sm:px-2.5 rounded-full hover:bg-line/50 transition-colors shrink-0" />
          
          <NotificationsBell buttonClassName="relative flex w-10 h-10 rounded-full hover:bg-line/50 items-center justify-center shrink-0" />
          
          <NavLink
            to="/favorites"
            className={({ isActive }) =>
              `hidden sm:flex relative w-10 h-10 rounded-full hover:bg-line/50 transition-colors items-center justify-center shrink-0 ${
                isActive ? 'bg-line/50' : ''
              }`
            }
            aria-label={t('favorites.title')}
          >
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Heart size={18} className="text-ink-soft" />
            </motion.div>
            {favoritesCount > 0 && (
              <motion.span 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent-pink" 
              />
            )}
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink
                to={dashboardPath}
                className="sm:hidden w-10 h-10 text-ink-soft rounded-full hover:bg-line/50 flex items-center justify-center shrink-0"
                aria-label={t(
                  user?.role === 'teacher'
                    ? 'dashboard.teacherTitle'
                    : user?.role === 'admin'
                      ? 'dashboard.adminTitle'
                      : 'dashboard.studentTitle'
                )}
              >
                <LayoutDashboard size={18} />
              </NavLink>
              <AccountMenu
                user={user}
                dashboardPath={dashboardPath}
                dashboardTitle={t(
                  user?.role === 'teacher'
                    ? 'dashboard.teacherTitle'
                    : user?.role === 'admin'
                      ? 'dashboard.adminTitle'
                      : 'dashboard.studentTitle'
                )}
                onLogout={() => logout.mutate()}
              />
            </>
          ) : (
            <>
              {/* Desktop Register + Login Buttons — صفحة التسجيل فيها رابط تسجيل المعلم */}
              <Button variant="outline" size="sm" className="hidden sm:flex !px-5 mr-2" onClick={() => navigate('/register')}>
                {t('nav.register')}
              </Button>
              <Button size="sm" className="hidden sm:flex !px-5 mr-2" onClick={() => navigate('/login')}>
                {t('nav.login')}
              </Button>
              {/* Mobile Login Icon */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => navigate('/login')}
                className="sm:hidden text-ink-soft w-10 h-10 rounded-full hover:bg-line/50 flex items-center justify-center shrink-0"
                aria-label={t('nav.login')}
              >
                <User size={18} />
              </motion.button>
            </>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.nav 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onAnimationComplete={() => setMenuAnimationComplete(true)}
            className="lg:hidden border-t border-line/50 bg-surface/95 backdrop-blur px-6 py-4 flex flex-col gap-3"
            style={{ overflow: menuAnimationComplete ? "visible" : "hidden" }}
          >
            {links.map((l, i) => (
              <motion.div
                key={l.to}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                <NavLink
                  to={l.to}
                  end={l.end}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `block text-sm font-medium py-1 w-full ${isActive ? 'text-primary' : 'text-ink-soft'}`
                  }
                >
                  {l.label}
                </NavLink>
              </motion.div>
            ))}
            
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: links.length * 0.05 }}
              className="pt-2 mt-2 border-t border-line/50"
            >
              <NavLink
                to="/favorites"
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 block text-sm font-medium py-1 w-full ${isActive ? 'text-primary' : 'text-ink-soft'}`
                }
              >
                <Heart size={16} />
                <span>{t('favorites.title')}</span>
                {favoritesCount > 0 && (
                  <span className="bg-accent-pink text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-4 text-center">
                    {favoritesCount}
                  </span>
                )}
              </NavLink>
            </motion.div>

            {/* على الجوال تُخفى أزرار الشريط — إنشاء الحساب والدخول هنا */}
            {!isAuthenticated && (
              <motion.div
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: (links.length + 1) * 0.05 }}
                className="grid grid-cols-2 gap-2 pt-2"
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setOpen(false);
                    navigate('/register');
                  }}
                >
                  {t('nav.register')}
                </Button>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setOpen(false);
                    navigate('/login');
                  }}
                >
                  {t('nav.login')}
                </Button>
              </motion.div>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
