import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { AdminDashboardLayout } from '@/components/dashboard/admin/AdminDashboardLayout';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { Pagination } from '@/components/dashboard/Pagination';
import { ReasonModal } from '@/components/dashboard/admin/ReasonModal';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { financeService } from '@/services/financeService';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';
import { formatDate } from '@/lib/formatters';
import { saveBlob } from '@/lib/download';

const DATE_INPUT_CLASS =
  'rounded-lg border border-[#E3E3E3] bg-white px-3 py-2.5 text-sm text-ink hover:border-primary/40 focus:border-primary focus:outline-none';

// الحالات التي يضبطها BookingService/SessionService فعلياً — 'active' موجودة في enum الجدول لكن لا شيء يضبطها
// 'paid' فلتر مجمّع (مؤكد + مكتمل) — BookingsExport::STATUS_GROUPS في الباك
const STATUS_OPTIONS = ['paid', 'pending_teacher_confirmation', 'pending_payment', 'confirmed', 'completed', 'cancelled', 'expired'];

// حجز بإحدى هذه الحالات لم يُدفع ثمنه فعلياً بعد (BookingPolicy/BookingService::delete
// يملكان نفس القيد الملزم فعلياً في الباك اند — هذا فقط لإخفاء الزر مبكراً عن حجز مدفوع واضح)
const PAID_STATUSES = ['confirmed', 'active', 'completed'];

/** قائمة الحجوزات المالية (المبالغ المدفوعة، صافي المعلم/الداعم، حصة المنصة) مع اشتراكات الدعم الأكاديمي — للأدمن والمحاسب بنفس العرض */
export function FinanceBookingsPage({ variant = 'admin' }) {
  const t = useT();
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  // تاريخ إنشاء الحجز (عمود "التاريخ")، والحدّان شاملان — Booking::scopeCreatedBetween
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const filters = { status, dateFrom, dateTo };
  const [page, setPage] = useState(1);
  // أي تغيير بالفلاتر يعيد للصفحة الأولى
  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const [deleteTarget, setDeleteTarget] = useState(null);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance', 'bookings', filters, page],
    queryFn: () => financeService.getBookings({ ...filters, page }),
    placeholderData: keepPreviousData,
  });

  const deleteBooking = useMutation({
    mutationFn: ({ id, reason }) => financeService.deleteBooking(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance', 'bookings'] });
      setDeleteTarget(null);
    },
  });

  const exportBookings = useMutation({
    mutationFn: () => financeService.exportBookings(filters),
    onSuccess: (blob) => saveBlob(blob, 'bookings.xlsx'),
    onError: (err) => window.alert(err?.message || t('dashboard.financeBookings.exportFailed')),
  });

  if (!user) return <Navigate to="/login" replace />;

  const bookings = data?.data ?? [];
  const totalPages = data?.lastPage ?? 1;
  const canDelete = variant === 'admin';

  return (
    <AdminDashboardLayout variant={variant}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t('dashboard.financeBookings.title')}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t('dashboard.financeBookings.subtitle')}</p>
          </div>
          <button
            type="button"
            disabled={exportBookings.isPending}
            onClick={() => exportBookings.mutate()}
            className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
          >
            <Download size={16} />
            {exportBookings.isPending ? t('dashboard.financeBookings.exporting') : t('dashboard.financeBookings.exportExcel')}
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <SmoothSelect
            className="w-full max-w-xs"
            value={status}
            onChange={updateFilter(setStatus)}
            placeholder={t('dashboard.financeBookings.allStatuses')}
            options={STATUS_OPTIONS.map((value) => ({ value, label: t(`dashboard.financeBookings.statuses.${value}`) }))}
          />
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-primary">
            {t('dashboard.financeBookings.dateFrom')}
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => updateFilter(setDateFrom)(e.target.value)}
              className={DATE_INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-primary">
            {t('dashboard.financeBookings.dateTo')}
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => updateFilter(setDateTo)(e.target.value)}
              className={DATE_INPUT_CLASS}
            />
          </label>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="py-2.5 text-sm font-medium text-ink-soft hover:text-primary"
            >
              {t('dashboard.financeBookings.clearDates')}
            </button>
          )}
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState title={t('dashboard.financeBookings.empty')} />
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
              <table className="w-full min-w-[900px] text-sm">
                <thead>
                  <tr className="border-b border-line text-right">
                    {['reference', 'student', 'teacher', 'package', 'paid', 'teacherNet', 'platform', 'status', 'created', 'paidAt'].map((col) => (
                      <th key={col} className="whitespace-nowrap px-4 py-3 font-bold text-ink">
                        {t(`dashboard.financeBookings.cols.${col}`)}
                      </th>
                    ))}
                    {canDelete && (
                      <th className="whitespace-nowrap px-4 py-3 font-bold text-ink">{t('dashboard.financeBookings.cols.actions')}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {bookings.map((b) => (
                    <tr key={`${b.kind}-${b.id}`} className="text-right">
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-ink-soft" dir="ltr">{b.reference}</td>
                      <td className="px-4 py-3">
                        {b.studentName ?? '—'}
                        {b.isFirstPayment !== null && (
                          <span
                            className={`mt-1 block w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
                              b.isFirstPayment ? 'bg-success-light text-success' : 'bg-gray-100 text-ink-soft'
                            }`}
                          >
                            {t(`dashboard.financeBookings.${b.isFirstPayment ? 'firstPaymentBadge' : 'returningPayerBadge'}`)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">{b.providerName ?? '—'}</td>
                      <td className="min-w-[180px] px-4 py-3 text-ink-soft">
                        {b.packageTitle ?? '—'}
                        {/* سطر مستقل تحت اسم الباقة — كشارة "أول دفعة" تحت اسم الطالب */}
                        {b.isExtension && (
                          <span className="mt-1 flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            {b.parentReference ? t('dashboard.financeBookings.extensionOf') : t('dashboard.financeBookings.extensionBadge')}
                            {b.parentReference && (
                              <span dir="ltr" className="font-mono text-[11px] tracking-tight text-amber-800">
                                {b.parentReference}
                              </span>
                            )}
                          </span>
                        )}
                        {b.kind === 'support' && (
                          <span className="ms-2 inline-block whitespace-nowrap rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                            {t('dashboard.financeBookings.academicSupportBadge')}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-price">{Number(b.amountPaid ?? 0).toLocaleString('en-US')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink">{Number(b.providerAmount ?? 0).toLocaleString('en-US')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-success">{Number(b.platformAmount ?? 0).toLocaleString('en-US')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {t(`dashboard.financeBookings.statuses.${b.status}`)}
                        {/* حجز أنشأه الأدمن مؤكَّداً بلا دفع عبر الموقع — "مؤكد" هنا لا يعني أن المبلغ حُصّل إلكترونياً */}
                        {b.isManual && (
                          <span className="ms-2 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                            {t('dashboard.financeBookings.manualBadge')}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDate(b.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{b.confirmedAt ? formatDate(b.confirmedAt) : '—'}</td>
                      {canDelete && (
                        <td className="px-4 py-3">
                          {b.kind === 'booking' && !PAID_STATUSES.includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(b.id)}
                              className="rounded-lg border border-accent-pink px-3 py-1.5 text-xs font-medium text-accent-pink transition-colors hover:bg-accent-pink/5"
                            >
                              {t('dashboard.financeBookings.deleteAction')}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-center">
              <Pagination page={Math.min(page, totalPages)} totalPages={totalPages} onChange={setPage} />
            </div>
          </>
        )}
      </div>

      {deleteTarget && (
        <ReasonModal
          titleKey="deleteBookingTitle"
          isPending={deleteBooking.isPending}
          error={deleteBooking.isError ? deleteBooking.error : null}
          onConfirm={(reason) => deleteBooking.mutate({ id: deleteTarget, reason })}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </AdminDashboardLayout>
  );
}
