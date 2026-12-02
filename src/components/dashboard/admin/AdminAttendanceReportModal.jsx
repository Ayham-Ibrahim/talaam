import { X } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui';
import { formatDateTime } from '@/lib/formatters';
import { useAdminSessionAttendanceReport } from '@/hooks/useAdminSessions';
import { useT } from '@/hooks/useT';

const OUTCOME_TONES = {
  attended: 'bg-green-50 text-green-700',
  teacher_absent: 'bg-red-50 text-red-600',
  student_no_show: 'bg-amber-50 text-amber-700',
};

function formatTime(iso, timezone) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatMinutes(seconds, t) {
  return `${Math.round(seconds / 60)} ${t('dashboard.adminSessions.attendanceReport.minutes')}`;
}

/**
 * هل يخالف حكم تقرير BBB النتيجة المعتمدة (attendance_outcome، من دخول الزر عبر المنصة)؟ لجلسة
 * حُسمت بحضور أو غياب فقط — untracked/no_paid_attendee لا يقابلها حكم في التقرير.
 */
export function reportMismatch(monitor, settledOutcome) {
  const settled = settledOutcome === 'attended' || settledOutcome === 'teacher_absent' || settledOutcome === 'student_no_show';
  return Boolean(monitor) && settled && settledOutcome !== monitor.outcome;
}

/** نتيجة الحضور حسب تقرير BBB في جدول الجلسات — مراقبة فقط، وتُعلَّم إن خالفت النتيجة المعتمدة */
export function ReportMonitorBadge({ monitor, settledOutcome }) {
  const t = useT();
  const mismatch = reportMismatch(monitor, settledOutcome);

  return (
    <div className="flex flex-col items-center gap-0.5" title={t('dashboard.adminSessions.attendanceReport.monitorOnly')}>
      <span className={`rounded-pill px-2.5 py-0.5 text-[11px] font-medium ${OUTCOME_TONES[monitor.outcome] ?? 'bg-surface text-ink-soft'}`}>
        {t('dashboard.adminSessions.attendanceReport.badge')}: {t(`dashboard.adminSessions.attendanceReport.outcome.${monitor.outcome}`)}
      </span>
      {mismatch && <span className="text-[11px] font-medium text-accent-pink">{t('dashboard.adminSessions.attendanceReport.mismatch')}</span>}
    </div>
  );
}

function Stat({ label, children }) {
  return (
    <div className="rounded-xl bg-surface p-3 text-right">
      <div className="text-xs text-ink-soft">{label}</div>
      <div className="mt-1 text-sm font-semibold text-ink">{children}</div>
    </div>
  );
}

function ReportContent({ report, session }) {
  const t = useT();
  const tz = session.studentTimezone;
  const key = (k) => `dashboard.adminSessions.attendanceReport.${k}`;

  return (
    <>
      <div className="rounded-xl border border-line p-4 text-right">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-ink">{t(key('result'))}</span>
          <span className={`rounded-pill px-3 py-1 text-xs font-bold ${OUTCOME_TONES[report.outcome]}`}>{t(key(`outcome.${report.outcome}`))}</span>
        </div>
        <p className="mt-2 text-sm text-ink">{t(key(`reason.${report.reason}`)).replace('{min}', report.min_overlap_minutes)}</p>
        <p className="mt-1 text-xs text-ink-soft">{t(key('monitorOnly'))}</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label={t(key('deadline'))}>
          <span dir="ltr">{formatTime(report.deadline, tz)}</span>
        </Stat>
        <Stat label={t(key('teacherFirstJoin'))}>
          {report.teacher_first_join ? <span dir="ltr">{formatTime(report.teacher_first_join, tz)}</span> : t(key('notJoined'))}
        </Stat>
        <Stat label={t(key('studentFirstJoin'))}>
          {report.student_first_join ? <span dir="ltr">{formatTime(report.student_first_join, tz)}</span> : t(key('notJoined'))}
        </Stat>
        <Stat label={t(key('teacherTime'))}>{formatMinutes(report.teacher_seconds, t)}</Stat>
        <Stat label={t(key('studentTime'))}>{formatMinutes(report.student_seconds, t)}</Stat>
        <Stat label={t(key('overlapTime'))}>{formatMinutes(report.overlap_seconds, t)}</Stat>
      </div>

      {report.reports.length > 1 && <p className="mt-4 text-right text-xs text-ink-soft">{t(key('meetingsHint'))}</p>}

      {report.reports.map((meeting, i) => (
        <div key={meeting.internal_meeting_id} className="mt-4 overflow-hidden rounded-xl border border-line">
          <div className="flex items-center justify-between bg-surface px-4 py-2.5 text-xs">
            <span className="font-bold text-ink">
              {t(key('meeting'))}
              {report.reports.length > 1 ? ` ${i + 1}` : ''}
            </span>
            <span dir="ltr" className="text-ink-soft">
              {formatTime(meeting.started_at, tz)} — {formatTime(meeting.finished_at, tz)}
            </span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-ink-soft">
                <th className="px-4 py-2 text-right font-medium">{t(key('colParticipant'))}</th>
                <th className="px-4 py-2 text-center font-medium">{t(key('colConnections'))}</th>
                <th className="px-4 py-2 text-center font-medium">{t(key('colDuration'))}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {meeting.participants.map((p, j) => (
                <tr key={j}>
                  <td className="px-4 py-2.5 text-right">
                    <span className={p.role === 'teacher' ? 'font-semibold text-primary' : 'text-ink'}>{t(key(p.role))}</span>
                    {p.name && <span className="ms-1.5 text-xs text-ink-soft">({p.name})</span>}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <div className="flex flex-col items-center gap-0.5" dir="ltr">
                      {p.connections.map((c, k) => (
                        <span key={k} className="text-xs text-ink">
                          {formatTime(c.joined_at, tz)} — {formatTime(c.left_at, tz)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-center text-xs font-semibold text-ink">{formatMinutes(p.seconds, t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}

/** تفاصيل حضور الجلسة من تقارير BBB كلها ضمن وقتها (أُعيد إنشاء الغرفة = تقرير لكل مرة) — مراقبة فقط */
export function AdminAttendanceReportModal({ session, onClose }) {
  const t = useT();
  const { data: report, isLoading, isError, refetch } = useAdminSessionAttendanceReport(session.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-8 shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.adminSessions.cancel')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">{t('dashboard.adminSessions.attendanceReport.title')}</h3>
          <span className="w-8" />
        </div>

        <div className="mb-4 rounded-xl bg-surface p-3 text-right text-sm">
          <div className="font-semibold text-ink">{session.title ?? '—'}</div>
          <div className="mt-1 text-ink-soft">
            <span dir="ltr">{formatDateTime(session.scheduledAt, session.studentTimezone)}</span>
            {session.teacherName && <span> — {session.teacherName}</span>}
          </div>
        </div>

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : report ? (
          <ReportContent report={report} session={session} />
        ) : (
          <p className="rounded-xl bg-surface p-4 text-center text-sm text-ink-soft">{t('dashboard.adminSessions.attendanceReport.empty')}</p>
        )}
      </div>
    </div>
  );
}
