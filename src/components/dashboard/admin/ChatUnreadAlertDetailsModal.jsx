import { CheckCheck, Clock, GraduationCap, Mail, MessageSquare, Pencil, Phone, Trash2, User, X } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui';
import { formatDateTime } from '@/lib/formatters';
import { useAdminChatUnreadAlert } from '@/hooks/useAdminChatUnreadAlerts';
import { useT } from '@/hooks/useT';

function ContactCard({ icon: Icon, title, person }) {
  return (
    <div className="flex flex-1 flex-col gap-1.5 rounded-xl bg-canvas p-3 text-sm">
      <span className="flex items-center gap-1.5 text-xs text-ink-soft">
        <Icon size={13} />
        {title}
      </span>
      <span className="font-bold text-ink">{person.name ?? '—'}</span>
      {person.phone && (
        <a href={`tel:${person.phone}`} dir="ltr" className="flex items-center justify-end gap-1.5 text-ink-soft hover:text-primary">
          {person.phone}
          <Phone size={12} />
        </a>
      )}
      {person.email && (
        <a href={`mailto:${person.email}`} dir="ltr" className="flex items-center justify-end gap-1.5 break-all text-ink-soft hover:text-primary">
          {person.email}
          <Mail size={12} />
        </a>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2 text-sm">
      <span className="text-ink-soft">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}

/**
 * تفاصيل تنبيه رسائل غير مقروءة: الطرفان وبيانات التواصل، والتوقيتات، ورسائل الطالب منذ أول
 * رسالة لم يقرأها المعلم مع حالة قراءة كل منها لحظة الفتح. الفتح يُسجَّل في سجل التدقيق.
 */
export function ChatUnreadAlertDetailsModal({ alertId, onClose }) {
  const t = useT();
  const { data: alert, isLoading, isError, refetch } = useAdminChatUnreadAlert(alertId);

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line/60 px-6 py-4">
          <h3 className="text-lg font-bold text-ink">{t('dashboard.adminChatUnreadAlerts.detailsTitle')}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.adminChatUnreadAlerts.close')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <ContactCard icon={GraduationCap} title={t('dashboard.adminChatUnreadAlerts.colProvider')} person={alert.provider} />
                <ContactCard icon={User} title={t('dashboard.adminChatUnreadAlerts.colStudent')} person={alert.student} />
              </div>

              <div className="flex flex-col gap-2">
                <InfoRow label={t('dashboard.adminChatUnreadAlerts.colUnreadSince')} value={formatDateTime(alert.unread_since)} />
                <InfoRow label={t('dashboard.adminChatUnreadAlerts.colCount')} value={alert.unread_count} />
                <InfoRow
                  label={t('dashboard.adminChatUnreadAlerts.colReminder')}
                  value={alert.reminder_sent_at ? formatDateTime(alert.reminder_sent_at) : '—'}
                />
                <InfoRow label={t('dashboard.adminChatUnreadAlerts.colAlertedAt')} value={formatDateTime(alert.alerted_at)} />
                <InfoRow
                  label={t('dashboard.adminChatUnreadAlerts.colStatus')}
                  value={
                    !alert.resolved_at
                      ? t('dashboard.adminChatUnreadAlerts.statusOpen')
                      : `${t(alert.resolution === 'blocked' ? 'dashboard.adminChatUnreadAlerts.statusBlocked' : 'dashboard.adminChatUnreadAlerts.statusRead')} — ${formatDateTime(alert.resolved_at)}`
                  }
                />
              </div>

              <div className="flex flex-col gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-primary">
                  <MessageSquare size={14} />
                  {t('dashboard.adminChatUnreadAlerts.messagesTitle')}
                </span>
                {alert.messages.length === 0 ? (
                  <p className="rounded-xl bg-canvas p-3 text-sm text-ink-soft">{t('dashboard.adminChatUnreadAlerts.noMessages')}</p>
                ) : (
                  alert.messages.map((message) => (
                    <div key={message.id} className="rounded-xl border border-line/60 p-3 text-sm">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
                        <span className="flex items-center gap-2">
                          {formatDateTime(message.created_at)}
                          {message.edited_at && (
                            <span className="flex items-center gap-1">
                              <Pencil size={11} />
                              {t('dashboard.adminChatUnreadAlerts.edited')}
                            </span>
                          )}
                          {message.deleted_at && (
                            <span className="flex items-center gap-1 text-accent-pink">
                              <Trash2 size={11} />
                              {t('dashboard.adminChatUnreadAlerts.deleted')}
                            </span>
                          )}
                        </span>
                        {message.read_at ? (
                          <span className="flex items-center gap-1 text-success">
                            <CheckCheck size={12} />
                            {t('dashboard.adminChatUnreadAlerts.readAt')} {formatDateTime(message.read_at)}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 font-bold text-accent-pink">
                            <Clock size={12} />
                            {t('dashboard.adminChatUnreadAlerts.statusOpen')}
                          </span>
                        )}
                      </div>
                      <p className={`whitespace-pre-wrap text-ink ${message.deleted_at ? 'line-through decoration-accent-pink/40' : ''}`}>
                        {message.body}
                      </p>
                    </div>
                  ))
                )}
                <p className="text-[11px] text-ink-soft">{t('dashboard.adminChatUnreadAlerts.auditNotice')}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
