import { CheckCheck, Download, FileSpreadsheet, X } from 'lucide-react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { PAYOUT_STATUS_STYLES } from '@/mocks/adminPayouts.mock';
import { useT } from '@/hooks/useT';

/**
 * فلاتر صفحة المستحقات، مشتركة بين تبويباتها الثلاثة: الحالة، والشهر (للمعلمين والداعمين: كشوف تتقاطع
 * فترتها معه — scopeOverlappingMonth؛ وللرواتب: كشوف ذلك الشهر)، وتصدير Excel للتبويب المفتوح، وتصدير
 * شامل بملف واحد لأوراق التبويبات الثلاثة — كلاهما بنفس الفلاتر. وبنفس النمط: تحديد كشوف التبويب المفتوح
 * غير المدفوعة كمدفوعة، أو كشوف التبويبات الثلاثة معاً — بفلتر الشهر.
 */
export function PayoutFilters({
  status,
  onStatusChange,
  month,
  onMonthChange,
  onExport,
  isExporting,
  onExportAll,
  isExportingAll,
  onMarkTabPaid,
  onMarkAllPaid,
  markingScope,
}) {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SmoothSelect
        className="w-full max-w-xs"
        value={status}
        onChange={onStatusChange}
        placeholder={t('dashboard.adminPayouts.allStatuses')}
        options={Object.entries(PAYOUT_STATUS_STYLES).map(([value, style]) => ({ value, label: style.label }))}
      />
      <div
        className={`flex items-center gap-2 rounded-btn border bg-white px-3 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 ${
          month ? 'border-primary/40' : 'border-line'
        }`}
      >
        <span className="text-sm text-ink-soft">{t('dashboard.adminPayouts.monthFilter')}</span>
        <input
          type="month"
          value={month}
          onChange={(e) => onMonthChange(e.target.value)}
          aria-label={t('dashboard.adminPayouts.monthFilter')}
          className="bg-transparent py-2.5 text-sm text-ink focus:outline-none"
        />
        {month && (
          <button
            type="button"
            onClick={() => onMonthChange('')}
            aria-label={t('dashboard.adminPayouts.clearMonth')}
            title={t('dashboard.adminPayouts.clearMonth')}
            className="flex h-6 w-6 items-center justify-center rounded-full text-ink-soft hover:bg-line/50 hover:text-ink"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:ms-auto">
        {/* فلتر "مدفوع" لا يعرض كشفاً يُحدَّد — الزران بلا معنى معه */}
        <button
          type="button"
          disabled={markingScope != null || status === 'paid'}
          onClick={onMarkTabPaid}
          className="flex items-center gap-1.5 rounded-xl border border-success/40 bg-white px-4 py-2.5 text-sm font-medium text-success hover:bg-success-light disabled:opacity-50"
        >
          <CheckCheck size={16} />
          {markingScope === 'tab' ? t('dashboard.adminPayouts.markingPaid') : t('dashboard.adminPayouts.markTabPaid')}
        </button>
        <button
          type="button"
          disabled={markingScope != null || status === 'paid'}
          onClick={onMarkAllPaid}
          className="flex items-center gap-1.5 rounded-xl border border-success/40 bg-success-light px-4 py-2.5 text-sm font-medium text-success hover:bg-success/10 disabled:opacity-50"
        >
          <CheckCheck size={16} />
          {markingScope === 'all' ? t('dashboard.adminPayouts.markingPaid') : t('dashboard.adminPayouts.markAllPaid')}
        </button>
        <button
          type="button"
          disabled={isExporting}
          onClick={onExport}
          className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
        >
          <Download size={16} />
          {isExporting ? t('dashboard.adminPayouts.exporting') : t('dashboard.adminPayouts.exportTab')}
        </button>
        <button
          type="button"
          disabled={isExportingAll}
          onClick={onExportAll}
          className="flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/5 px-4 py-2.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-50"
        >
          <FileSpreadsheet size={16} />
          {isExportingAll ? t('dashboard.adminPayouts.exporting') : t('dashboard.adminPayouts.exportAll')}
        </button>
      </div>
    </div>
  );
}
