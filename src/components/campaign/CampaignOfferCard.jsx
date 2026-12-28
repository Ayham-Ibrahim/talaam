import { Link } from 'react-router-dom';
import { BookOpen, Clock, Layers } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { useT } from '@/hooks/useT';
import { formatPrice } from '@/lib/currency';
import { teacherProfilePath } from '@/lib/teacherPath';

/**
 * بطاقة عرض حملة (باقة مخفضة لمعلم) — صفحة رابط الحملة (/campaign/:slug) وعروض اللوحة
 * (/campaign-offers). pkg: mapStudentPackage + teacher.
 */
export function CampaignOfferCard({ pkg, currency, onBook, disabled = false, buttonLabel }) {
  const t = useT();

  return (
    <div
      className="flex w-full flex-col gap-4 rounded-2xl p-5 text-start text-white shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition-transform duration-200 hover:-translate-y-1"
      style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)' }}
    >
      <Link to={teacherProfilePath(pkg.teacher)} className="flex items-center gap-3 hover:opacity-90">
        <Avatar src={pkg.teacher?.avatar_path} name={pkg.teacher?.name} size="md" />
        <span className="font-bold">{pkg.teacher?.name}</span>
      </Link>
      <div>
        <h3 className="text-lg font-bold leading-snug">{pkg.title}</h3>
        {pkg.subject && <p className="text-sm text-white/80">{pkg.subject}</p>}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-white/90">
        <span className="inline-flex items-center gap-1.5">
          <BookOpen size={15} />
          {t('teacher.packageBadge.individual')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Layers size={15} />
          {pkg.sessionsCount} {t('teacher.sessionsCountLabel')}
        </span>
        {pkg.durationPerSession != null && (
          <span className="inline-flex items-center gap-1.5">
            <Clock size={15} />
            {pkg.durationPerSession} {t('teacher.sessionMinutes')}
          </span>
        )}
      </div>
      {pkg.description && <p className="line-clamp-3 text-sm text-white/85">{pkg.description}</p>}
      <div className="mt-auto flex items-center justify-between gap-3 pt-2">
        <span dir="ltr" className="text-2xl font-bold">
          {formatPrice(pkg.price, currency)}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(pkg)}
          className="rounded-2xl bg-white px-5 py-2.5 text-sm font-semibold text-[#1E1E1E] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {buttonLabel ?? t('campaign.bookOffer')}
        </button>
      </div>
    </div>
  );
}
