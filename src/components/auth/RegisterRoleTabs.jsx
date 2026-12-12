import { NavLink } from 'react-router-dom';
import { BookOpen, Presentation } from 'lucide-react';
import { useT } from '@/hooks/useT';

/** التبديل بين تسجيل الطالب والمعلم — صفحتان منفصلتان (/register و/register/teacher)، فالتبويب رابط */
export function RegisterRoleTabs() {
  const t = useT();
  const tabs = [
    { to: '/register', icon: BookOpen, label: t('auth.registerRole.student') },
    { to: '/register/teacher', icon: Presentation, label: t('auth.registerRole.teacher') },
  ];

  return (
    <nav aria-label={t('auth.registerRole.label')} className="mt-6 grid grid-cols-2 gap-1 rounded-btn border border-line bg-surface p-1">
      {tabs.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          replace
          className={({ isActive }) =>
            `flex items-center justify-center gap-2 rounded-btn py-2.5 text-sm font-semibold transition-colors ${
              isActive ? 'bg-primary text-white shadow-sm' : 'text-ink-soft hover:text-ink'
            }`
          }
        >
          <Icon size={16} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
