import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Crown, GraduationCap } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { SupportPackageDetailsDrawer } from '@/components/academicSupporter/SupportPackageDetailsDrawer';
import { GuestSupportPackageCheckoutDrawer } from '@/components/academicSupporter/GuestSupportPackageCheckoutDrawer';
import { ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { usePublicSupportPackage } from '@/hooks/useAcademicSupporterBrowse';
import { useT } from '@/hooks/useT';
import { useCurrencyStore } from '@/store';
import { convertPrice } from '@/lib/currency';

const CURRENCY_SYMBOL = { USD: '$', EUR: '€', GBP: '£', AED: 'د.إ' };

function priceLabel(amount, code) {
  const value = convertPrice(amount ?? 0, code).toLocaleString('en-US');
  return `${value} ${CURRENCY_SYMBOL[code] ?? code}`;
}

/**
 * رابط مشاركة مباشر لباقة دعم واحدة — بديل آمن لمشاركة صفحة الداعم من الداشبورد
 * (تلك محمية بتسجيل الدخول ولن تُفتح لزائر أبداً). هذه الصفحة لا تعرض شيئاً عن
 * الداعم نفسه ولا باقاته الأخرى (قرار عمل سابق: لا تصفّح عام للداعمين) — فقط
 * الباقة المحدَّدة بمعرّفها بالرابط. منطق الشراء نفسه بالضبط متل
 * TeacherProfilePage.jsx (handleBuySupportPackage): زائر → درّج دفع الضيف،
 * مسجّل غير جامعي → رسالة توضيحية، طالب جامعي مسجّل → درّج الدفع العادي.
 */
export function SupportPackagePublicPage() {
  const { id } = useParams();
  const t = useT();
  const { isAuthenticated, user } = useAuth();
  const currency = useCurrencyStore((s) => s.currency);
  const { data: pkg, isLoading, isError, refetch } = usePublicSupportPackage(id);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [guestPackage, setGuestPackage] = useState(null);

  const handleBuy = () => {
    if (!pkg) return;
    if (!isAuthenticated) {
      setGuestPackage(pkg);
      return;
    }
    if (user?.student?.education_type !== 'university') {
      window.alert(t('teacher.supportPackages.universityOnly'));
      return;
    }
    setSelectedPackage(pkg);
  };

  return (
    <PageContainer>
      <div className="container-app max-w-xl py-10">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        ) : isError || !pkg ? (
          <ErrorState message={t('academicSupporter.supportPackages.publicLink.notFound')} onRetry={refetch} />
        ) : (
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
              {pkg.tier === 'premium' ? <Crown size={13} className="text-amber-500" /> : <GraduationCap size={13} />}
              {t(`academicSupporter.supportPackages.tier${pkg.tier === 'premium' ? 'Premium' : 'Basic'}`)}
            </span>

            <h1 className="mt-4 text-xl font-bold text-ink">{pkg.title}</h1>

            {pkg.subjects?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {pkg.subjects.map((s) => (
                  <span key={s.id} className="flex items-center gap-1 rounded-pill bg-line/40 px-3 py-1 text-xs font-medium text-ink-soft">
                    <GraduationCap size={13} />
                    {s.name}
                  </span>
                ))}
              </div>
            )}

            {pkg.description && <p className="mt-4 text-sm leading-relaxed text-ink-soft">{pkg.description}</p>}

            <div className="mt-5 rounded-2xl bg-primary-light p-4">
              <div className="flex items-center justify-between">
                <span dir="ltr" className="text-2xl font-bold text-primary">
                  {priceLabel(pkg.price, currency)}
                </span>
                <span className="text-sm text-ink-soft">{t('academicSupporter.supportPackages.priceLabel')}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBuy}
              className="mt-6 w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              {t('academicSupporter.supportPackages.bookNow')}
            </button>
          </div>
        )}
      </div>

      <SupportPackageDetailsDrawer supportPackage={selectedPackage} onClose={() => setSelectedPackage(null)} />
      <GuestSupportPackageCheckoutDrawer supportPackage={guestPackage} onClose={() => setGuestPackage(null)} />
    </PageContainer>
  );
}
