import { BookOpen, Clock, GraduationCap, Layers, Library, Tag } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { curriculumChips, gradesDisplay } from '@/components/teacher/PackagesSection';
import { useT } from '@/hooks/useT';
import { formatPrice } from '@/lib/currency';

/**
 * بطاقة عرض حملة عريضة لصفحة رابط الحملة (/campaign/:slug): المعلم | تفاصيل الباقة | السعر
 * والحجز في لوحة ملونة. على الجوال تتراص فوق بعض. pkg: mapStudentPackage + teacher.
 */
export function CampaignOfferRow({ pkg, currency, onBook, disabled = false }) {
  const t = useT();
  const curricula = curriculumChips(pkg, t('teacher.gradePrefix'));

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-line/60 transition-shadow duration-200 hover:shadow-lift md:flex-row">
      {/* عرض فقط بلا رابط لملف المعلم — زائر الإعلان يبقى في صفحة الحملة */}
      <div className="flex items-center gap-3 bg-amber-50 p-5 md:w-52 md:shrink-0 md:flex-col md:justify-center md:text-center">
        <Avatar src={pkg.teacher?.avatar_path} name={pkg.teacher?.name} size="lg" className="ring-4 ring-white" />
        <span className="font-bold text-ink">{pkg.teacher?.name}</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-3 p-5 text-start md:p-6">
        <div>
          <h3 className="text-lg font-bold leading-snug text-ink sm:text-xl">{pkg.title}</h3>
          {pkg.subject && <p className="mt-0.5 text-sm text-ink-soft">{pkg.subject}</p>}
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold text-amber-800 sm:text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1">
            <BookOpen size={14} />
            {t('teacher.packageBadge.individual')}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1">
            <Layers size={14} />
            {pkg.sessionsCount} {t('teacher.sessionsCountLabel')}
          </span>
          {/* سعر الباقة مقسوماً على جلساتها — للمقارنة فقط، الطالب يدفع سعر الباقة كاملاً */}
          {pkg.sessionsCount > 0 && pkg.price != null && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1">
              <Tag size={14} />
              <span dir="ltr">{formatPrice(pkg.price / pkg.sessionsCount, currency)}</span>
              {t('teacher.perSession')}
            </span>
          )}
          {pkg.durationPerSession != null && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1">
              <Clock size={14} />
              {pkg.durationPerSession} {t('teacher.sessionMinutes')}
            </span>
          )}
        </div>
        {/* سطر لكل منهج مع صفوفه بمصطلحه (Year للبريطاني...)، وبلا منهج: سطر الصفوف وحده */}
        {curricula.length > 0 ? (
          <ul className="flex flex-col gap-1.5 text-sm">
            {curricula.map(({ name, gradesText }) => (
              <li key={name} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <Library size={15} className="text-amber-700" />
                  {name}
                </span>
                {gradesText && (
                  <span className="inline-flex items-center gap-1.5 text-ink-soft">
                    <GraduationCap size={15} className="text-amber-700" />
                    {gradesText}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          pkg.grades?.length > 0 && (
            <p className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
              <GraduationCap size={15} className="text-amber-700" />
              {gradesDisplay(pkg, t('teacher.gradePrefix'))}
            </p>
          )
        )}
        {pkg.description && <p className="line-clamp-2 text-sm leading-relaxed text-ink-soft">{pkg.description}</p>}
      </div>

      <div
        className="flex items-center justify-between gap-4 p-5 text-white md:w-56 md:shrink-0 md:flex-col md:justify-center md:text-center"
        style={{ background: 'linear-gradient(160deg, #F59E0B 0%, #B45309 100%)' }}
      >
        <div>
          <p className="text-xs text-white/80">{t('campaign.packagePrice')}</p>
          {pkg.originalPrice > pkg.price && (
            <p dir="ltr" className="mt-1 text-sm font-semibold text-white/70 line-through decoration-2">
              {formatPrice(pkg.originalPrice, currency)}
            </p>
          )}
          <p dir="ltr" className="text-2xl font-extrabold sm:text-3xl">
            {formatPrice(pkg.price, currency)}
          </p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(pkg)}
          className="rounded-2xl bg-white px-6 py-3 text-sm font-bold text-amber-800 shadow-sm transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50 md:w-full"
        >
          {t('campaign.bookOffer')}
        </button>
      </div>
    </article>
  );
}
