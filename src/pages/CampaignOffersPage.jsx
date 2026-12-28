import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { Drawer } from '@/components/ui/Drawer';
import { BookingWidget } from '@/components/teacher/BookingWidget';
import { CampaignOfferCard } from '@/components/campaign/CampaignOfferCard';
import { useAuth } from '@/hooks/useAuth';
import { useCampaignPackages } from '@/hooks/useCampaign';
import { useT } from '@/hooks/useT';
import { useCurrencyStore } from '@/store';
import { mapStudentPackage } from '@/services';

/**
 * عروض الحملة (/campaign-offers): باقات حملة الحساب المخفضة، ويحجز منها حسب حد الحملة
 * (uses_left، null = بلا حد). داخل لوحة الطالب (DashboardLayout). الحجز من هنا مباشرة (نفس BookingWidget) — مواعيد ضمن أوقات
 * الأدمن ثم الدفع فوراً بلا موافقة المعلم. تحويل الحساب من تنبيه اللوحة (CampaignAccountBanner).
 */
export function CampaignOffersPage() {
  const t = useT();
  const { user } = useAuth();
  const currency = useCurrencyStore((s) => s.currency);
  const isFromCampaign = !!user?.is_from_campaign;
  const { data, isLoading, isError, refetch } = useCampaignPackages({ enabled: isFromCampaign });
  const [selected, setSelected] = useState(null);

  const packages = (data?.packages ?? []).map((raw) => ({ ...mapStudentPackage(raw), teacher: raw.teacher }));
  const rightUsed = !!data?.right_used;
  const usesLeft = data?.uses_left;

  return (
    <DashboardLayout>
      {/* نفس نمط صفحات اللوحة: اسم الصفحة في شارة الشريط العلوي، وهنا عنوان قسم صغير فقط */}
      <div className="flex flex-col gap-4">
        <div className="text-right">
          <h2 className="text-lg font-bold text-ink">{t('campaign.offersTitle')}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t('campaign.offersSubtitle')}</p>
        </div>

        {!isFromCampaign ? (
          <EmptyState title={t('campaign.notCampaignAccount')} />
        ) : (
          <>
            {rightUsed ? (
              <div className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success-light px-4 py-3 text-sm font-semibold text-success">
                <CheckCircle2 size={16} />
                <span>
                  {t('campaign.rightUsed')}{' '}
                  <Link to="/dashboard/student/packages" className="underline">
                    {t('campaign.myBookings')}
                  </Link>
                </span>
              </div>
            ) : (
              usesLeft != null && (
                <p className="text-right text-sm font-semibold text-ink">
                  {t('campaign.usesLeft').replace('{count}', usesLeft)}
                </p>
              )
            )}

            {isError ? (
              <ErrorState onRetry={refetch} />
            ) : isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-64 rounded-2xl" />
                ))}
              </div>
            ) : packages.length === 0 ? (
              <EmptyState title={t('campaign.noOffers')} />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {packages.map((pkg) => (
                  <CampaignOfferCard key={pkg.id} pkg={pkg} currency={currency} disabled={rightUsed} onBook={setSelected} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={t('booking.title')} size="lg">
        <BookingWidget selectedPackage={selected} bare />
      </Drawer>
    </DashboardLayout>
  );
}
