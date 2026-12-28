import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BadgePercent, CheckCircle2, Lock, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { Drawer } from '@/components/ui/Drawer';
import { BookingWidget } from '@/components/teacher/BookingWidget';
import { CampaignOfferRow } from '@/components/campaign/CampaignOfferRow';
import { useCampaignOffers } from '@/hooks/useCampaign';
import { useT } from '@/hooks/useT';
import { useCurrencyStore } from '@/store';
import { mapStudentPackage } from '@/services';

const FEATURES = [
  { key: 'discount', icon: BadgePercent },
  { key: 'verified', icon: ShieldCheck },
  { key: 'instant', icon: Zap },
];

/** حالات المشاهد التي ليست الحملة موجهة لها — رسالة "غير متاح لحسابك" بدل الصفحة */
const NOT_FOR_VIEWER = ['not_eligible', 'not_student'];

/**
 * رابط الحملة (/campaign/:slug): باقاتها المخفضة مباشرة للجميع. الزائر يسجّل كحساب حملة
 * (/campaign/:slug/register — فيها رابط الدخول لمن له حساب) ويرجع هنا فتُفتح الباقة التي
 * اختارها (state.openPackageId). المسجّل يحجز حسب وضعه (viewer.state من الباك): الحملة العامة لأي
 * طالب، والخاصة لمن سجّل من رابطها فقط، وضمن حد الحملة (uses_left).
 */
export function CampaignLandingPage() {
  const t = useT();
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const currency = useCurrencyStore((s) => s.currency);
  const { data, isLoading, isError, refetch } = useCampaignOffers(slug);
  const [selected, setSelected] = useState(null);

  const campaign = data?.campaign;
  const viewer = data?.viewer ?? { state: 'guest', uses_left: null };
  const packages = (data?.packages ?? []).map((raw) => ({ ...mapStudentPackage(raw), teacher: raw.teacher }));
  const canBook = viewer.state === 'eligible' || viewer.state === 'guest';
  const openPackageId = location.state?.openPackageId;

  // بعد التسجيل من هذا الرابط: فتح الباقة التي اختارها الزائر قبل التسجيل — مرة واحدة
  useEffect(() => {
    if (!openPackageId || viewer.state !== 'eligible') return;
    const pkg = packages.find((p) => p.id === openPackageId);
    if (pkg) setSelected(pkg);
    navigate(location.pathname, { replace: true, state: null });
    // packages تُشتق من data في كل render — data هو المرجع الثابت
  }, [openPackageId, viewer.state, data]);

  const book = (pkg) => {
    if (viewer.state === 'guest') {
      navigate(`/campaign/${slug}/register`, { state: { packageId: pkg.id } });
      return;
    }
    setSelected(pkg);
  };

  return (
    // صفحة هبوط مستقلة: شريط أبيض (الشعار بألوانه واسم الحملة) وخط برتقالي تحته، بلا شريط الموقع كي لا يتشتت زائر الإعلان
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
          {/* [&_img] يضبط صورة Logo (h-9 lg:h-14) على ارتفاع الشريط */}
          <div className="[&_img]:h-10 lg:[&_img]:h-11">
            <Logo />
          </div>
          <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold text-ink sm:text-2xl">
            {campaign?.name ?? t('campaign.heroTitle')}
          </h1>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200 sm:text-sm">
            <Sparkles size={15} />
            {t('campaign.limitedOffer')}
          </span>
        </div>
        <div className="h-1.5" style={{ background: 'linear-gradient(90deg, #F59E0B 0%, #D97706 50%, #B45309 100%)' }} />
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-3xl" />)
        ) : isError || !campaign ? (
          <ErrorState message={t('campaign.notFound')} onRetry={refetch} />
        ) : !campaign.is_open ? (
          <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-card">
            <h2 className="text-lg font-bold text-ink">{t('campaign.closedTitle')}</h2>
            <p className="mt-2 text-sm text-ink-soft">{t('campaign.offerClosedSubtitle')}</p>
            <Link to="/" className="mt-4 inline-block text-sm font-medium text-primary hover:opacity-70">
              {t('auth.backHome')}
            </Link>
          </div>
        ) : NOT_FOR_VIEWER.includes(viewer.state) ? (
          // الحملة ليست موجهة لهذا الحساب: لا باقات (الباك لا يرسلها أصلاً) — رسالة فقط
          <div className="mx-auto mt-6 flex w-full max-w-md flex-col items-center rounded-3xl bg-white p-8 text-center shadow-card">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <Lock size={26} />
            </div>
            <h2 className="mt-4 text-lg font-bold text-ink">{t('campaign.notForYouTitle')}</h2>
            <Link
              to="/"
              className="mt-6 rounded-2xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              {t('auth.backHome')}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="text-start">
                <h2 className="text-xl font-bold text-ink sm:text-2xl">{t('campaign.chooseYourPackage')}</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {viewer.state === 'eligible' && viewer.uses_left != null
                    ? t('campaign.usesLeft').replace('{count}', viewer.uses_left)
                    : t('campaign.landingSubtitle')}
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {FEATURES.map(({ key, icon: Icon }) => (
                  <li
                    key={key}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-sm ring-1 ring-amber-100"
                  >
                    <Icon size={14} />
                    {t(`campaign.features.${key}`)}
                  </li>
                ))}
              </ul>
            </div>

            {viewer.state === 'used' && (
              <div className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success-light px-4 py-3 text-sm font-semibold text-success">
                <CheckCircle2 size={16} className="shrink-0" />
                <span>
                  {t('campaign.rightUsed')}{' '}
                  <Link to="/dashboard/student/packages" className="underline">
                    {t('campaign.myBookings')}
                  </Link>
                </span>
              </div>
            )}

            {packages.length === 0 ? (
              <EmptyState title={t('campaign.noOffers')} />
            ) : (
              <div className="flex flex-col gap-4">
                {packages.map((pkg) => (
                  <CampaignOfferRow key={pkg.id} pkg={pkg} currency={currency} disabled={!canBook} onBook={book} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="py-6 text-center text-xs text-ink-soft">© {new Date().getFullYear()} TAALAM</footer>

      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={t('booking.title')} size="lg">
        <BookingWidget selectedPackage={selected} bare />
      </Drawer>
    </div>
  );
}
