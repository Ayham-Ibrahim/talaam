import { useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  Laptop,
  Package,
  FlaskConical,
  Video,
  CalendarRange,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  PlayCircle,
} from "lucide-react";

import { ErrorState, FavoriteButton, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useFavorites, useToggleFavoriteCourse } from "@/hooks/useFavorites";
import { useT } from "@/hooks/useT";
import { useCurrencyStore } from "@/store";
import { formatPrice } from "@/lib/currency";
import { formatDate, isPastDate } from "@/lib/formatters";

/** نفس تدرّجات بطاقات الباقات في المنصة */
const CARD_GRADIENTS = [
  "linear-gradient(135deg, #6498F2E6 0%, #255CB6E6 100%)",
  "linear-gradient(135deg, #C889F7E6 0%, #7B41B0E6 100%)",
  "linear-gradient(135deg, #FEDE99E6 0%, #F37E24E6 100%)",
  "linear-gradient(135deg, #70EADAE6 0%, #15879CE6 100%)",
  "linear-gradient(135deg, #FDBCD6E6 0%, #D5438CE6 100%)",
  "linear-gradient(135deg, #A0DDFDE6 0%, #2F88E3E6 100%)",
  "linear-gradient(135deg, #EA8E9DE6 0%, #CC2A55E6 100%)",
];

/** مساري الموجة الزخرفية بخلفية كل كارد — من التصميم المرجعي بالضبط، بنفس viewBox 0 0 564 392 */
const CARD_WAVE_PATH_1 = "M0 0H360 C326 38 286 78 245 119 C174 188 123 238 0 250Z";
const CARD_WAVE_PATH_2 = "M0 278 C100 273 157 245 229 218 C332 179 421 195 564 244 V392H0Z";

/**
 * استخراج المواد من الدورة.
 * يدعم subject كقيمة نصية أو كائن،
 * ويدعم أيضاً subjectName و subjects.
 */
function getCourseSubjectKey(course) {
  const rawSubjects =
    course.subjects ??
    (course.subject
      ? [course.subject]
      : course.subjectName
        ? [course.subjectName]
        : []);

  const subjects = (Array.isArray(rawSubjects) ? rawSubjects : [rawSubjects])
    .map((subject) => {
      if (typeof subject === "string" || typeof subject === "number") {
        return String(subject).trim();
      }

      return String(
        subject?.name ??
          subject?.title ??
          subject?.subjectName ??
          subject?.id ??
          "",
      ).trim();
    })
    .filter(Boolean);

  return [...new Set(subjects)]
    .sort((a, b) => a.localeCompare(b, "ar"))
    .join("|")
    .toLowerCase();
}

/**
 * توزيع الألوان على المواد بشكل ثابت.
 * كل مادة تحصل على لون واحد بغض النظر عن ترتيب الدورات.
 */
function buildCourseSubjectGradientMap(courses = []) {
  const subjectKeys = [
    ...new Set(courses.map(getCourseSubjectKey).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "ar"));

  return Object.fromEntries(
    subjectKeys.map((subjectKey, index) => [
      subjectKey,
      CARD_GRADIENTS[index % CARD_GRADIENTS.length],
    ]),
  );
}

/** Structured yes/no facts every trainee should see regardless of how detailed the free-text description is */
function CourseFactBadge({ active, icon: Icon, label }) {
  if (!active) return null;

  return (
    <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white/85">
      <Icon size={13} />
      {label}
    </span>
  );
}

/** رابط صفحة الاشتراك في لوحة الطالب */
export function enrollmentDetailsPath(enrollmentId) {
  return `/dashboard/student/packages/enrollment-${enrollmentId}`;
}

function CourseCard({
  course,
  index,
  selected,
  onSelect,
  isFavorite,
  onToggleFavorite,
  subjectGradientMap,
}) {
  const t = useT();
  const navigate = useNavigate();
  const currency = useCurrencyStore((s) => s.currency);

  const subjectKey = getCourseSubjectKey(course);

  const gradient =
    subjectGradientMap[subjectKey] ??
    CARD_GRADIENTS[Math.max(index, 0) % CARD_GRADIENTS.length];

  const isEnded = isPastDate(course.endDate);
  const enrollment = course.myEnrollment;
  const isPendingPayment = enrollment?.status === "pending_payment";
  const elapsedCount = course.elapsedSessions?.length ?? 0;

  return (
    <div
      style={{ background: gradient }}
      className={`relative z-0 flex min-h-[290px] flex-col overflow-hidden rounded-2xl p-5 text-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition ${
        isEnded && !enrollment ? "opacity-60 grayscale-[30%]" : ""
      } ${selected ? "ring-4 ring-white/80" : ""}`}
    >
      {/* موجة زخرفية بخلفية الكارد — من التصميم المرجعي بالضبط، بلا أيقونات */}
      <svg
        viewBox="0 0 564 392"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        aria-hidden="true"
      >
        <path d={CARD_WAVE_PATH_1} fill="white" fillOpacity="0.16" />
        <path d={CARD_WAVE_PATH_2} fill="white" fillOpacity="0.055" />
      </svg>

      <div className="flex items-start justify-between gap-2">
        {enrollment ? (
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold ${
              isPendingPayment ? "text-primary" : "text-success"
            }`}
          >
            {isPendingPayment ? (
              <Clock size={13} />
            ) : (
              <CheckCircle2 size={13} />
            )}

            {t(
              isPendingPayment
                ? "teacher.course.pendingPaymentBadge"
                : "teacher.course.enrolledBadge",
            )}
          </span>
        ) : (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm">
            <GraduationCap size={13} />
            {t("teacher.course.sectionTitle")}
          </span>
        )}

        <FavoriteButton
          active={isFavorite}
          onClick={() => onToggleFavorite(course.id)}
          className="shrink-0"
        />
      </div>

      <div className="mt-4">
        <h4 className="text-lg font-bold leading-snug text-white">
          {course.title}
        </h4>

        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-white/75">
          <CalendarRange size={13} />
          {formatDate(course.startDate)} — {formatDate(course.endDate)}
        </p>

        {!enrollment && !isEnded && elapsedCount > 0 && (
          <p className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#B45309]">
            <PlayCircle size={13} />
            {t("teacher.course.startedProgress")
              .replace("{n}", elapsedCount)
              .replace("{total}", course.totalSessions)}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <CourseFactBadge
          active={course.hasCertificate}
          icon={Award}
          label={t("teacher.course.hasCertificate")}
        />

        <CourseFactBadge
          active={course.requiresLaptop}
          icon={Laptop}
          label={t("teacher.course.requiresLaptop")}
        />

        <CourseFactBadge
          active={course.materialsIncluded}
          icon={Package}
          label={t("teacher.course.materialsIncluded")}
        />

        <CourseFactBadge
          active={course.hasPracticalExercises}
          icon={FlaskConical}
          label={t("teacher.course.hasPracticalExercises")}
        />

        <CourseFactBadge
          active={course.sessionsRecorded}
          icon={Video}
          label={t("teacher.course.sessionsRecorded")}
        />
      </div>

      <div className="mt-auto flex flex-col gap-3 pt-4">
        <span dir="ltr" className="text-2xl font-bold leading-none text-white">
          {isEnded
            ? t("teacher.course.ended")
            : formatPrice(course.price, currency)}
        </span>

        {enrollment ? (
          <button
            type="button"
            onClick={() => navigate(enrollmentDetailsPath(enrollment.id))}
            className={`flex items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-bold transition-opacity hover:opacity-90 ${
              isPendingPayment ? "text-primary" : "text-success"
            }`}
          >
            {t(
              isPendingPayment
                ? "teacher.course.completePayment"
                : "teacher.course.viewMyEnrollment",
            )}
          </button>
        ) : (
          <button
            type="button"
            disabled={isEnded}
            onClick={() => onSelect(course)}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-semibold text-[#1E1E1E] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {selected && <Check size={15} strokeWidth={3} />}

            {isEnded
              ? t("teacher.course.ended")
              : t("teacher.course.chooseCourse")}
          </button>
        )}
      </div>
    </div>
  );
}

export function CoursesSection({
  courses,
  isLoading,
  isError,
  refetch,
  selectedCourseId,
  onSelect,
}) {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();

  const { isAuthenticated } = useAuth();
  const { data: favorites } = useFavorites();
  const toggleFavoriteCourse = useToggleFavoriteCourse();

  const favoriteCourseIds = new Set(
    (favorites ?? []).filter((f) => f.kind === "course").map((f) => f.id),
  );

  const handleToggleFavorite = (courseId) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }

    toggleFavoriteCourse.mutate(courseId);
  };

  if (!isLoading && !isError && courses.length === 0) return null;

  // إنشاء خريطة ألوان ثابتة حسب المادة
  const subjectGradientMap = buildCourseSubjectGradientMap(courses ?? []);

  return (
    <div className="mt-8">
      <h3 className="mb-3 text-start font-bold text-ink">
        {t("teacher.course.sectionTitle")}
      </h3>

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[290px] rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course, i) => (
            <CourseCard
              key={course.id}
              course={course}
              index={i}
              subjectGradientMap={subjectGradientMap}
              selected={course.id === selectedCourseId}
              onSelect={onSelect}
              isFavorite={favoriteCourseIds.has(course.id)}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
