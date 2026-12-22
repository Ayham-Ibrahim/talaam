import { CalendarClock, Eye, PenLine, Pencil, Send, SlidersHorizontal, Trash2 } from 'lucide-react';
import { TEACHER_PACKAGE_TYPE_STYLES, TEACHER_PACKAGE_STATUS_STYLES } from '@/mocks/teacherDashboard.mock';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { useT } from '@/hooks/useT';

function SeatsCell({ capacity, enrolledCount, format }) {
  if (format !== 'group') {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className={`h-3 w-3 rounded-full ${enrolledCount > 0 ? 'bg-[#34C759]' : 'bg-line'}`} />-
      </span>
    );
  }
  const isFull = enrolledCount >= capacity;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded-full ${isFull ? 'bg-[#34C759]' : 'bg-[#FF8D28]'}`} />
      {enrolledCount}/{capacity}
    </span>
  );
}

/** المسودة والمرفوضة: تعديل كامل (PackageService::updateDraft) — تعديل المرفوضة يعيدها مسودة */
function isEditable(pkg) {
  return ['draft', 'rejected'].includes(pkg.status);
}

/** أوقات الباقة الفردية المعتمدة قابلة للتعديل وحدها (PUT /packages/{id}/schedules) — لا الجماعية ولا الحملة */
function canEditTimes(pkg) {
  return pkg.session_format === 'individual' && pkg.audience !== 'campaign' && ['active', 'full', 'disabled'].includes(pkg.status);
}

/** اسم/وصف/سعر/عدد جلسات باقة معتمدة (PUT /packages/{id}/details) — لا الحملة (يديرها الأدمن) */
function canEditDetails(pkg) {
  return pkg.audience !== 'campaign' && ['active', 'full', 'disabled'].includes(pkg.status);
}

export function TeacherPackagesTable({ packages, onEdit, onView, onSubmit, onEditTimes, onEditDetails, onDelete, isSubmitting }) {
  const t = useT();
  const { data: subjects = [] } = useTaxonomyList('subjects');

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
      <table className="w-full min-w-[960px] text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.teacherPackages.package')}</th>
            <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.teacherPackages.type')}</th>
            <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.teacherPackages.subject')}</th>
            <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.teacherPackages.seats')}</th>
            <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.teacherPackages.status')}</th>
            <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.teacherPackages.price')}</th>
            <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.teacherPackages.action')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {packages.map((pkg, i) => {
            const typeStyle = TEACHER_PACKAGE_TYPE_STYLES[pkg.session_format];
            const statusStyle = TEACHER_PACKAGE_STATUS_STYLES[pkg.status] ?? TEACHER_PACKAGE_STATUS_STYLES.draft;
            const subjectName = subjects.find((s) => s.id === pkg.subject_id)?.name_ar ?? '—';
            return (
              <tr key={pkg.id} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                <td className="px-4 py-4 text-right font-semibold text-ink">
                  {/* العنوان وتلميحه في سطر واحد بمحاذاة رأسية — يلتف التلميح تحته إن طال العنوان */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{pkg.title}</span>
                    {pkg.is_trial && (
                      <span className="inline-flex shrink-0 items-center rounded-pill bg-[#EAF8EF] px-2.5 py-0.5 text-xs font-bold leading-5 text-[#34C759]">
                        {t('dashboard.addPackage.trial.badge')}
                      </span>
                    )}
                    {pkg.is_flexible && (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-pill bg-[#F1EBFF] px-2.5 py-0.5 text-xs font-bold leading-5 text-[#6D28D9]"
                        title={t('dashboard.addPackage.flexible.reviewRange').replace('{min}', pkg.sessions_count).replace('{max}', pkg.max_sessions)}
                      >
                        <SlidersHorizontal size={12} />
                        {t('dashboard.addPackage.flexible.toggleTitle')}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-4 text-center font-semibold" style={{ color: typeStyle?.color }}>
                  {typeStyle?.label}
                </td>
                <td className="px-4 py-4 text-center text-ink-soft">{subjectName}</td>
                <td className="px-4 py-4 text-center text-ink">
                  <SeatsCell capacity={pkg.capacity} enrolledCount={pkg.enrolled_count} format={pkg.session_format} />
                </td>
                <td className="px-4 py-4 text-center">
                  <span
                    className="rounded-pill px-4 py-1.5 text-xs font-bold"
                    style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}
                  >
                    {statusStyle.label}
                  </span>
                  {/* المرفوضة بعد تعديلها تعود مسودة ويبقى السبب ظاهراً حتى إعادة الإرسال */}
                  {isEditable(pkg) && pkg.rejection_reason && (
                    <div className="mx-auto mt-1 max-w-[220px] text-xs font-medium text-accent-pink">
                      {t('dashboard.teacherPackages.rejectionReason')}: {pkg.rejection_reason}
                    </div>
                  )}
                </td>
                <td className="px-4 py-4 text-center font-semibold text-ink">
                  {pkg.is_trial ? t('dashboard.addPackage.trial.free') : `${pkg.teacher_price} د.إ`}
                  {pkg.is_flexible && <span className="ms-1 text-xs font-medium text-ink-soft">{t('teacher.perSession')}</span>}
                  {pkg.pending_teacher_price != null ? (
                    <div className="mt-1 text-xs font-medium text-[#FF8D28]">
                      {pkg.pending_teacher_price} د.إ — {t('dashboard.teacherPackages.pendingPriceBadge')}
                    </div>
                  ) : (
                    pkg.price_change_rejection_reason && (
                      <div className="mt-1 text-xs font-medium text-accent-pink" title={pkg.price_change_rejection_reason}>
                        {t('dashboard.teacherPackages.priceRejectedBadge')}
                      </div>
                    )
                  )}
                </td>
                <td className="px-4 py-4 text-center">
                  <div className="flex items-center justify-center gap-3">
                    {/* المرفوضة لا تُرسل مباشرة — تعديلها يعيدها مسودة فيظهر زر الإرسال */}
                    {pkg.status === 'draft' && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => onSubmit?.(pkg)}
                        className="text-success hover:opacity-70 disabled:opacity-40"
                        aria-label={t('dashboard.teacherPackages.submitForReview')}
                        title={t('dashboard.teacherPackages.submitForReview')}
                      >
                        <Send size={18} />
                      </button>
                    )}
                    {isEditable(pkg) && (
                      <button
                        type="button"
                        onClick={() => onEdit?.(pkg)}
                        className="text-[#FF8D28] hover:opacity-70"
                        aria-label={t('dashboard.teacherPackages.edit')}
                        title={t('dashboard.teacherPackages.edit')}
                      >
                        <Pencil size={18} />
                      </button>
                    )}
                    {canEditDetails(pkg) && onEditDetails && (
                      <button
                        type="button"
                        onClick={() => onEditDetails(pkg)}
                        className="text-[#FF8D28] hover:opacity-70"
                        aria-label={t('dashboard.teacherPackages.editDetails')}
                        title={t('dashboard.teacherPackages.editDetails')}
                      >
                        <PenLine size={18} />
                      </button>
                    )}
                    {canEditTimes(pkg) && onEditTimes && (
                      <button
                        type="button"
                        onClick={() => onEditTimes(pkg)}
                        className="text-primary hover:opacity-70"
                        aria-label={t('dashboard.teacherPackages.editTimes')}
                        title={t('dashboard.teacherPackages.editTimes')}
                      >
                        <CalendarClock size={18} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onView?.(pkg)}
                      className="text-[#00C0E8] hover:opacity-70"
                      aria-label={t('dashboard.teacherPackages.view')}
                    >
                      <Eye size={18} />
                    </button>
                    {/* بلا حجوزات (can_delete) تُحذف، وعليها حجوزات تُؤرشف وتختفي — باقة الحملة يحذفها الأدمن */}
                    {pkg.audience !== 'campaign' && onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(pkg)}
                        className="text-accent-pink hover:opacity-70"
                        aria-label={t('dashboard.teacherPackages.delete')}
                        title={t('dashboard.teacherPackages.delete')}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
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
