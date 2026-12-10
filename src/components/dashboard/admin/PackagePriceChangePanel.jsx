import { useState } from 'react';
import { calculateStudentPrice } from '@/lib/pricing';
import { formatDate, formatPrice } from '@/lib/formatters';
import { useT } from '@/hooks/useT';

/**
 * طلب تغيير سعر ساعة باقة معتمدة (PackageApprovalService::approvePriceChange) — المعاينة بنفس
 * حساب الباك: سعر الساعة × عدد الجلسات ثم نسبة المنصة. النسبة تبدأ بنسبة الباقة الحالية.
 */
export function PackagePriceChangePanel({ listing, isActing, onApprove, onReject }) {
  const t = useT();
  const k = 'dashboard.adminListingDetail';
  const [margin, setMargin] = useState(String(listing.marginPercent ?? ''));
  const [touched, setTouched] = useState(false);

  const marginNumber = Number(margin);
  const isValidMargin = margin.trim() !== '' && Number.isFinite(marginNumber) && marginNumber >= 0;
  const sessions = Number(listing.sessionsCount) || 1;
  const providerTotal = Math.round(listing.pendingTeacherPrice * sessions * 100) / 100;
  const preview = isValidMargin ? calculateStudentPrice(providerTotal, marginNumber) : null;

  const handleApprove = () => {
    setTouched(true);
    if (!isValidMargin) return;
    onApprove(marginNumber);
  };

  return (
    <div className="rounded-2xl border border-[#FF8D28]/40 bg-white p-5 shadow-card sm:p-6 lg:col-span-2">
      <h3 className="text-right text-base font-bold text-ink">{t(`${k}.priceChangeTitle`)}</h3>
      <p className="mt-1 text-right text-sm text-ink-soft">{t(`${k}.priceChangeNote`)}</p>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-xl bg-[#FAFBFD] p-3">
          <span className="text-sm font-semibold text-ink">{formatPrice(listing.teacherPrice)}</span>
          <span className="text-sm text-ink-soft">{t(`${k}.currentHourlyPrice`)}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-[#FFF4EA] p-3">
          <span className="text-sm font-bold text-[#FF8D28]">{formatPrice(listing.pendingTeacherPrice)}</span>
          <span className="text-sm text-ink-soft">{t(`${k}.requestedHourlyPrice`)}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-[#FAFBFD] p-3">
          <span className="text-sm text-ink">{formatDate(listing.priceChangeRequestedAt)}</span>
          <span className="text-sm text-ink-soft">{t(`${k}.priceChangeRequestedAt`)}</span>
        </div>
      </div>

      <label className="mt-4 flex flex-col gap-1.5 text-right">
        <span className="text-sm font-semibold text-ink">{t(`${k}.marginLabel`)}</span>
        <input
          type="number"
          min="0"
          step="0.5"
          dir="ltr"
          value={margin}
          onChange={(e) => setMargin(e.target.value)}
          className={`w-full rounded-btn border bg-surface p-3 text-left text-sm text-ink focus:outline-none focus:ring-2 ${
            touched && !isValidMargin ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
          }`}
        />
        {touched && !isValidMargin && <span className="text-xs text-accent-pink">{t(`${k}.marginRequired`)}</span>}
      </label>

      {preview && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl bg-[#FAFBFD] p-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-price">{formatPrice(preview.studentPrice)}</span>
            <span className="text-sm text-ink-soft">{t(`${k}.studentPrice`)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-success">{formatPrice(preview.platformRevenue)}</span>
            <span className="text-sm text-ink-soft">{t(`${k}.platformRevenue`)}</span>
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isActing}
          onClick={handleApprove}
          className="flex-1 rounded-xl bg-success py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {t(`${k}.approvePriceChange`)}
        </button>
        <button
          type="button"
          disabled={isActing}
          onClick={onReject}
          className="flex-1 rounded-xl border border-accent-pink py-3 text-sm font-medium text-accent-pink transition-colors hover:bg-accent-pink/5 disabled:opacity-50"
        >
          {t(`${k}.rejectPriceChange`)}
        </button>
      </div>
    </div>
  );
}
