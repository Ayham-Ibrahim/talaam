import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Crown,
  GraduationCap,
  LayoutGrid,
  RotateCw,
  User,
} from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { TeacherStudentSubscriptions } from '@/components/dashboard/TeacherStudentSubscriptions';
import { Avatar, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useTeacherStudentDetails } from '@/hooks/useDashboard';
import { STUDENT_SESSION_HISTORY_STATUS_STYLES, TEACHER_SESSION_TYPE_STYLES } from '@/mocks/teacherDashboard.mock';
import { useT } from '@/hooks/useT';

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2 text-sm text-[#626262]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EDF0F5]">
          <Icon size={13} className="text-primary" />
        </span>
        {label}
      </span>
      <span className="font-bold text-[#2D2D2D]">{value}</span>
    </div>
  );
}

/**
 * صف جلسة بأعمدة ثابتة (الطالب والباقة | الحالة | اليوم والتاريخ | الوقت والمدة) — كانت flex
 * بعرض متغير فلا تتحاذى الأعمدة بين الصفوف. على الجوال تتراص.
 */
function SessionHistoryRow({ session }) {
  const statusStyle = STUDENT_SESSION_HISTORY_STATUS_STYLES[session.status];

  return (
    <div className="grid grid-cols-2 items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-12">
      <div className="col-span-2 flex items-center gap-3 sm:col-span-5">
        <Avatar name={session.studentName} src={session.studentAvatar} size="md" className="!rounded-full" />
        <div className="min-w-0 text-start">
          <div className="font-semibold text-ink">{session.studentName}</div>
          <div className="flex flex-wrap items-center gap-1.5 text-sm text-ink-soft">
            <span className="truncate">{session.subject}</span>
            {session.isExtension && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700">تمديد</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-start gap-1 sm:col-span-3">
        {statusStyle && (
          <span
            className="rounded-pill px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: statusStyle.bg, color: statusStyle.color }}
          >
            {statusStyle.label}
          </span>
        )}
        {session.startsIn && <span className="text-xs text-ink-soft">{session.startsIn}</span>}
      </div>

      <div className="text-start sm:col-span-2">
        <div className="font-semibold text-ink">{session.day}</div>
        <div className="text-sm text-ink-soft">{session.date}</div>
      </div>

      <div className="text-start sm:col-span-2">
        <div className="font-semibold text-ink">{session.time}</div>
        <div className="text-sm text-ink-soft">{session.duration} دقيقة</div>
      </div>
    </div>
  );
}

export function TeacherStudentDetailsPage() {
  const t = useT();
  const { user } = useAuth();
  const { id } = useParams();
  const { data: student, isLoading, isError, refetch } = useTeacherStudentDetails(id);

  if (!user) return <Navigate to="/login" replace />;

  const typeStyle = student ? TEACHER_SESSION_TYPE_STYLES[student.type] : null;
  // المستوى: المرحلة (اسم عربي جاهز) أو رمز المستوى الأكاديمي/التدريبي مترجماً
  const translated = (path) => {
    const label = t(path);
    return label === path ? null : label;
  };
  const levelValue = student
    ? (student.level
      ?? (student.academicLevel && (translated(`completeProfile.academicLevels.${student.academicLevel}`) ?? student.academicLevel))
      ?? (student.trainingLevel && (translated(`completeProfile.trainingLevels.${student.trainingLevel}`) ?? student.trainingLevel))
      ?? '—')
    : '—';
  const packageTypeValue = typeStyle ? (student.type === 'training' ? typeStyle.label : `باقة ${typeStyle.label}`) : '—';

  return (
    <DashboardLayout>
      <div className="mb-4 flex items-center justify-end gap-2 text-sm">
        <span className="font-bold text-ink">{t('dashboard.teacherStudents.detailsTitle')}</span>
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <Link to="/dashboard/teacher/students" className="font-bold text-primary hover:underline">
          {t('dashboard.nav.students')}
        </Link>
      </div>

      <div className="mb-4 flex justify-end">
        <Link
          to="/dashboard/teacher/students"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover"
        >
          <ArrowRight size={18} />
        </Link>
      </div>

      {isError || (!isLoading && !student) ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-8 rounded-2xl bg-white p-6 shadow-card">
            <div className="flex min-w-[260px] flex-1 flex-col gap-4">
              <InfoRow icon={User} label={t('dashboard.teacherStudents.name')} value={student.studentName} />
              <InfoRow icon={BookOpen} label={t('dashboard.teacherStudents.subject')} value={student.subject} />
              <InfoRow icon={GraduationCap} label={t('dashboard.teacherStudents.level')} value={levelValue} />
              <InfoRow icon={CalendarDays} label={t('dashboard.teacherStudents.joinDate')} value={student.joinDate} />
            </div>

            <div className="flex min-w-[260px] flex-1 flex-col gap-4">
              <InfoRow
                icon={Crown}
                label={t(student.packagesCount > 1 ? 'dashboard.teacherStudents.packagesPlural' : 'dashboard.teacherStudents.package')}
                value={student.packageTitle ?? '—'}
              />
              <InfoRow icon={LayoutGrid} label={t('dashboard.teacherStudents.packageTypeLabel')} value={packageTypeValue} />
              <InfoRow
                icon={CheckCircle2}
                label={t('dashboard.teacherStudents.completedSessions')}
                value={String(student.completedSessions).padStart(2, '0')}
              />
              <InfoRow
                icon={RotateCw}
                label={t('dashboard.teacherStudents.remainingSessions')}
                value={String(student.remainingSessions).padStart(2, '0')}
              />
            </div>
          </div>

          <TeacherStudentSubscriptions subscriptions={student.extendableSubscriptions} />

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <h3 className="flex items-center gap-2 font-bold text-ink">
                {t('dashboard.teacherStudents.sessionsTitle')}
                <CalendarDays size={20} className="text-primary" />
              </h3>
            </div>

            <div className="divide-y divide-line">
              {student.sessions.map((session) => (
                <SessionHistoryRow key={session.id} session={session} />
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
