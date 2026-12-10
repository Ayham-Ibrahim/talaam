import { useState } from 'react';
import { AlertTriangle, BookOpen, CalendarClock, Clock, FileText, PlayCircle, Users, Video } from 'lucide-react';
import { CopyRatingLinkButton } from '@/components/dashboard/CopyRatingLinkButton';
import { Link, Navigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTeacherSessionDetails } from '@/hooks/useDashboard';
import { SessionJoinButton } from '@/components/dashboard/SessionJoinButton';
import { SessionAttachmentsPanel } from '@/components/dashboard/SessionAttachmentsPanel';
import { RescheduleResponseModal } from '@/components/dashboard/RescheduleResponseModal';
import { MakeupRequestModal } from '@/components/dashboard/MakeupRequestModal';
import { TEACHER_SESSION_STATUS_STYLES } from '@/mocks/teacherDashboard.mock';
import { formatDateTime } from '@/lib/formatters';
import { ATTENDANCE_STYLES, NO_ATTENDANCE_STATUSES, attendanceState } from '@/lib/sessionAttendance';
import { canJoinSession } from '@/services';
import { useNow } from '@/hooks/useNow';
import { useT } from '@/hooks/useT';

export function TeacherSessionDetailsPage() {
  const t = useT();
  const { user } = useAuth();
  const { id } = useParams();
  const { data: session, isLoading, isError, refetch } = useTeacherSessionDetails(id);
  const now = useNow();
  const [responding, setResponding] = useState(false);
  const [requestingMakeup, setRequestingMakeup] = useState(false);

  if (!user) return <Navigate to="/login" replace />;

  // رابط تقييم جودة الجلسة (برمز عشوائي): الباك يرسله بعد انتهاء الجلسة فقط وليست ملغاة —
  // المعلم يرسله للطالب خارج المنصة
  const canShareRating = Boolean(session?.quality_rating_path) && session.attendees?.length > 0;

  const statusStyle = session ? TEACHER_SESSION_STATUS_STYLES[session.status] : null;
  const title = session ? (session.booking?.package?.title ?? session.course?.title ?? '—') : '';
  const canJoin = session && canJoinSession(session, session.join_url_teacher, now);
  const showReason = session && ['cancelled', 'no_show_teacher', 'no_show_student'].includes(session.status) && session.cancellation_reason;

  // الحضور من سجل الانضمام (زر "انضمام") — لا من attendance الذي لا يتغيّر إلا يدوياً.
  // جلسة سبقت بدء تسجيل الانضمام، أو ملغاة/مجمّدة: لا يُعرض حضور إطلاقاً (غياب السجل ليس غياباً)
  const showAttendance = Boolean(session?.join_tracked) && !NO_ATTENDANCE_STATUSES.includes(session?.status);
  const logFor = (studentId) =>
    (session?.join_logs ?? []).find((log) => log.role === 'student' && String(log.student_id) === String(studentId));
  const joinedCount = (session?.attendees ?? []).filter((a) => logFor(a.student_id)).length;
  const joinTime = (iso) =>
    new Intl.DateTimeFormat('ar', { hour: 'numeric', minute: '2-digit', ...(user?.timezone ? { timeZone: user.timezone } : {}) }).format(new Date(iso));

  const ITEMS = session
    ? [
        { key: 'date', icon: CalendarClock, label: t('dashboard.teacherSessions.date'), value: formatDateTime(session.scheduled_at) },
        { key: 'duration', icon: Clock, label: t('dashboard.teacherSessions.duration'), value: `${session.duration_min} ${t('dashboard.addPackage.review.durationUnit')}` },
        { key: 'subject', icon: BookOpen, label: t('dashboard.teacherSessions.package'), value: title },
        showAttendance
          ? { key: 'attendees', icon: Users, label: t('dashboard.teacherSessions.joinedOfRegistered'), value: `${joinedCount} / ${session.attendees?.length ?? 0}` }
          : { key: 'attendees', icon: Users, label: t('dashboard.teacherSessions.registeredCount'), value: session.attendees?.length ?? 0 },
      ]
    : [];

  return (
    <DashboardLayout>
      <div className="mb-4 flex items-center justify-end gap-2 text-sm">
        <span className="font-bold text-ink">{t('dashboard.teacherSessions.detailsTitle')}</span>
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <Link to="/dashboard/teacher/sessions" className="font-bold text-primary hover:underline">
          {t('dashboard.nav.sessions')}
        </Link>
      </div>

      {isError || (!isLoading && !session) ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-center">
            <span
              className="rounded-pill px-5 py-2 text-sm font-bold"
              style={{ backgroundColor: statusStyle?.bg, color: statusStyle?.color }}
            >
              {statusStyle?.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-8 rounded-2xl border border-[#F2F2F7] bg-white p-6 shadow-card sm:flex-nowrap sm:divide-x sm:divide-x-reverse sm:divide-line sm:gap-0">
            {ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.key} className="flex flex-1 flex-col items-center gap-2 px-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EDF0F5]">
                    <Icon size={22} className="text-primary" />
                  </div>
                  <span className="text-sm text-ink-soft">{item.label}</span>
                  <span className="font-bold text-[#2D2D2D]">{item.value}</span>
                </div>
              );
            })}
          </div>

          {session.pending_reschedule_request?.awaiting_my_response && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF8D28]/40 bg-[#FDF8F0] p-5">
              <div className="text-right">
                <h3 className="text-sm font-bold text-ink">
                  {t(session.pending_reschedule_request.type === 'makeup'
                    ? 'dashboard.rescheduleResponse.makeup.bannerTitle'
                    : 'dashboard.rescheduleResponse.bannerTitle')}
                </h3>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {t('dashboard.rescheduleResponse.proposed')}:{' '}
                  <span dir="ltr">{formatDateTime(session.pending_reschedule_request.proposed_scheduled_at, user?.timezone)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResponding(true)}
                className="rounded-xl bg-[#FF8D28] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                {t('dashboard.rescheduleResponse.button')}
              </button>
            </div>
          )}

          {session.can_request_makeup && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-[#EDF0F5] p-5">
              <div className="text-right">
                <h3 className="text-sm font-bold text-ink">{t('dashboard.makeupRequest.bannerTitle')}</h3>
                <p className="mt-0.5 text-xs text-ink-soft">{t('dashboard.makeupRequest.hint')}</p>
              </div>
              <button
                type="button"
                onClick={() => setRequestingMakeup(true)}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
              >
                {t('dashboard.makeupRequest.button')}
              </button>
            </div>
          )}

          {requestingMakeup && (
            <MakeupRequestModal
              sessionId={session.id}
              missedScheduledAt={session.scheduled_at}
              onClose={() => setRequestingMakeup(false)}
              onDone={() => setRequestingMakeup(false)}
            />
          )}

          {responding && session.pending_reschedule_request && (
            <RescheduleResponseModal
              request={session.pending_reschedule_request}
              onClose={() => setResponding(false)}
              onDone={() => setResponding(false)}
            />
          )}

          {showReason && (
            <div className="flex items-start gap-3 rounded-2xl bg-accent-pink/10 p-5">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-accent-pink" />
              <p className="text-sm text-ink">{session.cancellation_reason}</p>
            </div>
          )}

          {session.attendees?.length > 0 && (
            <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
              <h3 className="mb-3 text-right text-sm font-bold text-ink">{t('dashboard.teacherSessions.attendeesTitle')}</h3>
              <ul className="flex flex-col divide-y divide-line">
                {session.attendees.map((attendee) => {
                  const log = logFor(attendee.student_id);
                  const state = showAttendance ? attendanceState(session.scheduled_at, session.duration_min, log) : null;
                  const style = state ? ATTENDANCE_STYLES[state] : null;
                  return (
                    <li key={attendee.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="font-semibold text-ink">{attendee.student?.user?.name}</span>
                      {state ? (
                        <span
                          className="rounded-pill px-3 py-1 text-xs font-medium"
                          style={{ backgroundColor: style.bg, color: style.color }}
                        >
                          {t(`dashboard.teacherSessions.attendance.${state}`)}
                          {log && ` ${joinTime(log.first_joined_at)}`}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-soft">—</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <SessionAttachmentsPanel sessionId={session.id} />

          {(session.recording_url || session.bbb_report_urls?.length > 0) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
              <div className="text-right">
                <h3 className="text-sm font-bold text-ink">{t('dashboard.teacherSessions.recordingsTitle')}</h3>
                <p className="mt-0.5 text-xs text-ink-soft">{t('dashboard.teacherSessions.recordingsHint')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {session.recording_url && (
                  <a
                    href={session.recording_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-[#EDF0F5] px-4 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                  >
                    <PlayCircle size={14} />
                    {t('dashboard.teacherSessions.recording')}
                  </a>
                )}
                {(session.bbb_report_urls ?? []).map((url, idx, urls) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-primary bg-[#EDF0F5] px-4 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                  >
                    <FileText size={14} />
                    {t('dashboard.teacherSessions.attendanceReport')}
                    {urls.length > 1 ? ` ${idx + 1}` : ''}
                  </a>
                ))}
              </div>
            </div>
          )}

          {canShareRating && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
              <div className="text-right">
                <h3 className="text-sm font-bold text-ink">{t('dashboard.teacherSessions.ratingLinkTitle')}</h3>
                <p className="mt-0.5 text-xs text-ink-soft">{t('dashboard.teacherSessions.ratingLinkHint')}</p>
              </div>
              <CopyRatingLinkButton path={session.quality_rating_path} />
            </div>
          )}

          {canJoin && (
            <SessionJoinButton
              session={session}
              className="mx-auto flex w-fit items-center gap-2 rounded-xl border-2 border-primary bg-primary px-8 py-3 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              <Video size={18} />
              {t('dashboard.teacherSessions.join')}
            </SessionJoinButton>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
