import { useState } from 'react';
import { PayoutsTable } from '@/components/dashboard/admin/PayoutsTable';
import { MarkPayoutPaidModal } from '@/components/dashboard/admin/MarkPayoutPaidModal';
import { PayoutDetailsModal } from '@/components/dashboard/admin/PayoutDetailsModal';
import { Pagination } from '@/components/dashboard/Pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAdminPayouts, useMarkPayoutPaid, useDownloadPayoutInvoice } from '@/hooks/useAdminPayouts';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';
import { useFilterPage } from '@/hooks/useFilterPage';

/**
 * تبويب المعلمين والمراكز: كشوف PayoutService — كشف لكل معلم بجلساته المكتملة غير المصروفة. الفلاتر
 * (status، month) والتصدير مشتركة من صفحة المستحقات.
 */
export function TeacherPayoutsTab({ status, month }) {
  const t = useT();
  const [markPaidPayoutId, setMarkPaidPayoutId] = useState(null);
  const [detailsPayoutId, setDetailsPayoutId] = useState(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);

  const [page, setPage] = useFilterPage(status, month);

  const { data, isLoading, isError, refetch } = useAdminPayouts({ status, month: month || undefined, page });
  const markPayoutPaid = useMarkPayoutPaid();
  const downloadPayoutInvoice = useDownloadPayoutInvoice();

  const handleDownloadInvoice = async (payout) => {
    setDownloadingInvoiceId(payout.id);
    try {
      const blob = await downloadPayoutInvoice.mutateAsync(payout.id);
      saveBlob(blob, `payout-${payout.id}.pdf`);
    } catch (err) {
      window.alert(err?.message || t('dashboard.adminPayouts.downloadFailed'));
    } finally {
      setDownloadingInvoiceId(null);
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
        <PayoutsTable
          payouts={payouts}
          isActing={markPayoutPaid.isPending}
          onView={(id) => setDetailsPayoutId(id)}
          onMarkPaid={(id) => setMarkPaidPayoutId(id)}
          onDownloadInvoice={handleDownloadInvoice}
          downloadingInvoiceId={downloadingInvoiceId}
        />
      )}

      <div className="flex justify-center">
        <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} onChange={setPage} />
      </div>

      {detailsPayoutId != null && <PayoutDetailsModal payoutId={detailsPayoutId} onClose={() => setDetailsPayoutId(null)} />}

      {markPaidPayoutId != null && (
        <MarkPayoutPaidModal
          isPending={markPayoutPaid.isPending}
          error={markPayoutPaid.error}
          onClose={() => {
            setMarkPaidPayoutId(null);
            markPayoutPaid.reset();
          }}
          onConfirm={() => markPayoutPaid.mutate({ id: markPaidPayoutId }, { onSuccess: () => setMarkPaidPayoutId(null) })}
        />
      )}
    </>
  );
}
