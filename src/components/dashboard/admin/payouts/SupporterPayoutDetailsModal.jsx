import { X } from 'lucide-react';
import { PayoutStatusBadge } from '@/components/dashboard/admin/PayoutStatusBadge';
import { ErrorState, Skeleton } from '@/components/ui';
import { useSupporterPayoutDetails } from '@/hooks/useSupporterPayouts';
import { formatDate, formatDateTime, formatPrice } from '@/lib/formatters';
import { useT } from '@/hooks/useT';

function SummaryField({ label, value }) {
  return (
    <div className="rounded-xl bg-surface px-4 py-3 text-right">
      <div className="text-xs text-ink-soft">{label}</div>
      <div className="mt-1 text-sm font-semibold text-ink">{value || '—'}</div>
    </div>
  );
}

/** تفاصيل كشف داعم (SupporterPayoutController::show): بند لكل اشتراك — الطالب، الباقة، تاريخ الدفع، ومستحق الداعم */
export function SupporterPayoutDetailsModal({ payoutId, onClose }) {
  const t = useT();
  const { data: payout, isLoading, isError, refetch } = useSupporterPayoutDetails(payoutId);
  const items = payout?.items ?? [];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl bg-white p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.adminPayouts.cancel')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">
            {t('dashboard.adminPayouts.details.title')}
            {payout ? ` #${payout.id}` : ''}
          </h3>
          <span className="w-8" />
        </div>

        <div className="overflow-y-auto">
          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : isLoading || !payout ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-right">
                  <div className="font-bold text-ink">{payout.supporterName ?? '—'}</div>
                  <div className="text-xs text-ink-soft">{t('dashboard.adminPayouts.supporters.supporterLabel')}</div>
                </div>
                <PayoutStatusBadge status={payout.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <SummaryField
                  label={t('dashboard.adminPayouts.colPeriod')}
                  value={`${formatDate(payout.periodStart)} - ${formatDate(payout.periodEnd)}`}
                />
                <SummaryField label={t('dashboard.adminPayouts.details.createdAt')} value={formatDate(payout.createdAt)} />
                <SummaryField label={t('dashboard.adminPayouts.supporters.colPurchases')} value={payout.purchasesCount} />
                <SummaryField label={t('dashboard.adminPayouts.details.paidAt')} value={formatDate(payout.paidAt)} />
                <SummaryField label={t('dashboard.adminPayouts.supporters.transferReference')} value={payout.transferReference} />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
                <span className="text-sm font-bold text-ink">{t('dashboard.adminPayouts.details.netAmount')}</span>
                <span className="text-lg font-bold text-price">{formatPrice(payout.totalAmount, payout.currency)}</span>
              </div>

              {items.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-soft">{t('dashboard.adminPayouts.details.noItems')}</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-line">
                        <th className="px-4 py-3 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colConfirmedAt')}</th>
                        <th className="px-4 py-3 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colPackage')}</th>
                        <th className="px-4 py-3 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colStudent')}</th>
                        <th className="px-4 py-3 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colStudentPaid')}</th>
                        <th className="px-4 py-3 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colSupporterAmount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {items.map((item, i) => (
                        <tr key={item.id} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                          <td className="px-4 py-3 text-right text-ink-soft">{formatDateTime(item.confirmedAt)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-ink">{item.packageTitle ?? '—'}</td>
                          <td className="px-4 py-3 text-right text-ink-soft">{item.studentName ?? '—'}</td>
                          <td className="px-4 py-3 text-right text-ink-soft">{formatPrice(item.amountPaid, payout.currency)}</td>
                          <td className="px-4 py-3 text-right font-semibold text-price">{formatPrice(item.amount, payout.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
