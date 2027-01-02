import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Calendar, Columns2, Download, Minus, RefreshCw, TrendingUp } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useExportGrowthReport, useGrowthMonths, useGrowthReport, useRefreshGrowthReport } from '@/hooks/useReports';
import { saveBlob } from '@/lib/download';
// أرقام لاتينية في كل الصفحة — كتقريري حصص المعلمين والتسويق
import { formatLatinNumber as formatNumber } from '@/lib/formatters';
import { useT } from '@/hooks/useT';

/**
 * نمو المنصة — للأدمن والمحاسب (variant). تبويبان من GrowthReportService بالباك:
 * - الفترة مقابل السابقة المماثلة + اتجاه 12 شهراً.
 * - مقارنة شهرين يختارهما المستخدم جنباً إلى جنب.
 * المحاسب يتلقى مجموعة finance فقط من الباك.
 */
const inputClass =
  'rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

const GROUP_ORDER = ['finance', 'students', 'teachers', 'activity'];
const MONEY_METRICS = new Set([
  'grossRevenue',
  'platformRevenue',
  'averageOrderValue',
  'heldSessionsProfit',
  'studentNoShowProfit',
  'supportProfit',
  'teacherAbsentHeldValue',
  'totalProfit',
  'salaries',
  'expenses',
  'netProfit',
  'operatingNetProfit',
]);
/**
 * ارتفاعها ليس نمواً — ألوان الشارة معكوسة: قيمة حصص غاب عنها المعلم محتجزة حتى تُنشأ تعويضية،
 * والرواتب ومصاريف المنصة تكاليف
 */
const INVERTED_METRICS = new Set(['teacherAbsentHeldValue', 'salaries', 'expenses']);
/** تتأثر بتقدير رواتب الأشهر غير المولَّدة كشوفها */
const SALARY_METRICS = new Set(['salaries', 'netProfit', 'operatingNetProfit']);
const PERCENT_METRICS = new Set(['trialConversionRate']);
/** مؤشرات لها شرح ثابت قصير تحت البطاقة (dashboard.growthReport.hints) */
const HINT_METRICS = new Set([
  'grossRevenue',
  'platformRevenue',
  'paymentsCount',
  'averageOrderValue',
  'heldSessionsProfit',
  'studentNoShowProfit',
  'supportProfit',
  'teacherAbsentHeldValue',
  'totalProfit',
  'salaries',
  'expenses',
  'netProfit',
  'operatingNetProfit',
  'newStudents',
  'newSelfRegistered',
  'newImported',
  'newByAdmin',
  'newSiblings',
  'newGuests',
  'activeStudents',
  'firstTimePayers',
  'newTeachers',
  'newlyVerified',
  'activeTeachers',
  'completedSessions',
  'newBookings',
  'newEnrollments',
  'manualSubscriptions',
  'trialBookings',
  'trialConversionRate',
]);
const CURRENCY_SYMBOLS = { AED: 'د.إ', USD: '$' };

const TREND_SERIES = [
  { key: 'platformRevenue', money: true, color: '#2F80ED' },
  { key: 'operatingNetProfit', money: true, color: '#2E9E6B' },
  { key: 'teacherAbsentHeldValue', money: true, color: '#B7791F' },
  { key: 'newStudents', color: '#D97706' },
  { key: 'newTeachers', color: '#4B6898' },
  { key: 'completedSessions', color: '#8E44AD' },
];

const TABS = [
  { key: 'period', icon: TrendingUp },
  { key: 'months', icon: Columns2 },
];

const monthOf = (date) => date.toLocaleDateString('en-CA').slice(0, 7);
const shiftMonth = (months) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return monthOf(d);
};

/** مبلغ بفواصل آلاف والإشارة قبل الرقم: "-1,228.44 د.إ" (يُعرض داخل dir=ltr كي لا تنقلب الإشارة) */
function formatMoney(value, currency) {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency ?? '';
  return `${value < 0 ? '-' : ''}${formatNumber(Math.abs(value))} ${symbol}`.trim();
}

function formatMetric(name, value, currency) {
  if (value === null || value === undefined) return '—';
  if (MONEY_METRICS.has(name)) return formatMoney(value, currency);
  if (PERCENT_METRICS.has(name)) return `${value}%`;
  return formatNumber(value);
}

/** قيمة مؤشر معزولة الاتجاه — الأرقام والإشارة لا تتأثر بالصفحة العربية */
function MetricValue({ name, value, currency }) {
  return <bdi dir="ltr">{formatMetric(name, value, currency)}</bdi>;
}

const metricHint = (name, k) => (HINT_METRICS.has(name) ? k(`hints.${name}`) : null);

/** تنبيه الرواتب التقديرية — منفصل عن الشرح الثابت وبلون تحذيري */
const salaryWarning = (name, k, estimatedMonths = []) =>
  SALARY_METRICS.has(name) && estimatedMonths.length ? `${k('estimatedSalaries')} ${estimatedMonths.join('، ')}` : null;

function ChangeBadge({ name, kpi, k }) {
  const { current, previous, change, changePct } = kpi;
  const isPercent = PERCENT_METRICS.has(name);

  // لا قيمة في الفترة الحالية (نسبة تحويل بلا عيّنة، أو أرباح جزء من يوم): لا مقارنة أصلاً
  if (current === null) return null;

  // قيمة جديدة بلا سابقة (null أو صفر)
  if (previous === null || (previous === 0 && current > 0)) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F0FAFD] px-3 py-1 text-sm font-bold text-[#2F80ED]">
        <ArrowUpRight size={16} />
        {k('new')}
      </span>
    );
  }

  if (change === 0) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-line/40 px-3 py-1 text-sm font-bold text-ink-soft">
        <Minus size={16} />
        {k('noChange')}
      </span>
    );
  }

  const up = change > 0;
  const good = INVERTED_METRICS.has(name) ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  // نسبة مئوية: الفرق بالنقاط
  const label =
    isPercent || changePct === null
      ? `${up ? '+' : ''}${isPercent ? `${change}%` : formatNumber(change)}`
      : `${up ? '+' : ''}${changePct}%`;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${
        good ? 'bg-[#E3F5EC] text-success' : 'bg-[#FDECEC] text-red-600'
      }`}
      dir="ltr"
    >
      <Icon size={16} />
      {label}
    </span>
  );
}

function KpiCard({ name, kpi, currency, k, warning }) {
  const hint = metricHint(name, k);

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#F2F2F7] bg-white p-4 text-right shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-bold text-[#2D2D2D]">{k(`metrics.${name}`)}</span>
        <ChangeBadge name={name} kpi={kpi} k={k} />
      </div>
      <div className={`text-2xl font-bold ${MONEY_METRICS.has(name) && kpi.current < 0 ? 'text-red-600' : 'text-[#2D2D2D]'}`}>
        <MetricValue name={name} value={kpi.current} currency={currency} />
      </div>
      <div className="text-xs text-ink-soft">
        {k('previous')} <MetricValue name={name} value={kpi.previous} currency={currency} />
      </div>
      {hint && <div className="border-t border-line/60 pt-2 text-xs leading-5 text-ink-soft">{hint}</div>}
      {warning && <div className="text-xs font-medium leading-5 text-[#B7791F]">{warning}</div>}
    </div>
  );
}

/** أعمدة حول خط الصفر: الموجب فوقه والسالب تحته بالأحمر، وارتفاع كل جزء بنسبة مداه */
function TrendChart({ series, rows, currency, label, estimatedLabel }) {
  const values = rows.map((r) => Number(r[series.key] ?? 0));
  const maxPos = Math.max(0, ...values);
  const maxNeg = Math.max(0, ...values.map((v) => -v));
  const range = maxPos + maxNeg || 1;
  const posShare = maxNeg === 0 ? 100 : (maxPos / range) * 100;
  const barHeight = (v) => (v === 0 ? 0 : Math.max(3, (Math.abs(v) / (v > 0 ? maxPos : maxNeg)) * 100));

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <div className="text-right text-sm font-bold text-ink">{label}</div>
      <div className="flex h-32 gap-1.5" dir="ltr">
        {rows.map((row, i) => {
          const v = values[i];
          const value = series.money ? formatMoney(v, currency) : formatNumber(v);
          // صافي ربح شهر لم يُولَّد كشف رواتبه: باهت مع تنبيه
          const estimated = SALARY_METRICS.has(series.key) && row.salariesEstimated;
          return (
            <div
              key={row.month}
              className={`group flex h-full flex-1 flex-col ${estimated ? 'opacity-50' : ''}`}
              title={`${row.month}: ${value}${estimated ? ` (${estimatedLabel})` : ''}`}
            >
              <div className="flex flex-col justify-end" style={{ height: `${posShare}%` }}>
                {v > 0 && (
                  <div
                    className="w-full rounded-t-md transition-opacity group-hover:opacity-80"
                    style={{ height: `${barHeight(v)}%`, background: series.color }}
                  />
                )}
              </div>
              {maxNeg > 0 && (
                <div className="flex flex-col border-t border-line" style={{ height: `${100 - posShare}%` }}>
                  {v < 0 && (
                    <div
                      className="w-full rounded-b-md bg-[#D64545] transition-opacity group-hover:opacity-80"
                      style={{ height: `${barHeight(v)}%` }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-1.5 text-[10px] text-ink-soft" dir="ltr">
        {rows.map((row) => (
          <span key={row.month} className="flex-1 text-center">
            {`${row.month.slice(5)}/${row.month.slice(2, 4)}`}
          </span>
        ))}
      </div>
    </div>
  );
}

/** طريقة الحساب — نقاط قصيرة بدل فقرة واحدة طويلة */
function Notes({ k }) {
  const items = k('notesList');

  return (
    <details className="rounded-2xl bg-white p-4 text-right shadow-card">
      <summary className="cursor-pointer text-sm font-bold text-ink">{k('notesTitle')}</summary>
      <ul className="mt-3 list-disc space-y-1.5 pr-5 text-xs leading-5 text-ink-soft">
        {(Array.isArray(items) ? items : []).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  );
}

function CardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
  );
}

/** تصدير Excel لما هو معروض (الفلاتر المطبَّقة لا المكتوبة) — الملف يُبنى بالباك */
function ExportButton({ mode, params, fileName, disabled, k }) {
  const exportReport = useExportGrowthReport();

  const handleExport = async () => {
    try {
      saveBlob(await exportReport.mutateAsync({ mode, params }), fileName);
    } catch (err) {
      window.alert(err?.message || k('exportFailed'));
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || exportReport.isPending}
      onClick={handleExport}
      className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
    >
      <Download size={16} />
      {exportReport.isPending ? k('exporting') : k('exportExcel')}
    </button>
  );
}

/** التبويب الأول: الفترة مقابل السابقة المماثلة + الاتجاه */
function PeriodTab({ k }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [applied, setApplied] = useState({});

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useGrowthReport(applied);
  const refresh = useRefreshGrowthReport();

  const kpis = data?.kpis ?? {};
  const trend = data?.trend ?? [];
  const currency = data?.currency;
  const groups = GROUP_ORDER.filter((g) => kpis[g]);
  const series = TREND_SERIES.filter((s) => trend.length && s.key in trend[0]);
  const estimatedMonths = data?.estimatedSalaryMonths?.current ?? [];
  const today = new Date().toLocaleDateString('en-CA');

  const handleRefresh = () =>
    refresh.mutate(applied, { onError: (err) => window.alert(err?.message || k('refreshFailed')) });

  const applyFilters = () => setApplied({ from: from || undefined, to: to || undefined });
  const resetFilters = () => {
    setFrom('');
    setTo('');
    setApplied({});
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-card">
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('fromLabel')}</span>
          <input type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('toLabel')}</span>
          <input type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </label>
        <button
          type="button"
          onClick={applyFilters}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <Calendar size={16} />
          {k('apply')}
        </button>
        <button
          type="button"
          onClick={resetFilters}
          className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-line/30"
        >
          {k('reset')}
        </button>
        <button
          type="button"
          disabled={refresh.isPending || isLoading}
          onClick={handleRefresh}
          className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
        >
          <RefreshCw size={16} className={refresh.isPending ? 'animate-spin' : ''} />
          {k('refresh')}
        </button>
        <ExportButton
          mode="period"
          params={applied}
          fileName={`growth-${data?.period?.from ?? ''}-to-${data?.period?.to ?? ''}.xlsx`}
          disabled={isLoading || isError}
          k={k}
        />
        {data?.generatedAt && (
          <span className="text-xs text-ink-soft">
            {k('updatedAt')} {new Date(data.generatedAt).toLocaleTimeString('ar-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
        {isFetching && isPlaceholderData && <span className="text-xs font-medium text-primary">{k('loading')}</span>}
        {data?.period?.from && (
          <span className={`w-full text-xs text-ink-soft ${isPlaceholderData ? 'opacity-50' : ''}`}>
            {k('periodShown')} {data.period.from} ← {data.period.to} · {k('comparedWith')} {data.period.compareFrom} ←{' '}
            {data.period.compareTo}
          </span>
        )}
      </div>

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <CardsSkeleton />
      ) : (
        <>
          {groups.map((group) => (
            <section key={group} className="flex flex-col gap-3">
              <h2 className="text-right text-base font-bold text-ink">{k(`groups.${group}`)}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(kpis[group]).map(([name, kpi]) => (
                  <KpiCard key={name} name={name} kpi={kpi} currency={currency} k={k} warning={salaryWarning(name, k, estimatedMonths)} />
                ))}
              </div>
            </section>
          ))}

          {series.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="text-right">
                <h2 className="text-base font-bold text-ink">{k('trendTitle')}</h2>
                <p className="mt-0.5 text-xs text-ink-soft">{k('trendHint')}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {series.map((s) => (
                  <TrendChart
                    key={s.key}
                    series={s}
                    rows={trend}
                    currency={currency}
                    label={k(`metrics.${s.key}`)}
                    estimatedLabel={k('estimatedShort')}
                  />
                ))}
              </div>
            </section>
          )}

          <Notes k={k} />
        </>
      )}
    </div>
  );
}

/** التبويب الثاني: شهران يختارهما المستخدم جنباً إلى جنب — الافتراضي آخر شهرين مكتملين */
function MonthsTab({ k }) {
  const currentMonth = shiftMonth(0);
  const [first, setFirst] = useState(shiftMonth(-2));
  const [second, setSecond] = useState(shiftMonth(-1));
  const [applied, setApplied] = useState({ first: shiftMonth(-2), second: shiftMonth(-1) });

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useGrowthMonths(applied);

  const kpis = data?.kpis ?? {};
  const currency = data?.currency;
  const groups = GROUP_ORDER.filter((g) => kpis[g]);
  const months = data?.months;
  const estimated = data?.estimatedSalaryMonths ?? {};

  const monthHeader = (slot) => {
    const m = months?.[slot];
    if (!m) return '';
    return m.partial ? `${m.month} (${k('monthsTab.untilToday')} ${m.to})` : m.month;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-card">
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('monthsTab.firstLabel')}</span>
          <input type="month" value={first} max={currentMonth} onChange={(e) => setFirst(e.target.value)} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('monthsTab.secondLabel')}</span>
          <input type="month" value={second} max={currentMonth} onChange={(e) => setSecond(e.target.value)} className={inputClass} />
        </label>
        <button
          type="button"
          disabled={!first || !second}
          onClick={() => setApplied({ first, second })}
          className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
        >
          <Columns2 size={16} />
          {k('monthsTab.compare')}
        </button>
        <ExportButton
          mode="months"
          params={applied}
          fileName={`growth-${applied.first}-vs-${applied.second}.xlsx`}
          disabled={isLoading || isError}
          k={k}
        />
        {isFetching && isPlaceholderData && <span className="text-xs font-medium text-primary">{k('loading')}</span>}
        <span className="w-full text-xs text-ink-soft">{k('monthsTab.hint')}</span>
      </div>

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <CardsSkeleton />
      ) : (
        <div className={`flex flex-col gap-6 ${isPlaceholderData ? 'opacity-60' : ''}`}>
          {groups.map((group) => (
            <section key={group} className="flex flex-col gap-3">
              <h2 className="text-right text-base font-bold text-ink">{k(`groups.${group}`)}</h2>
              <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
                {/* عرض أعمدة ثابت كي تتطابق أعمدة جداول المجموعات تحت بعضها */}
                <table className="w-full table-fixed text-sm" style={{ minWidth: 720 }}>
                  <colgroup>
                    <col style={{ width: '46%' }} />
                    <col style={{ width: '18%' }} />
                    <col style={{ width: '18%' }} />
                    <col style={{ width: '18%' }} />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-line text-right">
                      <th className="px-4 py-3 font-bold text-ink">{k('monthsTab.metric')}</th>
                      <th className="whitespace-nowrap px-4 py-3 font-bold text-ink">{monthHeader('first')}</th>
                      <th className="whitespace-nowrap px-4 py-3 font-bold text-ink">{monthHeader('second')}</th>
                      <th className="px-4 py-3 font-bold text-ink">{k('monthsTab.difference')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {Object.entries(kpis[group]).map(([name, kpi], i) => {
                      const hint = metricHint(name, k);
                      // الشهر المقدَّرة رواتبه يُعلَّم في خانته
                      const estimatedMark = (slot) =>
                        SALARY_METRICS.has(name) && (estimated[slot] ?? []).length ? ` *` : '';
                      return (
                        <tr key={name} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                          <td className="px-4 py-3 text-right">
                            <div className="font-semibold text-ink">{k(`metrics.${name}`)}</div>
                            {hint && <div className="mt-0.5 text-xs text-ink-soft">{hint}</div>}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                            <MetricValue name={name} value={kpi.previous} currency={currency} />
                            {estimatedMark('first')}
                          </td>
                          <td
                            className={`whitespace-nowrap px-4 py-3 font-semibold ${
                              MONEY_METRICS.has(name) && kpi.current < 0 ? 'text-red-600' : 'text-ink'
                            }`}
                          >
                            <MetricValue name={name} value={kpi.current} currency={currency} />
                            {estimatedMark('second')}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <ChangeBadge name={name} kpi={kpi} k={k} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          {(estimated.first?.length > 0 || estimated.second?.length > 0) && (
            <p className="text-right text-xs font-medium text-[#B7791F]">* {k('monthsTab.estimatedNote')}</p>
          )}
          <Notes k={k} />
        </div>
      )}
    </div>
  );
}

export function GrowthReportPage({ variant = 'admin' }) {
  const t = useT();
  const { user } = useAuth();
  const [tab, setTab] = useState('period');

  if (!user) return <Navigate to="/login" replace />;

  const k = (key) => t(`dashboard.growthReport.${key}`);

  return (
    <AdminDashboardLayout variant={variant}>
      <div className="flex flex-col gap-6">
        <div className="text-right">
          <h1 className="text-xl font-bold text-ink">{k('title')}</h1>
          <p className="mt-1 max-w-3xl text-sm text-ink-soft">{k('subtitle')}</p>
        </div>

        <div className="flex gap-2 border-b border-line">
          {TABS.map(({ key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                tab === key ? 'border-primary text-primary' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              <Icon size={16} />
              {k(`tabs.${key}`)}
            </button>
          ))}
        </div>

        {tab === 'period' ? <PeriodTab k={k} /> : <MonthsTab k={k} />}
      </div>
    </AdminDashboardLayout>
  );
}
