import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAdminVisitorAnalytics } from '@/hooks/useAdminVisitorAnalytics';
import { formatLatinNumber as formatNumber } from '@/lib/formatters';
import { useT } from '@/hooks/useT';

/** إحصائيات الزوار — مصدرها GA4 Data API عبر الباك (VisitorAnalyticsController)، مخزَّنة مؤقتاً ساعة بالسيرفر. */
const DAY_OPTIONS = [7, 30, 90];
const BAR_COLOR = '#2F80ED';

function SummaryCard({ label, value }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-[#F2F2F7] bg-white p-4 text-right shadow-card">
      <span className="text-sm font-bold text-ink-soft">{label}</span>
      <div className="text-2xl font-bold text-ink">
        <bdi dir="ltr">{formatNumber(value)}</bdi>
      </div>
    </div>
  );
}

function CardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-24 rounded-2xl" />
      ))}
    </div>
  );
}

/** عدد زوار كل يوم — أعمدة بسيطة، بتسمية كل خامس عمود تقريباً كي لا تزدحم بـ90 يوماً */
function TrendChart({ trend, dataKey, label }) {
  const values = trend.map((row) => row[dataKey]);
  const max = Math.max(1, ...values);
  const labelEvery = Math.max(1, Math.ceil(trend.length / 8));

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <div className="text-right text-sm font-bold text-ink">{label}</div>
      <div className="flex h-32 gap-1" dir="ltr">
        {trend.map((row) => (
          <div
            key={row.date}
            className="group flex h-full flex-1 flex-col justify-end"
            title={`${row.date}: ${formatNumber(row[dataKey])}`}
          >
            <div
              className="w-full rounded-t-md transition-opacity group-hover:opacity-80"
              style={{ height: `${Math.max(2, (row[dataKey] / max) * 100)}%`, background: BAR_COLOR }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-1 text-[10px] text-ink-soft" dir="ltr">
        {trend.map((row, i) => (
          <span key={row.date} className="flex-1 text-center">
            {i % labelEvery === 0 ? row.date.slice(5) : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

/** قائمة تفصيلية بشريط نسبة مقابل أعلى قيمة — تُستخدم لمصادر الزيارة وأكثر الصفحات والأجهزة */
function BreakdownList({ title, rows, valueKey, renderLabel, emptyLabel }) {
  const max = Math.max(1, ...rows.map((row) => row[valueKey]));

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <div className="text-right text-sm font-bold text-ink">{title}</div>
      {rows.length === 0 ? (
        <span className="text-xs text-ink-soft">{emptyLabel}</span>
      ) : (
        <div className="flex flex-col gap-2.5">
          {rows.map((row, i) => (
            <div key={i} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <bdi dir="ltr" className="font-semibold text-ink">
                  {formatNumber(row[valueKey])}
                </bdi>
                <span className="truncate text-ink-soft" title={renderLabel(row)}>
                  {renderLabel(row)}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-line/40">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(row[valueKey] / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** قمع التحويل: كل خطوة بعرض نسبي لأعلى خطوة، ونسبة التحويل من الخطوة السابقة */
function FunnelChart({ steps, title, labelFor }) {
  const max = Math.max(1, ...steps.map((step) => step.count));

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-card">
      <div className="text-right text-sm font-bold text-ink">{title}</div>
      <div className="flex flex-col gap-3">
        {steps.map((step, i) => {
          const prevCount = i > 0 ? steps[i - 1].count : null;
          const conversionPct = prevCount ? Math.round((step.count / prevCount) * 100) : null;
          return (
            <div key={step.event} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">{labelFor(step.event)}</span>
                <span className="flex items-center gap-2">
                  {conversionPct !== null && <span className="text-ink-soft">{conversionPct}%</span>}
                  <bdi dir="ltr" className="font-bold text-ink">
                    {formatNumber(step.count)}
                  </bdi>
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-line/40">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.max(step.count ? 4 : 0, (step.count / max) * 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VisitorAnalyticsPage() {
  const t = useT();
  const { user } = useAuth();
  const [days, setDays] = useState(30);

  if (!user) return <Navigate to="/login" replace />;

  const k = (key) => t(`dashboard.visitorAnalytics.${key}`);

  const { data, isLoading, isError, refetch } = useAdminVisitorAnalytics(days);
  const summary = data?.summary ?? { today: 0, last7Days: 0, totalPeriod: 0 };
  const trend = data?.trend ?? [];
  const trafficSources = data?.trafficSources ?? [];
  const topPages = data?.topPages ?? [];
  const devices = data?.devices ?? [];
  const funnel = data?.funnel ?? [];
  const userRoles = data?.userRoles ?? [];
  const newVsReturning = data?.newVsReturning ?? [];
  const countries = data?.countries ?? [];

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="text-right">
          <h1 className="text-xl font-bold text-ink">{k('title')}</h1>
          <p className="mt-1 max-w-3xl text-sm text-ink-soft">{k('subtitle')}</p>
        </div>

        <div className="flex gap-2">
          {DAY_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setDays(option)}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                days === option
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-white text-ink-soft hover:bg-line/30'
              }`}
            >
              {k(`days.${option}`)}
            </button>
          ))}
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <CardsSkeleton />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SummaryCard label={k('summary.today')} value={summary.today} />
              <SummaryCard label={k('summary.last7Days')} value={summary.last7Days} />
              <SummaryCard label={k('summary.totalPeriod')} value={summary.totalPeriod} />
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <TrendChart trend={trend} dataKey="visitors" label={k('trendVisitors')} />
              <TrendChart trend={trend} dataKey="pageViews" label={k('trendPageViews')} />
            </div>

            <FunnelChart
              steps={funnel}
              title={k('funnelTitle')}
              labelFor={(event) => t(`dashboard.visitorAnalytics.funnel.${event}`) ?? event}
            />

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <BreakdownList
                title={k('trafficSourcesTitle')}
                rows={trafficSources}
                valueKey="sessions"
                renderLabel={(row) => t(`dashboard.visitorAnalytics.sources.${row.source}`) ?? row.source}
                emptyLabel={k('noData')}
              />
              <BreakdownList
                title={k('topPagesTitle')}
                rows={topPages}
                valueKey="views"
                renderLabel={(row) => row.path}
                emptyLabel={k('noData')}
              />
              <BreakdownList
                title={k('devicesTitle')}
                rows={devices}
                valueKey="visitors"
                renderLabel={(row) => t(`dashboard.visitorAnalytics.devices.${row.device}`) ?? row.device}
                emptyLabel={k('noData')}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <BreakdownList
                title={k('userRolesTitle')}
                rows={userRoles}
                valueKey="visitors"
                renderLabel={(row) => t(`dashboard.visitorAnalytics.userRole.${row.role}`) ?? row.role}
                emptyLabel={k('noData')}
              />
              <BreakdownList
                title={k('newVsReturningTitle')}
                rows={newVsReturning}
                valueKey="visitors"
                renderLabel={(row) => t(`dashboard.visitorAnalytics.newVsReturning.${row.type}`) ?? row.type}
                emptyLabel={k('noData')}
              />
              <BreakdownList
                title={k('countriesTitle')}
                rows={countries}
                valueKey="visitors"
                renderLabel={(row) => row.country}
                emptyLabel={k('noData')}
              />
            </div>
          </>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
