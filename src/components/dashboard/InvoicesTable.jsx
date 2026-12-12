import { Download, Eye, Loader2 } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { INVOICE_STATUS_STYLES, PACKAGE_TYPE_STYLES } from '@/mocks/dashboard.mock';
import { useT } from '@/hooks/useT';

export function InvoicesTable({ invoices, onView, onDownload, downloadingId }) {
  const t = useT();

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
      <table className="w-full min-w-[900px] text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.invoiceNumber')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.issueDate')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.packageLabel')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.packageType')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.teacherCenter')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.amount')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.paymentStatus')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.invoices.action')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {invoices.map((invoice, i) => {
            const statusStyle = INVOICE_STATUS_STYLES[invoice.paymentStatus];
            const typeStyle = PACKAGE_TYPE_STYLES[invoice.packageType];
            return (
              <tr key={invoice.id} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                <td className="px-4 py-4 text-right font-semibold text-ink">{invoice.id}</td>
                <td className="px-4 py-4 text-right text-ink-soft">{invoice.issueDate}</td>
                <td className="px-4 py-4 text-right text-ink-soft">
                  <span className="flex flex-wrap items-center gap-2">
                    {invoice.packageTitle}
                    {invoice.isExtension && (
                      <span className="inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                      {t('dashboard.myPackages.extensionBadge')}
                    </span>
                    )}
                  </span>
                </td>
                <td className="px-4 py-4 text-right font-semibold" style={{ color: typeStyle.color }}>
                  {typeStyle.label}
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-start gap-2">
                    <Avatar name={invoice.teacherName} src={invoice.teacherAvatar} size="sm" className="!h-9 !w-9" />
                    <span className="text-ink-soft">{invoice.teacherName}</span>
                  </div>
                </td>
                <td className="px-4 py-4 text-right font-semibold text-ink">{invoice.amount} د.إ</td>
                <td className="px-4 py-4 text-right">
                  <span
                    className="rounded-pill px-4 py-1.5 text-xs font-bold text-white"
                    style={{ backgroundColor: statusStyle.color }}
                  >
                    {statusStyle.label}
                  </span>
                </td>
                <td className="px-4 py-4 text-right">
                  <div className="flex items-center justify-start gap-3">
                    <button
                      type="button"
                      onClick={() => onView(invoice)}
                      className="text-primary hover:opacity-70"
                      aria-label={t('dashboard.invoices.view')}
                    >
                      <Eye size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(invoice)}
                      disabled={downloadingId === invoice.id}
                      className="text-[#34C759] hover:opacity-70 disabled:opacity-50"
                      aria-label={t('dashboard.invoices.download')}
                    >
                      {downloadingId === invoice.id ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Download size={18} />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
