import { ArrowUpCircle, CheckCircle2, Eye, MessagesSquare } from 'lucide-react';
import { ComplaintStatusBadge } from './ComplaintStatusBadge';
import { RESOLUTION_TYPE_LABELS } from '@/mocks/adminComplaints.mock';
import { formatDate } from '@/lib/formatters';
import { useT } from '@/hooks/useT';

/** شكوى زائر غير مسجَّل (ComplaintService::fileGuest) — لا اسم له، فرقم هاتفه هو الهوية الوحيدة المعروضة */
function GuestBadge({ phone }) {
  const t = useT();
  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      <span className="rounded-full bg-[#EDF0F5] px-2 py-0.5 text-xs font-semibold text-[#4B6898]">
        {t('dashboard.adminComplaints.guestBadge')}
      </span>
      <span dir="ltr" className="text-xs font-normal text-ink-soft">{phone}</span>
    </span>
  );
}

export function ComplaintsTable({ complaints, onResolve, onEscalate, onView, onViewConversation, isActing }) {
  const t = useT();

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
      <table className="w-full min-w-[980px] text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colStudent')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colTeacher')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colSubject')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colMessage')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colDate')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colStatus')}</th>
            <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminComplaints.colActions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {complaints.map((c, i) => (
            <tr key={c.id} className={i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
              <td className="px-4 py-4 text-right font-semibold text-ink">
                {c.studentName || (c.guestPhone && <GuestBadge phone={c.guestPhone} />)}
              </td>
              <td className="px-4 py-4 text-right text-ink-soft">{c.teacherName}</td>
              <td className="px-4 py-4 text-right text-ink-soft">{c.subjectName}</td>
              <td className="max-w-[260px] px-4 py-4 text-right text-ink-soft">
                <span className="line-clamp-2">{c.message || '—'}</span>
              </td>
              <td className="px-4 py-4 text-right text-ink-soft">{formatDate(c.createdAt)}</td>
              <td className="px-4 py-4 text-right">
                <ComplaintStatusBadge status={c.status} />
                {c.status === 'resolved' && c.resolutionType && (
                  <div className="mt-1 text-xs text-ink-soft">
                    {t('dashboard.adminComplaints.resolvedAs')} {RESOLUTION_TYPE_LABELS[c.resolutionType]}
                  </div>
                )}
              </td>
              <td className="px-4 py-4 text-right">
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => onView(c)}
                    title={t('dashboard.adminComplaints.viewDetails')}
                    className="flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:opacity-70"
                  >
                    <Eye size={16} />
                  </button>
                  {/* اطلاع الأدمن على المحادثة حصراً من شكوى مرتبطة بها (إبلاغ من داخلها) */}
                  {c.conversation_id && onViewConversation && (
                    <button
                      type="button"
                      onClick={() => onViewConversation(c)}
                      title={t('chat.admin.viewConversation')}
                      className="flex items-center gap-1.5 text-sm font-medium text-primary hover:opacity-70"
                    >
                      <MessagesSquare size={16} />
                    </button>
                  )}
                  {c.status !== 'resolved' && (
                    <>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => onResolve(c)}
                        className="flex items-center gap-1.5 text-sm font-medium text-success hover:opacity-70 disabled:opacity-50"
                      >
                        {t('dashboard.adminComplaints.resolve')}
                        <CheckCircle2 size={16} />
                      </button>
                      {c.status !== 'escalated' && (
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={() => onEscalate(c)}
                          className="flex items-center gap-1.5 text-sm font-medium text-accent-pink hover:opacity-70 disabled:opacity-50"
                        >
                          {t('dashboard.adminComplaints.escalate')}
                          <ArrowUpCircle size={16} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
