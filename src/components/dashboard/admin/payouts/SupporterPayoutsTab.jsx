import { useState } from 'react';
import { Download, Eye, Wallet } from 'lucide-react';
import { PayoutStatusBadge } from '@/components/dashboard/admin/PayoutStatusBadge';
import { MarkPayoutPaidModal } from '@/components/dashboard/admin/MarkPayoutPaidModal';
import { Pagination } from '@/components/dashboard/Pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import {
  useSupporterPayouts,
  useMarkSupporterPayoutPaid,
  useDownloadSupporterPayoutInvoice,
} from '@/hooks/useSupporterPayouts';
import { formatDate, formatPrice } from '@/lib/formatters';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';
import { useFilterPage } from '@/hooks/useFilterPage';
import { SupporterPayoutDetailsModal } from './SupporterPayoutDetailsModal';

/**
 * تبويب الدعم الأكاديمي: كشوف SupporterPayoutService — كشف لكل داعم بكل اشتراكاته المؤكَّدة غير
 * المصروفة؛ مستحق الداعم من الاشتراك ثابت (حصته من سعر الباقة) ويُستحق بمجرد تأكيد الدفع. الفلاتر
 * (status، month) والتصدير مشتركة من صفحة المستحقات.
 */
export function SupporterPayoutsTab({ status, month }) {
  const t = useT();
  const [markPaidId, setMarkPaidId] = useState(null);
  const [detailsId, setDetailsId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  const [page, setPage] = useFilterPage(status, month);

  const { data, isLoading, isError, refetch } = useSupporterPayouts({ status, month: month || undefined, page });
  const markPaid = useMarkSupporterPayoutPaid();
  const downloadInvoice = useDownloadSupporterPayoutInvoice();

  const handleDownloadInvoice = async (payout) => {
    setDownloadingId(payout.id);
    try {
      const blob = await downloadInvoice.mutateAsync(payout.id);
      saveBlob(blob, `supporter-payout-${payout.id}.pdf`);
    } catch (err) {
      window.alert(err?.message || t('dashboard.adminPayouts.downloadFailed'));
    } finally {
      setDownloadingId(null);
    }
  };

  const payouts = data?.data ?? [];
  const totalPages = data?.lastPage ?? 1;

  return (
    <>
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-2xl" />
          ))}
        </div>
      ) : payouts.length === 0 ? (
        <EmptyState title={t('dashboard.adminPayouts.empty')} />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colSupporter')}</th>
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminPayouts.colPeriod')}</th>
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminPayouts.supporters.colPurchases')}</th>
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminPayouts.colAmount')}</th>
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminPayouts.colStatus')}</th>
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminPayouts.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payouts.map((p, i) => (
                <tr key={p.id} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                  <td className="px-4 py-4 text-right">
                    <div className="font-semibold text-ink">{p.supporterName ?? '—'}</div>
                    <div className="text-xs text-ink-soft">{t('dashboard.adminPayouts.supporters.supporterLabel')}</div>
                  </td>
                  <td className="px-4 py-4 text-right text-ink-soft">
                    {formatDate(p.periodStart)} - {formatDate(p.periodEnd)}
                  </td>
                  <td className="px-4 py-4 text-right text-ink-soft">{p.purchasesCount}</td>
                  <td className="px-4 py-4 text-right font-semibold text-price">{formatPrice(p.totalAmount, p.currency)}</td>
                  <td className="px-4 py-4 text-right">
                    <PayoutStatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-start gap-3">
                      <button
                        type="button"
                        onClick={() => setDetailsId(p.id)}
                        className="flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
                      >
                        {t('dashboard.adminPayouts.viewDetails')}
                        <Eye size={16} />
                      </button>
                      {p.status === 'pending' && (
                        <button
                          type="button"
                          disabled={markPaid.isPending}
                          onClick={() => setMarkPaidId(p.id)}
                          className="flex items-center gap-1.5 text-sm font-medium text-success hover:opacity-70 disabled:opacity-50"
                        >
                          {t('dashboard.adminPayouts.markPaid')}
                          <Wallet size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={downloadingId === p.id}
                        onClick={() => handleDownloadInvoice(p)}
                        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:opacity-70 disabled:opacity-50"
                      >
                        {t('dashboard.adminPayouts.downloadInvoice')}
                        <Download size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center">
        <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} onChange={setPage} />
      </div>

      {detailsId != null && <SupporterPayoutDetailsModal payoutId={detailsId} onClose={() => setDetailsId(null)} />}

      {markPaidId != null && (
        <MarkPayoutPaidModal
          isPending={markPaid.isPending}
          error={markPaid.error}
          onClose={() => {
            setMarkPaidId(null);
            markPaid.reset();
          }}
          onConfirm={() => markPaid.mutate({ id: markPaidId }, { onSuccess: () => setMarkPaidId(null) })}
        />
      )}
    </>
  );
}
