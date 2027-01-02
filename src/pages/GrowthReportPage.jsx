import { useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Calendar, Columns2, Download, Minus, RefreshCw, TrendingUp } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { AdminTeachersTable } from '@/components/dashboard/admin/AdminTeachersTable';
import { TeacherExtractionDrawer } from '@/components/dashboard/admin/TeacherExtractionDrawer';
import { Pagination } from '@/components/dashboard/Pagination';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAdminTeachers } from '@/hooks/useAdmin';
import {
  useExportGrowthReport,
  useGrowthMonths,
  useGrowthReport,
  useGrowthReportStudents,
  useRefreshGrowthReport,
} from '@/hooks/useReports';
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

/** اختصارات تاريخ جاهزة لحقلَي من/إلى — محسوبة ديناميكياً بالنسبة لليوم الحالي (مش تواريخ ثابتة
 * بالكود)، كي "الشهر الماضي" مثلاً يصير فعلاً الشهر السابق للحظة الفتح دائماً */
function quickRangeOptions(k) {
  const now = new Date();
  const toISO = (d) => d.toLocaleDateString('en-CA');
  const addDays = (d, n) => {
    const r = new Date(d);
    r.setDate(r.getDate() + n);
    return r;
  };
  const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const startOfQuarter = (d) => new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
  const endOfQuarter = (d) => new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 0);

  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastQuarterDate = addDays(startOfQuarter(now), -1);

  return [
    { value: 'today', label: k('quickRangeToday'), from: toISO(now), to: toISO(now) },
    { value: 'yesterday', label: k('quickRangeYesterday'), from: toISO(addDays(now, -1)), to: toISO(addDays(now, -1)) },
    { value: 'last7', label: k('quickRangeLast7Days'), from: toISO(addDays(now, -6)), to: toISO(now) },
    { value: 'last30', label: k('quickRangeLast30Days'), from: toISO(addDays(now, -29)), to: toISO(now) },
    { value: 'thisMonth', label: k('quickRangeThisMonth'), from: toISO(startOfMonth(now)), to: toISO(now) },
    {
      value: 'lastMonth',
      label: k('quickRangeLastMonth'),
      from: toISO(startOfMonth(lastMonthDate)),
      to: toISO(endOfMonth(lastMonthDate)),
    },
    { value: 'thisQuarter', label: k('quickRangeThisQuarter'), from: toISO(startOfQuarter(now)), to: toISO(now) },
    {
      value: 'lastQuarter',
      label: k('quickRangeLastQuarter'),
      from: toISO(startOfQuarter(lastQuarterDate)),
      to: toISO(endOfQuarter(lastQuarterDate)),
    },
    { value: 'thisYear', label: k('quickRangeThisYear'), from: toISO(new Date(now.getFullYear(), 0, 1)), to: toISO(now) },
  ];
}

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

/** عنصر توزيع (منهج/مادة/صف) إلى تسمية معروضة — الصف رقم بلا اسم، والباقي عنده name جاهز من الباك */
function breakdownLabel(item, type, k) {
  if (type === 'grades') {
    return item.grade === null ? k('breakdowns.unspecified') : `${k('breakdowns.gradeLabel')} ${formatNumber(item.grade)}`;
  }
  return item.name || k('breakdowns.unspecified');
}

const BREAKDOWN_TOP_N = 8;

/** اسم فلتر الباك الموافق لنوع التوزيع — نفس الاسم لكل من /admin/teachers و /reports/growth/students */
const DRILLDOWN_PARAM_BY_TYPE = { curricula: 'curriculum_id', subjects: 'subject_id', grades: 'grade' };

/** فلاتر "إدارة المعلمين" الموافقة لعنصر توزيع معيّن — null لو العنصر "غير محدَّد" (بلا id/صف فعلي، ما في معلم فعلياً بهالحالة) */
function teacherDrilldownFilters(item, type, period) {
  const param = DRILLDOWN_PARAM_BY_TYPE[type];
  const value = type === 'grades' ? item.grade : item.id;
  if (value === null || value === undefined) return null;

  return { [param]: String(value), joined_from: period?.from, joined_to: period?.to };
}

/** فلاتر درج لائحة الطلاب الموافقة لعنصر توزيع معيّن — منهج/صف "غير محدَّد" فعلي عند الطلاب فبيتحول لـ'none'
 * (الباك بيدعمها بـwhereNull)، أما المادة فما إلها "غير محدَّد" بهالتوزيع أصلاً (مُشتقة من أول حجز/اشتراك فقط) */
function studentDrilldownFilters(item, type, period) {
  const param = DRILLDOWN_PARAM_BY_TYPE[type];
  const value = type === 'grades' ? item.grade : item.id;
  if (value === null || value === undefined) {
    if (type === 'subjects') return null;
    return { [param]: 'none', joined_from: period?.from, joined_to: period?.to };
  }

  return { [param]: String(value), joined_from: period?.from, joined_to: period?.to };
}

/** قائمة مرتّبة بأعمدة نسبية صغيرة — أعلى BREAKDOWN_TOP_N عنصر فقط كي لا تطول القائمة لمئات المواد.
 * كل سطر (معلمين أو طلاب) بيفتح درج فيه لائحة هنن العنصر مباشرة (بلا تنقّل/رابط). */
function BreakdownCard({ title, items, type, group, period, k, onDrilldown }) {
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const shown = sorted.slice(0, BREAKDOWN_TOP_N);
  const max = Math.max(1, ...shown.map((i) => i.count));
  const hiddenCount = sorted.length - shown.length;

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#F2F2F7] bg-white p-4 text-right shadow-card">
      <span className="text-sm font-bold text-[#2D2D2D]">{title}</span>
      {shown.length === 0 ? (
        <span className="text-xs text-ink-soft">{k('breakdowns.empty')}</span>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((item, i) => {
            const filters =
              group === 'teachers' ? teacherDrilldownFilters(item, type, period) : studentDrilldownFilters(item, type, period);
            const label = breakdownLabel(item, type, k);
            const hasSessionSplit = typeof item.withSessions === 'number';
            const row = (
              <>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-medium ${filters ? 'text-primary underline' : 'text-ink'}`}>{label}</span>
                  <bdi dir="ltr" className="shrink-0 font-bold text-ink">
                    {formatNumber(item.count)}
                  </bdi>
                </div>
                <div className="h-1.5 w-full rounded-full bg-line/40">
                  <div className="h-1.5 rounded-full bg-primary" style={{ width: `${(item.count / max) * 100}%` }} />
                </div>
              </>
            );

            return (
              <li key={item.id ?? item.grade ?? i} className="flex flex-col gap-1">
                {filters ? (
                  <button
                    type="button"
                    onClick={() => onDrilldown(group, filters, `${title}: ${label}`)}
                    className="flex flex-col gap-1 text-right hover:opacity-80"
                  >
                    {row}
                  </button>
                ) : (
                  row
                )}

                {hasSessionSplit && (
                  <div className="flex items-center justify-end gap-3 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        onDrilldown(
                          group,
                          { ...filters, has_sessions: 'yes', sessions_from: period?.from, sessions_to: period?.to },
                          `${label} — ${k('breakdowns.withSessions')}`,
                        )
                      }
                      className="text-success underline hover:opacity-80"
                    >
                      {k('breakdowns.withSessions')} ({formatNumber(item.withSessions)})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDrilldown(
                          group,
                          { ...filters, has_sessions: 'no', sessions_from: period?.from, sessions_to: period?.to },
                          `${label} — ${k('breakdowns.withoutSessions')}`,
                        )
                      }
                      className="text-ink-soft underline hover:opacity-80"
                    >
                      {k('breakdowns.withoutSessions')} ({formatNumber(item.withoutSessions)})
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {hiddenCount > 0 && <span className="text-[11px] text-ink-soft">+{formatNumber(hiddenCount)}</span>}
    </div>
  );
}

/** عدد كل المعلمين (مش بس الجدد) يلي عندن/ما عندن حصة مجدوَلة ضمن الفترة — كل قيمة بتفتح درج فيه
 * لائحتهم، بنفس فلتر has_sessions+sessions_from/to المستخدم بالباك اند، فالعدد هون يطابق العدد بالدرج تماماً */
function SessionActivityCard({ items, period, k, onDrilldown }) {
  const byKey = Object.fromEntries((items ?? []).map((i) => [i.key, i.count]));
  const max = Math.max(1, byKey.with_sessions ?? 0, byKey.without_sessions ?? 0);

  const rows = [
    { key: 'with_sessions', value: 'yes', label: k('breakdowns.withSessions') },
    { key: 'without_sessions', value: 'no', label: k('breakdowns.withoutSessions') },
  ];

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#F2F2F7] bg-white p-4 text-right shadow-card">
      <span className="text-sm font-bold text-[#2D2D2D]">{k('breakdowns.sessionActivity')}</span>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => {
          const count = byKey[row.key] ?? 0;
          const filters = { has_sessions: row.value, sessions_from: period?.from, sessions_to: period?.to };

          return (
            <li key={row.key} className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => onDrilldown('teachers', filters, row.label)}
                className="flex flex-col gap-1 text-right hover:opacity-80"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-primary underline">{row.label}</span>
                  <bdi dir="ltr" className="shrink-0 font-bold text-ink">
                    {formatNumber(count)}
                  </bdi>
                </div>
                <div className="h-1.5 w-full rounded-full bg-line/40">
                  <div className="h-1.5 rounded-full bg-primary" style={{ width: `${(count / max) * 100}%` }} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** تفصيل المعلمين/الطلاب الجدد حسب المنهج والمادة والصف — وصفي بحت، بلا مقارنة بالفترة السابقة */
function BreakdownsSection({ breakdowns, period, k, onDrilldown }) {
  if (!breakdowns) return null;

  return (
    <section id="growth-breakdowns" className="flex flex-col gap-3 scroll-mt-4">
      <div className="flex flex-wrap items-start justify-between gap-3 text-right">
        <div>
          <h2 className="text-base font-bold text-ink">{k('breakdowns.title')}</h2>
          <p className="mt-0.5 text-xs text-ink-soft">{k('breakdowns.studentSubjectsHint')}</p>
          <p className="mt-0.5 text-xs text-ink-soft">{k('breakdowns.teachersClickHint')}</p>
        </div>
        <TeacherExtractionDrawer />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[
          ['teachers', 'teachersTitle'],
          ['students', 'studentsTitle'],
        ].map(([group, titleKey]) => (
          <div key={group} className="flex flex-col gap-3">
            <h3 className="text-right text-sm font-bold text-ink-soft">{k(`breakdowns.${titleKey}`)}</h3>
            <BreakdownCard
              title={k('breakdowns.curricula')}
              items={breakdowns[group].curricula}
              type="curricula"
              group={group}
              period={period}
              k={k}
              onDrilldown={onDrilldown}
            />
            <BreakdownCard
              title={k('breakdowns.subjects')}
              items={breakdowns[group].subjects}
              type="subjects"
              group={group}
              period={period}
              k={k}
              onDrilldown={onDrilldown}
            />
            <BreakdownCard
              title={k('breakdowns.grades')}
              items={breakdowns[group].grades}
              type="grades"
              group={group}
              period={period}
              k={k}
              onDrilldown={onDrilldown}
            />
            {group === 'teachers' && (
              <SessionActivityCard
                items={breakdowns.teachers.sessionActivity}
                period={period}
                k={k}
                onDrilldown={onDrilldown}
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/** درج جانبي يعرض لائحة المعلمين المطابقين لفلتر توزيع معيّن — بلا أي تنقّل/رابط خارجي، فما
 * في احتمال فقدان الفلتر بمشكلة جلسة/تبويب جديد (راجع ملاحظة sessionStorage أعلاه تاريخياً) */
function TeacherDrilldownDrawer({ open, onClose, title, filters }) {
  const t = useT();
  const [page, setPage] = useState(1);
  // فلتر جديد (سطر تاني بنفس الدرج) لازم يرجّع أول صفحة — وإلا ضل عالصفحة يلي كان فاتحها آخر مرة
  useEffect(() => {
    setPage(1);
  }, [filters]);
  const queryFilters = filters ? { ...filters, page, per_page: 10 } : null;
  const { data, isLoading, isError, refetch } = useAdminTeachers(queryFilters ?? {}, { enabled: open && !!filters });

  const teachers = data?.data ?? [];
  const totalPages = data?.lastPage ?? 1;
  const currentPage = data?.currentPage ?? page;

  return (
    <Drawer open={open} onClose={onClose} title={title ?? ''} size="lg">
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-2xl" />
          ))}
        </div>
      ) : teachers.length === 0 ? (
        <EmptyState title={t('dashboard.adminTeachers.empty')} />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-right text-sm font-medium text-ink-soft">
            {t('dashboard.adminTeachers.resultsCount').replace('{count}', data?.total ?? 0)}
          </p>
          <AdminTeachersTable teachers={teachers} />
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={(p) => {
              setPage(p);
            }}
          />
        </div>
      )}
    </Drawer>
  );
}

/** جدول قراءة فقط للطلاب ضمن الدرج — ما في صفحة إدارة طلاب بفلاتر مشابهة بعد فما في جدول جاهز نعيد استخدامه متل AdminTeachersTable */
function StudentsDrilldownTable({ students, k }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[520px] text-right text-xs">
        <thead className="bg-line/20">
          <tr>
            <th className="p-2.5 font-semibold text-ink-soft">{k('breakdowns.studentColumnName')}</th>
            <th className="p-2.5 font-semibold text-ink-soft">{k('breakdowns.studentColumnContact')}</th>
            <th className="p-2.5 font-semibold text-ink-soft">{k('breakdowns.studentColumnCurriculum')}</th>
            <th className="p-2.5 font-semibold text-ink-soft">{k('breakdowns.studentColumnGrade')}</th>
            <th className="p-2.5 font-semibold text-ink-soft">{k('breakdowns.studentColumnRegisteredAt')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {students.map((s) => (
            <tr key={s.id}>
              <td className="p-2.5 font-medium text-ink">{s.name || '—'}</td>
              <td className="p-2.5 text-ink-soft">
                <div className="flex flex-col gap-0.5">
                  <bdi dir="ltr">{s.email || '—'}</bdi>
                  {s.phone && <bdi dir="ltr">{s.phone}</bdi>}
                </div>
              </td>
              <td className="p-2.5 text-ink-soft">{s.curriculum || k('breakdowns.studentNoCurriculum')}</td>
              <td className="p-2.5 text-ink-soft">
                <bdi dir="ltr">{s.grade ? formatNumber(s.grade) : k('breakdowns.studentNoGrade')}</bdi>
              </td>
              <td className="p-2.5 text-ink-soft">
                <bdi dir="ltr">{s.registeredAt || '—'}</bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** درج جانبي يعرض لائحة الطلاب المطابقين لفلتر توزيع معيّن — نفس مبدأ TeacherDrilldownDrawer تماماً
 * (بلا تنقّل/رابط)، بس على GET /reports/growth/students بدل /admin/teachers */
function StudentDrilldownDrawer({ open, onClose, title, filters, k }) {
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [filters]);
  const queryFilters = filters ? { ...filters, page, per_page: 10 } : null;
  const { data, isLoading, isError, refetch } = useGrowthReportStudents(queryFilters ?? {}, { enabled: open && !!filters });

  const students = data?.data ?? [];
  const totalPages = data?.lastPage ?? 1;
  const currentPage = data?.currentPage ?? page;

  return (
    <Drawer open={open} onClose={onClose} title={title ?? ''} size="lg">
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-2xl" />
          ))}
        </div>
      ) : students.length === 0 ? (
        <EmptyState title={k('breakdowns.studentsEmpty')} />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-right text-sm font-medium text-ink-soft">
            {k('breakdowns.studentsResultsCount').replace('{count}', formatNumber(data?.total ?? 0))}
          </p>
          <StudentsDrilldownTable students={students} k={k} />
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onChange={(p) => {
              setPage(p);
            }}
          />
        </div>
      )}
    </Drawer>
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
  // from/to بارامترات URL كي يبقى نفس الاختيار عند الريفرش أو مشاركة الرابط — نفس مبدأ TeacherExtractionDrawer
  const [searchParams, setSearchParams] = useSearchParams();
  const appliedFrom = searchParams.get('from') ?? '';
  const appliedTo = searchParams.get('to') ?? '';
  const [from, setFrom] = useState(appliedFrom);
  const [to, setTo] = useState(appliedTo);
  const [quickRange, setQuickRange] = useState('');
  const [drilldown, setDrilldown] = useState(null); // { group, filters, title } | null

  const applied = { from: appliedFrom || undefined, to: appliedTo || undefined };
  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useGrowthReport(applied);
  const refresh = useRefreshGrowthReport();

  const kpis = data?.kpis ?? {};
  const trend = data?.trend ?? [];
  const currency = data?.currency;
  const groups = GROUP_ORDER.filter((g) => kpis[g]);
  const series = TREND_SERIES.filter((s) => trend.length && s.key in trend[0]);
  const estimatedMonths = data?.estimatedSalaryMonths?.current ?? [];
  const today = new Date().toLocaleDateString('en-CA');

  // وصول برابط #growth-breakdowns (مثلاً من زر "إدارة المعلمين") — القسم ما بينعرض إلا بعد ما توصل
  // breakdowns، فلازم ننتظرها قبل ما نمرّر لها
  useEffect(() => {
    if (!isLoading && data?.breakdowns && window.location.hash === '#growth-breakdowns') {
      document.getElementById('growth-breakdowns')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isLoading, data?.breakdowns]);

  const handleRefresh = () =>
    refresh.mutate(applied, { onError: (err) => window.alert(err?.message || k('refreshFailed')) });

  const applyFilters = () =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (from) next.set('from', from);
        else next.delete('from');
        if (to) next.set('to', to);
        else next.delete('to');
        return next;
      },
      { replace: true },
    );
  const resetFilters = () => {
    setFrom('');
    setTo('');
    setQuickRange('');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('from');
        next.delete('to');
        return next;
      },
      { replace: true },
    );
  };

  // اختيار اختصار بيعبّي from/to بس — ما بيطبّق لحاله، ضل إلك زر "تطبيق" متل ما هو.
  // quickRange محفوظ لحاله بس لإظهار الخيار المختار بالقائمة (مش جزء من الفلتر الفعلي المطبَّق)
  const handleQuickRange = (value) => {
    const range = quickRangeOptions(k).find((r) => r.value === value);
    if (range) {
      setFrom(range.from);
      setTo(range.to);
      setQuickRange(value);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-card">
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('quickRangeLabel')}</span>
          <SmoothSelect
            className="min-w-[160px]"
            value={quickRange}
            onChange={(v) => v && handleQuickRange(v)}
            placeholder={k('quickRangePlaceholder')}
            options={quickRangeOptions(k).map(({ value, label }) => ({ value, label }))}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('fromLabel')}</span>
          <input
            type="date"
            value={from}
            max={today}
            onChange={(e) => {
              setFrom(e.target.value);
              setQuickRange('');
            }}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('toLabel')}</span>
          <input
            type="date"
            value={to}
            max={today}
            onChange={(e) => {
              setTo(e.target.value);
              setQuickRange('');
            }}
            className={inputClass}
          />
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

          <BreakdownsSection
            breakdowns={data?.breakdowns}
            period={data?.period}
            k={k}
            onDrilldown={(group, filters, title) => setDrilldown({ group, filters, title })}
          />

          <TeacherDrilldownDrawer
            open={drilldown?.group === 'teachers'}
            onClose={() => setDrilldown(null)}
            title={drilldown?.title}
            filters={drilldown?.filters}
          />

          <StudentDrilldownDrawer
            open={drilldown?.group === 'students'}
            onClose={() => setDrilldown(null)}
            title={drilldown?.title}
            filters={drilldown?.filters}
            k={k}
          />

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
