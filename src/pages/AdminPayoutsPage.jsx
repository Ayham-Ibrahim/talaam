import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { GraduationCap, Plus, UserCog, Users } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { GeneratePayoutsModal } from '@/components/dashboard/admin/GeneratePayoutsModal';
import { TeacherPayoutsTab } from '@/components/dashboard/admin/payouts/TeacherPayoutsTab';
import { SupporterPayoutsTab } from '@/components/dashboard/admin/payouts/SupporterPayoutsTab';
import { PayoutFilters } from '@/components/dashboard/admin/payouts/PayoutFilters';
import { PayrollPage } from '@/pages/PayrollPage';
import { useAuth } from '@/hooks/useAuth';
import { useExportPayouts } from '@/hooks/useAdminPayouts';
import { useExportAllPayouts, useExportSupporterPayouts, useMarkAllPayoutsPaid } from '@/hooks/useSupporterPayouts';
import { useExportPayroll } from '@/hooks/useEmployees';
import { saveBlob } from '@/lib/download';
import { useT } from '@/hooks/useT';

const TABS = [
  { key: 'teachers', icon: Users },
  { key: 'supporters', icon: GraduationCap },
  { key: 'employees', icon: UserCog },
];

/**
 * المستحقات المالية بثلاثة تبويبات: المعلمون والمراكز، والدعم الأكاديمي، ورواتب الموظفين — بفلاتر واحدة
 * مشتركة (الحالة والشهر) تبقى عند التنقل بين التبويبات، وتصدير Excel للتبويب المفتوح. زر التوليد الموحّد
 * يولّد للثلاثة معاً (GeneratePayoutsModal). التبويب في ?tab= كي يبقى بعد التحديث. variant='accountant'
 * نفس الصفحة للمحاسب بكامل صلاحياتها.
 */
export function AdminPayoutsPage({ variant = 'admin' }) {
  const t = useT();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [status, setStatus] = useState('');
  // YYYY-MM — فارغ: كل الأشهر
  const [month, setMonth] = useState('');

  const exportTeachers = useExportPayouts();
  const exportSupporters = useExportSupporterPayouts();
  const exportPayroll = useExportPayroll();
  const exportAll = useExportAllPayouts();
  const markAllPaid = useMarkAllPayoutsPaid();
  // 'tab' أو 'all' أثناء الطلب — لإظهار حالة التحميل على الزر المضغوط وحده
  const [markingScope, setMarkingScope] = useState(null);

  const activeTab = TABS.some((tab) => tab.key === searchParams.get('tab')) ? searchParams.get('tab') : 'teachers';
  const exportMutation = { teachers: exportTeachers, supporters: exportSupporters, employees: exportPayroll }[activeTab];

  const filters = { status: status || undefined, month: month || undefined };

  const download = async (mutation, fileName) => {
    try {
      saveBlob(await mutation.mutateAsync(filters), fileName);
    } catch (err) {
      window.alert(err?.message || t('dashboard.adminPayouts.exportFailed'));
    }
  };

  const handleExport = () =>
    download(
      exportMutation,
      { teachers: 'payouts.xlsx', supporters: 'supporter-payouts.xlsx', employees: `payroll-${month || 'all'}.xlsx` }[activeTab],
    );

  const handleMarkPaid = async (which) => {
    const period = month ? t('dashboard.adminPayouts.monthPeriod').replace('{month}', month) : t('dashboard.adminPayouts.allMonths');
    const message =
      which === 'all'
        ? t('dashboard.adminPayouts.confirmMarkAllPaid').replace('{period}', period)
        : t('dashboard.adminPayouts.confirmMarkTabPaid')
            .replace('{tab}', t(`dashboard.adminPayouts.tabs.${activeTab}`))
            .replace('{period}', period);
    if (!window.confirm(message)) return;

    setMarkingScope(which);
    try {
      const res = await markAllPaid.mutateAsync({ scope: which === 'all' ? 'all' : activeTab, month: month || undefined });
      window.alert(res.message);
    } catch (err) {
      window.alert(err?.message || t('dashboard.adminPayouts.markPaidFailed'));
    } finally {
      setMarkingScope(null);
    }
  };

  if (!user) return <Navigate to="/login" replace />;

  return (
    <AdminDashboardLayout variant={variant}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t('dashboard.adminPayouts.title')}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t('dashboard.adminPayouts.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowGenerateModal(true)}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <Plus size={16} />
            {t('dashboard.adminPayouts.generate')}
          </button>
        </div>

        <PayoutFilters
          status={status}
          onStatusChange={setStatus}
          month={month}
          onMonthChange={setMonth}
          onExport={handleExport}
          isExporting={exportMutation.isPending}
          onExportAll={() => download(exportAll, `finance-payouts${month ? `-${month}` : ''}.xlsx`)}
          isExportingAll={exportAll.isPending}
          onMarkTabPaid={() => handleMarkPaid('tab')}
          onMarkAllPaid={() => handleMarkPaid('all')}
          markingScope={markingScope}
        />

        <div className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line" role="tablist">
          {TABS.map(({ key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setSearchParams(key === 'teachers' ? {} : { tab: key }, { replace: true })}
              className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === key ? 'border-primary text-primary' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              <Icon size={16} />
              {t(`dashboard.adminPayouts.tabs.${key}`)}
            </button>
          ))}
        </div>

        {activeTab === 'teachers' && <TeacherPayoutsTab status={status} month={month} />}
        {activeTab === 'supporters' && <SupporterPayoutsTab status={status} month={month} />}
        {activeTab === 'employees' && <PayrollPage variant={variant} embedded filters={{ status, month }} />}
      </div>

      {showGenerateModal && <GeneratePayoutsModal initialMonth={month} onClose={() => setShowGenerateModal(false)} />}
    </AdminDashboardLayout>
  );
}
