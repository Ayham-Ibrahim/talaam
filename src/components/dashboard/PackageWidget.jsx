import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Crown, Medal } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { useT } from '@/hooks/useT';

const NAV_BUTTON_CLASS =
  'flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors hover:border-primary hover:text-primary';

/** بطاقة "الباقات" — كل اشتراكات الطالب المدفوعة غير المكتملة، يتنقل بينها بالأسهم أو النقاط */
export function PackageWidget({ packages = [] }) {
  const t = useT();
  const [selected, setSelected] = useState(0);
  // القائمة قد تقصر بعد إعادة الجلب (اكتملت باقة) — لا نخرج عن حدودها
  const index = Math.min(selected, Math.max(packages.length - 1, 0));
  const pkg = packages[index];
  const percent = pkg?.usagePercent ?? 0;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  const hasMany = packages.length > 1;

  const go = (step) => setSelected((index + step + packages.length) % packages.length);

  return (
    <div className="flex h-full flex-col items-center rounded-2xl bg-white px-6 py-4 shadow-card">
      <h3 className="flex w-full items-center justify-end gap-2 border-b border-line pb-4 font-bold text-ink">
        {t('dashboard.packagesTitle')}
        <Crown size={20} className="text-primary" />
      </h3>

      {!pkg ? (
        <div className="flex flex-1 items-center justify-center py-10 text-sm text-ink-soft">
          {t('dashboard.noActivePackages')}
        </div>
      ) : (
        <>
          <div className="mt-4 flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-purple/10">
                <Medal size={20} className="text-accent-purple" />
              </div>
              <div className="text-right">
                <div className="font-bold text-ink">{pkg.packageTitle}</div>
                {pkg.durationMinutes != null && (
                  <div className="text-sm text-ink-soft">
                    {pkg.durationMinutes} {t('teacher.sessionMinutes')}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="font-bold text-ink">{pkg.teacherName}</div>
                <div className="text-sm text-ink-soft">{pkg.subject}</div>
              </div>
              <Avatar name={pkg.teacherName} src={pkg.teacherAvatar} size="sm" className="!h-[42px] !w-[42px]" />
            </div>
          </div>

          <div className="mt-6 flex flex-1 flex-col items-center justify-center gap-3">
            <div className="relative flex h-[181px] w-[181px] items-center justify-center">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <defs>
                  <linearGradient id="package-progress-gradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4B6898" />
                    <stop offset="100%" stopColor="#6BCEEE" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r={radius} fill="none" stroke="#F5F5F5" strokeWidth="10" />
                {/* key: تُعاد حركة الدائرة من الصفر عند الانتقال لباقة أخرى */}
                <motion.circle
                  key={pkg.id}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="url(#package-progress-gradient)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  whileInView={{ strokeDashoffset: offset }}
                  viewport={{ once: true, margin: '-10% 0px' }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                />
              </svg>
              <div className="absolute flex flex-col items-center gap-1">
                <span className="text-[32px] font-bold leading-tight text-[#0A0A0A]">{percent}%</span>
                <span className="text-sm font-medium text-[#737373]">
                  {t(pkg.isCourse ? 'dashboard.courseProgress' : 'dashboard.usageRate')}
                </span>
              </div>
            </div>

            {hasMany && (
              <div className="flex items-center gap-3">
                {/* الصفحة RTL: السابق على اليمين (سهم لليمين)، والتالي على اليسار */}
                <button type="button" onClick={() => go(-1)} aria-label={t('dashboard.previousPackage')} className={NAV_BUTTON_CLASS}>
                  <ChevronRight size={16} />
                </button>
                <div className="flex items-center gap-2.5">
                  {packages.map((p, i) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelected(i)}
                      aria-label={`${t('dashboard.goToPackage')} ${i + 1}`}
                      aria-current={i === index}
                      className={`rounded-full transition-all ${
                        i === index ? 'h-3.5 w-3.5 bg-primary' : 'h-2.5 w-2.5 bg-[#AEAEB2] hover:bg-primary/50'
                      }`}
                    />
                  ))}
                </div>
                <button type="button" onClick={() => go(1)} aria-label={t('dashboard.nextPackage')} className={NAV_BUTTON_CLASS}>
                  <ChevronLeft size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
