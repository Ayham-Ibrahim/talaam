import { useState } from 'react';
import { Calendar, CalendarRange } from 'lucide-react';
import { useT } from '@/hooks/useT';

const inputClass =
  'rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

const pad = (n) => String(n).padStart(2, '0');

export const currentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

/** "2027-01" → أول وآخر يوم فيه بصيغة التاريخ التي يقبلها الباك */
const monthRange = (month) => {
  const [y, m] = month.split('-').map(Number);
  return { from: `${month}-01`, to: `${month}-${pad(new Date(y, m, 0).getDate())}` };
};

/**
 * فلترة التقارير بالفترة: اختيار شهر يطبّق فوراً، والفترة المخصصة (من/إلى) خلف زر.
 * onChange تستلم {from, to} — أو {} عند إعادة الضبط، فيعود الباك لفترته الافتراضية
 * (initialMonth يطابقها: الشهر الحالي أو '' لكل الفترات). children تُعرض بجانب الأزرار.
 */
export function PeriodFilter({ onChange, initialMonth = '', resetLabel, children }) {
  const t = useT();
  const k = (key) => t(`dashboard.periodFilter.${key}`);
  const [month, setMonth] = useState(initialMonth);
  const [showCustom, setShowCustom] = useState(false);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // تاريخ نهاية قبل البداية يرفضه الباك (422) — يُمنع هنا بدل صفحة خطأ
  const invalidRange = Boolean(from && to && to < from);
  const customApplied = !month && (from || to);

  const selectMonth = (value) => {
    setMonth(value);
    if (!value) return;
    setFrom('');
    setTo('');
    setShowCustom(false);
    onChange(monthRange(value));
  };
  const applyCustom = () => {
    if (invalidRange) return;
    setMonth('');
    onChange({ from: from || undefined, to: to || undefined });
  };
  const reset = () => {
    setMonth(initialMonth);
    setFrom('');
    setTo('');
    setShowCustom(false);
    onChange({});
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('month')}</span>
          <input type="month" value={month} max={currentMonth()} onChange={(e) => selectMonth(e.target.value)} className={inputClass} />
        </label>
        <button
          type="button"
          onClick={() => setShowCustom((v) => !v)}
          aria-expanded={showCustom}
          className={`flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-sm font-medium ${
            showCustom || customApplied ? 'border-primary bg-primary/5 text-primary' : 'border-line text-ink hover:bg-line/30'
          }`}
        >
          <CalendarRange size={16} />
          {k('customRange')}
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-line/30"
        >
          {resetLabel}
        </button>
        {children}
      </div>

      {showCustom && (
        <div className="flex flex-wrap items-end gap-3 border-t border-line pt-3">
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{k('from')}</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-right">
            <span className="text-sm font-semibold text-ink">{k('to')}</span>
            <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={inputClass} />
          </label>
          <button
            type="button"
            onClick={applyCustom}
            disabled={invalidRange || (!from && !to)}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            <Calendar size={16} />
            {k('apply')}
          </button>
          {invalidRange && <span className="text-xs text-red-600">{k('invalidRange')}</span>}
        </div>
      )}
    </div>
  );
}
