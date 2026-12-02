import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ATTENDANCE_STYLES, NO_ATTENDANCE_STATUSES, attendanceState as attendanceStateFor } from '@/lib/sessionAttendance';
import {
  AlertTriangle,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  FileText,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Link2,
  ListFilter,
  Paperclip,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';
import { Pagination } from '@/components/dashboard/Pagination';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { useAdminTeachers } from '@/hooks/useAdmin';
import { TEACHER_TYPE_LABELS } from '@/services/teacherService';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { AdminMakeupSessionModal } from './AdminMakeupSessionModal';
import { AdminRescheduleSessionModal } from './AdminRescheduleSessionModal';
import { COMPENSABLE_OUTCOMES } from '@/services/adminSessionsService';
import { AdminSessionLinksModal } from './AdminSessionLinksModal';
import { AdminAttendanceReportModal, ReportMonitorBadge, reportMismatch } from './AdminAttendanceReportModal';
import { SessionAttachmentsModal } from '@/components/dashboard/SessionAttachmentsModal';
import { TEACHER_SESSION_STATUS_STYLES } from '@/mocks/teacherDashboard.mock';
import { formatDateTime } from '@/lib/formatters';
import { formatTimeZoneLabel } from '@/lib/zonedDateTime';
import { useAdminSessions } from '@/hooks/useAdminSessions';
import { useT } from '@/hooks/useT';

/**
 * فلاتر الأدمن بنتيجة الحضور التلقائي لا بـ status وحدها — كل جلسة منتهية "مكتملة" أياً كان
 * ما حدث فيها. needs_makeup: غاب فيها أحد ولم تُنشأ تعويضيتها بعد. راجع ClassSessionController::outcomeFilter
 */
const STATUS_FILTERS = ['upcoming', 'held', 'needs_makeup', 'teacher_absent', 'student_no_show', 'not_held', 'all'];
const PER_PAGE = 10;

/** YYYY-MM-DD لليوم (+ إزاحة أيام) بتوقيت المتصفح — نفس صيغة قيمة input[type=date] */
function localDay(offsetDays = 0, base = new Date()) {
  const date = new Date(base);
  date.setDate(date.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDay(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** اليوم السابق/التالي لتاريخ YYYY-MM-DD */
function shiftDay(ymd, offsetDays) {
  return localDay(offsetDays, parseDay(ymd));
}

function formatDayLabel(ymd) {
  return parseDay(ymd).toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * بداية ونهاية اليوم المحلي كـ ISO (UTC) — الباك اند يخزّن scheduled_at بتوقيت UTC،
 * فإرسال التاريخ مجرداً يُفسَّر كيوم UTC ويُسقط/يُضيف جلسات أطراف اليوم المحلي.
 */
function localDayRange(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return {
    from: new Date(y, m - 1, d, 0, 0, 0, 0).toISOString(),
    to: new Date(y, m - 1, d, 23, 59, 59, 999).toISOString(),
  };
}

/** الحضور مُشتق من سجل الانضمام — راجع attendanceState في lib/sessionAttendance */
const attendanceState = (session, log) => attendanceStateFor(session.scheduledAt, session.durationMin, log);

/** مجموعة أزرار متلاصقة يُختار منها واحد فقط */
function Segmented({ options, value, onChange, labelFor }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-pill bg-[#EDF0F5] p-1">
      {options.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={`rounded-pill px-4 py-1.5 text-xs font-bold transition-colors ${
            value === key ? 'bg-primary text-white shadow-sm' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {labelFor(key)}
        </button>
      ))}
    </div>
  );
}

function FilterRow({ icon: Icon, label, children }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <span className="flex w-20 shrink-0 items-center gap-1.5 text-sm font-bold text-ink">
        <Icon size={16} className="text-primary" />
        {label}
      </span>
      <div className="flex flex-1 flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const ICON_BUTTON =
  'flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-soft transition-colors hover:border-primary hover:text-primary';

/**
 * متنقّل الأيام: سهم السابق/التالي + اسم اليوم (ضغطه يفتح منتقي التاريخ الأصلي
 * للمتصفح). بلا يوم محدد (كل التواريخ) يعرض "اختر يوماً"، والأسهم تبدأ من اليوم.
 */
function DayNavigator({ day, onChange, t }) {
  const inputRef = useRef(null);

  const openPicker = () => {
    try {
      inputRef.current?.showPicker();
    } catch {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {/* RTL: "السابق" على اليمين، فسهمه يشير يميناً */}
      <button
        type="button"
        onClick={() => onChange(shiftDay(day || localDay(), -1))}
        className={ICON_BUTTON}
        title={t('dashboard.adminSessions.dateFilters.prevDay')}
      >
        <ChevronRight size={16} />
      </button>
      <div className="relative">
        <button
          type="button"
          onClick={openPicker}
          className={`flex min-w-[210px] items-center justify-center gap-2 rounded-pill border px-4 py-2 text-sm font-bold transition-colors ${
            day ? 'border-primary bg-primary/5 text-primary' : 'border-line bg-white text-ink-soft hover:border-primary/50'
          }`}
        >
          <CalendarDays size={15} />
          {day ? formatDayLabel(day) : t('dashboard.adminSessions.dateFilters.pick')}
        </button>
        <input
          ref={inputRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          value={day}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
      </div>
      <button
        type="button"
        onClick={() => onChange(shiftDay(day || localDay(), 1))}
        className={ICON_BUTTON}
        title={t('dashboard.adminSessions.dateFilters.nextDay')}
      >
        <ChevronLeft size={16} />
      </button>
    </div>
  );
}

const QUICK_DAYS = [
  { key: 'today', offset: 0 },
  { key: 'tomorrow', offset: 1 },
  { key: 'any', offset: null },
];

/**
 * اختيار المعلم — كل الحالات (جلسات معلم معلَّق/معطَّل تبقى في السجل)، بحث مدمج في SmoothSelect.
 * per_page كبير: القائمة المنسدلة تحتاج كل المعلمين لا صفحتهم الأولى (20 افتراضياً).
 */
function TeacherFilter({ value, onChange, t }) {
  const { data } = useAdminTeachers({ per_page: 500 });
  const options = [
    { value: '', label: t('dashboard.adminSessions.teacherFilter.all') },
    ...(data?.data ?? []).map((teacher) => ({
      value: String(teacher.id),
      label: `${teacher.name} · ${TEACHER_TYPE_LABELS[teacher.type] ?? teacher.type}`,
    })),
  ];

  return (
    <div className="w-full sm:w-80">
      <SmoothSelect
        value={value}
        onChange={onChange}
        options={options}
        placeholder={t('dashboard.adminSessions.teacherFilter.all')}
        searchPlaceholder={t('dashboard.adminSessions.teacherFilter.search')}
      />
    </div>
  );
}

/** شريط فلاتر صفحة "الجلسات": اليوم، المعلم، الحالة، اتجاه الترتيب */
function SessionsFilterBar({ day, onDayChange, teacher, onTeacherChange, status, onStatusChange, sort, onSortToggle, total, isFiltered, onReset, t }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-card sm:p-5">
      <FilterRow icon={CalendarDays} label={t('dashboard.adminSessions.dateFilters.label')}>
        <DayNavigator day={day} onChange={onDayChange} t={t} />
        <div className="flex flex-wrap gap-1.5">
          {QUICK_DAYS.map(({ key, offset }) => {
            const value = offset === null ? '' : localDay(offset);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onDayChange(value)}
                className={`rounded-pill border px-3 py-1.5 text-xs font-bold transition-colors ${
                  day === value
                    ? 'border-primary bg-primary text-white'
                    : 'border-line bg-white text-ink-soft hover:border-primary/50 hover:text-ink'
                }`}
              >
                {t(`dashboard.adminSessions.dateFilters.${key}`)}
              </button>
            );
          })}
        </div>
      </FilterRow>

      <div className="border-t border-line" />

      <FilterRow icon={GraduationCap} label={t('dashboard.adminSessions.teacherFilter.label')}>
        <TeacherFilter value={teacher} onChange={onTeacherChange} t={t} />
      </FilterRow>

      <div className="border-t border-line" />

      <FilterRow icon={ListFilter} label={t('dashboard.adminSessions.statusLabel')}>
        <Segmented
          options={STATUS_FILTERS}
          value={status}
          onChange={onStatusChange}
          labelFor={(key) => t(`dashboard.adminSessions.filters.${key}`)}
        />
        <button
          type="button"
          onClick={onSortToggle}
          className="ms-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:border-primary hover:text-primary"
          title={t('dashboard.adminSessions.sort.toggle')}
        >
          {sort === 'asc' ? <ArrowUpNarrowWide size={15} /> : <ArrowDownWideNarrow size={15} />}
          {t(`dashboard.adminSessions.sort.${sort}`)}
        </button>
      </FilterRow>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-soft">
        <span>
          {t('dashboard.adminSessions.total')}: <span className="font-bold text-ink">{total}</span>
        </span>
        {isFiltered && (
          <button type="button" onClick={onReset} className="inline-flex items-center gap-1 font-bold text-primary hover:underline">
            <RotateCcw size={13} />
            {t('dashboard.adminSessions.resetFilters')}
          </button>
        )}
      </div>
    </div>
  );
}

function AttendanceBadge({ state, joinedAt, t }) {
  const style = ATTENDANCE_STYLES[state];
  return (
    <span
      className="rounded-pill px-3 py-1 text-xs font-medium"
      style={{ backgroundColor: style.bg, color: style.color }}
      title={joinedAt ? `${t('dashboard.adminSessions.attendance.joinedAt')}: ${formatDateTime(joinedAt)}` : undefined}
    >
      {t(`dashboard.adminSessions.attendance.${state}`)}
    </span>
  );
}

/** نسبة مستحق المعلم من الجلسة — كاملة / جزئية / لا شيء. null = لم تُحسم بعد */
function PayoutPercentBadge({ percent, t }) {
  if (percent === null) {
    return <span className="text-xs text-ink-soft">—</span>;
  }

  const tone =
    percent >= 100 ? 'bg-green-50 text-green-700' : percent > 0 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600';

  return (
    <span className={`rounded-pill px-3 py-1 text-xs font-bold ${tone}`} title={t('dashboard.adminSessions.payoutHint')} dir="ltr">
      {Number.isInteger(percent) ? percent : percent.toFixed(2)}%
    </span>
  );
}

/**
 * غياب الطلاب: لا مستحق للجلسة (0%) بل تعويض بنسبة مثبَّتة عند انتهائها — تُعرض بدل 0% ما دام
 * التعويض قائماً، أي مبلغها موجب (الباك يُسقطه إن أُنشئت لها تعويضية قبل صرفه)
 */
function PayoutBadge({ session, t }) {
  const { attendanceOutcome, compensationPercent, payoutAmount } = session;

  if (attendanceOutcome === 'student_no_show' && compensationPercent > 0 && payoutAmount?.amount > 0) {
    return (
      <span
        className="rounded-pill bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"
        title={t('dashboard.adminSessions.compensationHint')}
      >
        <span dir="ltr">{Number.isInteger(compensationPercent) ? compensationPercent : compensationPercent.toFixed(2)}%</span>{' '}
        {t('dashboard.adminSessions.compensation')}
      </span>
    );
  }

  return <PayoutPercentBadge percent={session.payoutPercent} t={t} />;
}

/** مبلغ المعلم من الجلسة: المصروف فعلاً، أو المتوقع إن لم تدخل دفعة بعد */
function PayoutAmount({ payout, t }) {
  if (!payout) return null;

  return (
    <div className="mt-1.5 flex flex-col items-center text-xs">
      <span className="font-bold text-ink" dir="ltr">
        {payout.amount.toLocaleString('en', { maximumFractionDigits: 2 })} {t('dashboard.adminSessions.currency')}
      </span>
      <span className={payout.paid ? 'text-green-700' : 'text-ink-soft'}>
        {t(payout.paid ? 'dashboard.adminSessions.payoutPaid' : 'dashboard.adminSessions.payoutExpected')}
      </span>
      {payout.capped && (
        <span className="font-medium text-amber-700" title={t('dashboard.adminSessions.payoutCappedHint')}>
          {t(payout.amount > 0 ? 'dashboard.adminSessions.payoutPartlyCapped' : 'dashboard.adminSessions.payoutCapped')}
        </span>
      )}
    </div>
  );
}

function AttendanceCell({ session, studentId, t }) {
  // بلا رابط انضمام لم يكن الدخول ممكناً، وقبل بدء التسجيل لا سجل أصلاً — كلاهما ليس غياباً
  if (NO_ATTENDANCE_STATUSES.includes(session.status) || !session.hasJoinLink || !session.joinTracked) {
    return <span className="text-xs text-ink-soft">—</span>;
  }

  const teacherLog = session.joinLogs.find((log) => log.role === 'teacher');
  const students = studentId
    ? session.students.filter((s) => String(s.studentId) === String(studentId))
    : session.students;

  const rows = [
    { key: 'teacher', label: t('dashboard.adminSessions.attendance.teacher'), log: teacherLog },
    ...students.map((s) => ({
      key: `student-${s.studentId}`,
      label: s.name,
      log: session.joinLogs.find((log) => log.role === 'student' && String(log.studentId) === String(s.studentId)),
    })),
  ]
    .map((row) => ({ ...row, state: attendanceState(session, row.log) }))
    .filter((row) => row.state);

  if (rows.length === 0) {
    return <span className="text-xs text-ink-soft">—</span>;
  }

  return (
    <div className="flex flex-col items-center gap-1">
      {rows.map((row) => (
        <div key={row.key} className="flex items-center gap-1.5">
          <span className="text-xs text-ink-soft">{row.label}</span>
          <AttendanceBadge state={row.state} joinedAt={row.log?.firstJoinedAt} t={t} />
        </div>
      ))}
    </div>
  );
}

const ACTION_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-xl border border-primary bg-[#EDF0F5] px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10';

const MENU_ITEM_CLASS = 'flex w-full items-center gap-2 px-4 py-2.5 text-right text-sm text-ink hover:bg-[#EDF0F5] hover:text-primary';

const MENU_WIDTH = 210;

/**
 * الجدول داخل overflow-x-auto فيقصّ أي قائمة مطلقة الموضع داخله — تُرسم القائمة في body
 * (portal) بموضع fixed محسوب من الزر، وتفتح للأعلى إن لم يتسع ما تحته، وتُغلق بالتمرير.
 */
function ActionsMenu({ items, t }) {
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [position, setPosition] = useState(null);

  useEffect(() => {
    if (!position) return undefined;
    const close = () => setPosition(null);
    const handleClickOutside = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close();
    };
    const handleKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [position]);

  const toggle = () => {
    if (position) {
      setPosition(null);
      return;
    }
    const rect = buttonRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    const estimatedHeight = items.length * 42 + 12;
    setPosition(
      window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight
        ? { left, bottom: window.innerHeight - rect.top + 4 }
        : { left, top: rect.bottom + 4 },
    );
  };

  return (
    <>
      <button ref={buttonRef} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={Boolean(position)} className={ACTION_BUTTON_CLASS}>
        {t('dashboard.adminSessions.colActions')}
        <ChevronDown size={14} className={position ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {position &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            dir="rtl"
            style={{ ...position, width: MENU_WIDTH }}
            className="fixed z-50 overflow-hidden rounded-xl border border-line bg-white py-1.5 shadow-lift"
          >
            {items.map(({ key, icon: Icon, label, onClick, href }) =>
              href ? (
                <a key={key} role="menuitem" href={href} target="_blank" rel="noopener noreferrer" onClick={() => setPosition(null)} className={MENU_ITEM_CLASS}>
                  <Icon size={16} className="shrink-0 text-primary" />
                  {label}
                </a>
              ) : (
                <button
                  key={key}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPosition(null);
                    onClick();
                  }}
                  className={MENU_ITEM_CLASS}
                >
                  <Icon size={16} className="shrink-0 text-primary" />
                  {label}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

/** روابط BBB تُعرض بكل حالات الجلسة طالما أُنشئت غرفتها */
function SessionActions({ session, onShowLinks, onShowAttachments, onShowAttendanceReport, onReschedule, onCreateMakeup, t }) {
  const items = [
    { key: 'attachments', icon: Paperclip, label: t('dashboard.sessionAttachments.button'), onClick: onShowAttachments },
    // تقرير BBB يصل بعد انتهاء الاجتماع — للجلسة المنتهية أو التي وصل تقريرها
    (session.reportMonitor || session.status === 'completed') && {
      key: 'attendance-report',
      icon: ClipboardList,
      label: t('dashboard.adminSessions.attendanceReport.button'),
      onClick: onShowAttendanceReport,
    },
    (session.joinUrlTeacher || session.joinUrlStudent) && {
      key: 'links',
      icon: Link2,
      label: t('dashboard.adminSessions.links'),
      onClick: onShowLinks,
    },
    session.recordingUrl && { key: 'recording', icon: PlayCircle, label: t('dashboard.adminSessions.recording'), href: session.recordingUrl },
    // تقرير BBB PDF (الحضور والتفاعل) — يظهر بعد معالجة التسجيل، مرقّماً إن فُتحت الغرفة أكثر من مرة
    ...session.bbbReportUrls.map((url, i) => ({
      key: `report-${url}`,
      icon: FileText,
      label: `${t('dashboard.adminSessions.bbbReport')}${session.bbbReportUrls.length > 1 ? ` ${i + 1}` : ''}`,
      href: url,
    })),
    session.canReschedule
      ? { key: 'reschedule', icon: CalendarClock, label: t('dashboard.adminSessions.reschedule'), onClick: onReschedule }
      : session.canCreateMakeup && {
          key: 'makeup',
          icon: CalendarPlus,
          label: t('dashboard.adminSessions.createMakeup'),
          onClick: onCreateMakeup,
        },
  ].filter(Boolean);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <ActionsMenu items={items} t={t} />
      {!session.canReschedule && !session.canCreateMakeup && session.hasMakeup && (
        <span className="text-xs font-medium text-primary">{t('dashboard.adminSessions.makeupCreated')}</span>
      )}
    </div>
  );
}

/**
 * جدول جلسات لدى الأدمن مع زر "تعديل الموعد" — يُستخدم في تبويب "الجلسات" بملف
 * المعلم (teacherId) وفي نافذة جلسات الطالب من جدول الطلاب (studentId)، وبلا أيٍّ
 * منهما في صفحة "كل الجلسات". عمود "الطرف الآخر" يعرض الطلاب في سياق المعلم،
 * والمعلم في سياق الطالب، وكليهما في الصفحة العامة.
 */
export function AdminSessionsPanel({ teacherId, studentId, all = false }) {
  const t = useT();
  // صفحة "الجلسات" تُفتح على جلسات اليوم بكل حالاتها من الأقدم للأحدث؛ ملف
  // المعلم/الطالب يبقى على القادمة بترتيب الـ service الافتراضي (sort غير محدد).
  const defaults = all ? { day: localDay(), status: 'all', sort: 'asc' } : { day: '', status: 'upcoming', sort: undefined };
  const [status, setStatus] = useState(defaults.status);
  const [day, setDay] = useState(defaults.day); // '' = كل التواريخ
  const [sort, setSort] = useState(defaults.sort);
  const [teacherFilter, setTeacherFilter] = useState(''); // صفحة "الجلسات" فقط — '' = كل المعلمين
  const [page, setPage] = useState(1);
  const [editingSession, setEditingSession] = useState(null);
  const [makeupSession, setMakeupSession] = useState(null);
  const [linksSessionSnapshot, setLinksSession] = useState(null);
  const [attachmentsSessionId, setAttachmentsSessionId] = useState(null);
  const [attendanceReportSession, setAttendanceReportSession] = useState(null);

  const range = day ? localDayRange(day) : {};
  const isFiltered = day !== defaults.day || status !== defaults.status || sort !== defaults.sort || teacherFilter !== '';

  const { data, isLoading, isError, refetch } = useAdminSessions({
    all,
    teacherId: teacherId || teacherFilter || undefined,
    studentId,
    status,
    ...range,
    sort,
    page,
    perPage: PER_PAGE,
  });
  const sessions = data?.data ?? [];
  // نافذة الروابط تقرأ الجلسة من القائمة الحالية لا نسخة لحظة فتحها — فيظهر الحضور المسجَّل منها فور إعادة الجلب
  const linksSession = linksSessionSnapshot ? (sessions.find((s) => s.id === linksSessionSnapshot.id) ?? linksSessionSnapshot) : null;
  const totalPages = data?.meta?.last_page ?? 1;
  const isTeacherContext = Boolean(teacherId);
  const isGlobalContext = all;

  const changeStatus = (next) => {
    setStatus(next);
    setPage(1);
  };

  const changeDay = (next) => {
    setDay(next);
    setPage(1);
  };

  const changeTeacher = (next) => {
    setTeacherFilter(next);
    setPage(1);
  };

  const toggleSort = () => {
    setSort((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    setPage(1);
  };

  const resetFilters = () => {
    setDay(defaults.day);
    setStatus(defaults.status);
    setSort(defaults.sort);
    setTeacherFilter('');
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4">
      {all ? (
        <SessionsFilterBar
          day={day}
          onDayChange={changeDay}
          teacher={teacherFilter}
          onTeacherChange={changeTeacher}
          status={status}
          onStatusChange={changeStatus}
          sort={sort}
          onSortToggle={toggleSort}
          total={data?.meta?.total ?? 0}
          isFiltered={isFiltered}
          onReset={resetFilters}
          t={t}
        />
      ) : (
        <div className="flex justify-end">
          <Segmented
            options={STATUS_FILTERS}
            value={status}
            onChange={changeStatus}
            labelFor={(key) => t(`dashboard.adminSessions.filters.${key}`)}
          />
        </div>
      )}

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : sessions.length === 0 ? (
        <EmptyState title={t('dashboard.adminSessions.empty')} />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminSessions.colSession')}</th>
                {isGlobalContext ? (
                  <>
                    <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminSessions.colTeacher')}</th>
                    <th className="px-4 py-4 text-right font-bold text-ink">{t('dashboard.adminSessions.colStudents')}</th>
                  </>
                ) : (
                  <th className="px-4 py-4 text-right font-bold text-ink">
                    {t(isTeacherContext ? 'dashboard.adminSessions.colStudents' : 'dashboard.adminSessions.colTeacher')}
                  </th>
                )}
                <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.adminSessions.colTime')}</th>
                <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.adminSessions.colStatus')}</th>
                <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.adminSessions.colAttendance')}</th>
                <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.adminSessions.colPayout')}</th>
                <th className="px-4 py-4 text-center font-bold text-ink">{t('dashboard.adminSessions.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sessions.map((session, i) => {
                const statusStyle = TEACHER_SESSION_STATUS_STYLES[session.status];
                const counterpart = isTeacherContext ? session.studentNames.join('، ') : session.teacherName;
                // حكم تقرير BBB يخالف حضور/غياب الزر — يُميَّز الصف كله ليُراجَع
                const mismatch = reportMismatch(session.reportMonitor, session.attendanceOutcome);
                return (
                  <tr
                    key={session.id}
                    className={mismatch ? 'border-r-4 border-r-accent-pink bg-red-50/60' : i % 2 === 1 ? 'bg-[#FAFBFD]' : ''}
                  >
                    <td className="px-4 py-4 text-right">
                      <div className="font-semibold text-ink">{session.title ?? '—'}</div>
                      {mismatch && (
                        <button
                          type="button"
                          onClick={() => setAttendanceReportSession(session)}
                          className="mt-1 inline-flex items-center gap-1 rounded-pill bg-accent-pink/10 px-2 py-0.5 text-[11px] font-semibold text-accent-pink hover:bg-accent-pink/20"
                        >
                          <AlertTriangle size={12} />
                          {t('dashboard.adminSessions.attendanceReport.mismatchRow')}
                        </button>
                      )}
                      <div className="mt-0.5 flex flex-wrap justify-end gap-1.5 text-xs text-ink-soft">
                        {session.category && <span>{t(`dashboard.adminSessions.category.${session.category}`)}</span>}
                        {session.isMakeup && <span className="text-primary">{t('dashboard.adminSessions.makeup')}</span>}
                        {!session.hasJoinLink && session.status === 'scheduled' && (
                          <span className="text-accent-pink">{t('dashboard.adminSessions.noJoinLink')}</span>
                        )}
                      </div>
                    </td>
                    {isGlobalContext ? (
                      <>
                        <td className="px-4 py-4 text-right text-ink-soft">{session.teacherName || '—'}</td>
                        <td className="px-4 py-4 text-right text-ink-soft">{session.studentNames.join('، ') || '—'}</td>
                      </>
                    ) : (
                      <td className="px-4 py-4 text-right text-ink-soft">{counterpart || '—'}</td>
                    )}
                    <td className="px-4 py-4 text-center text-ink">
                      <div dir="ltr">{formatDateTime(session.scheduledAt, session.studentTimezone)}</div>
                      <div dir="ltr" className="mt-0.5 text-xs text-ink-soft">
                        {formatTimeZoneLabel(session.studentTimezone, session.scheduledAt)}
                      </div>
                      {session.originalScheduledAt && (
                        <div className="mt-0.5 text-xs text-ink-soft">
                          {t('dashboard.adminSessions.originalTime')}: <span dir="ltr">{formatDateTime(session.originalScheduledAt, session.studentTimezone)}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span
                        className="rounded-pill px-3 py-1 text-xs font-medium"
                        style={{ backgroundColor: statusStyle?.bg, color: statusStyle?.color }}
                      >
                        {statusStyle?.label ?? session.status}
                      </span>
                      {/* سبب يستدعي التعويض، أو سبب عدم انعقادها — المنعقدة يوضّحها عمود الحضور */}
                      {COMPENSABLE_OUTCOMES.includes(session.attendanceOutcome) ? (
                        <div className="mt-1.5 text-xs font-medium text-accent-pink">
                          {t(`dashboard.adminSessions.outcome.${session.attendanceOutcome}`)}
                        </div>
                      ) : session.attendanceOutcome === 'no_paid_attendee' ? (
                        <div className="mt-1.5 text-xs font-medium text-ink-soft">
                          {t('dashboard.adminSessions.outcome.no_paid_attendee')}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <AttendanceCell session={session} studentId={studentId} t={t} />
                      {session.reportMonitor && (
                        <div className="mt-2">
                          <ReportMonitorBadge monitor={session.reportMonitor} settledOutcome={session.attendanceOutcome} />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <PayoutBadge session={session} t={t} />
                      <PayoutAmount payout={session.payoutAmount} t={t} />
                    </td>
                    <td className="px-4 py-4 text-center">
                      <SessionActions
                        session={session}
                        onShowLinks={() => setLinksSession(session)}
                        onShowAttachments={() => setAttachmentsSessionId(session.id)}
                        onShowAttendanceReport={() => setAttendanceReportSession(session)}
                        onReschedule={() => setEditingSession(session)}
                        onCreateMakeup={() => setMakeupSession(session)}
                        t={t}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center">
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>

      {editingSession && <AdminRescheduleSessionModal session={editingSession} onClose={() => setEditingSession(null)} />}
      {makeupSession && <AdminMakeupSessionModal session={makeupSession} onClose={() => setMakeupSession(null)} />}
      {linksSession && <AdminSessionLinksModal session={linksSession} onClose={() => setLinksSession(null)} />}
      {attendanceReportSession && (
        <AdminAttendanceReportModal session={attendanceReportSession} onClose={() => setAttendanceReportSession(null)} />
      )}
      {attachmentsSessionId && (
        <SessionAttachmentsModal sessionId={attachmentsSessionId} onClose={() => setAttachmentsSessionId(null)} />
      )}
    </div>
  );
}
