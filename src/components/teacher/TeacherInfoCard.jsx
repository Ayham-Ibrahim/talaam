import { useEffect, useRef, useState } from "react";
import {
  Star,
  MapPin,
  BadgeCheck,
  Share2,
  CalendarCheck,
  Layers,
  GraduationCap,
  BookOpen,
  Medal,
  Languages as LanguagesIcon,
  Award,
  CheckCircle2,
} from "lucide-react";
import { FavoriteButton } from "@/components/ui";
import { useT } from "@/hooks/useT";
import { useProfileT } from "@/hooks/useProfileT";
import { formatNumber } from "@/lib/formatters";
import { ReviewFormModal } from "@/components/dashboard/ReviewFormModal";
import { StartChatButton } from "@/components/chat/StartChatButton";

const fmt = (n) => (n == null ? null : Number(n).toLocaleString("en-US"));

/**
 * بطاقة "معلومات المعلم" — دمج كامل: صورة المعلم + اسمه + شارة التوثيق + أزرار
 * التفاعل (مراسلة/تقييم/مشاركة/مفضلة) اللي كانت سابقاً برأس صفحة منفصل
 * (TeacherProfileHeader، صار غير مستخدَم)، بالإضافة لسعر/تقييم/موجز المعلومات
 * (نوع/بلد/لغات/نبذة) ومواضيع ومناهج التدريس، وصف إحصائيات حقيقية بالأسفل
 * (خبرة/جلسات مكتملة/نسبة رضا/نوع تدريس/ساعات تدريس/عدد طلاب). صورة المعلم
 * عاليمين (أول عنصر — يظهر يمين تلقائياً بصفحة RTL).
 */
export function TeacherInfoCard({
  teacher,
  packages = [],
  isFavorite,
  onToggleFavorite,
  onSubmitReview,
  isReviewPending = false,
  reviewError = null,
}) {
  const t = useT();
  const tp = useProfileT(teacher);

  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isBioExpanded, setIsBioExpanded] = useState(false);
  const [isExamPrepExpanded, setIsExamPrepExpanded] = useState(false);
  const wasPending = useRef(false);

  // زر "اقرأ المزيد" لازم يظهر بس لو النص فعلاً مقصوص بصرياً (3 أسطر) — نقيس
  // overflow الحقيقي (scrollHeight > clientHeight) بدل عدّ حروف تقريبي، لأن
  // عرض البطاقة يتغيّر حسب الشاشة فأي حد ثابت بالحروف بيغلط بمقاس معيّن.
  // الصفحة كلها تضل Mounted بـdisplay:none خلف شاشة الانترو بأول فتح بالجلسة
  // (راجع App.jsx) — فالقياس وهو مخفي بيرجّع scrollHeight/clientHeight صفر
  // دائماً (needsClamp=false بشكل خاطئ وثابت). ننتظر ظهوره الفعلي (نفس حل
  // Hero.jsx) قبل القياس.
  const bioRef = useRef(null);
  const [bioNeedsClamp, setBioNeedsClamp] = useState(false);
  useEffect(() => {
    if (isBioExpanded) return undefined;

    let rafId;
    let cancelled = false;
    let ro;

    const start = () => {
      if (cancelled) return;
      const el = bioRef.current;
      if (!el || el.getClientRects().length === 0) {
        rafId = requestAnimationFrame(start);
        return;
      }
      // هامش تساهل 8px (أقل من ارتفاع سطر واحد 24px) يمتص فروق قياس تافهة
      // بين scrollHeight/clientHeight ناتجة عن خط Cairo العربي (قطع حروف
      // تنزل تحت خط الأساس) حتى بنص سطر واحد بلا أي التفاف فعلي — فرق حقيقي
      // بسبب سطر زائد بيكون بحدود 24px كاملة، أكبر بكثير من هامش الضجيج هاد
      const check = () => setBioNeedsClamp(el.scrollHeight > el.clientHeight + 8);
      check();
      ro = new ResizeObserver(check);
      ro.observe(el);
    };

    start();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, [teacher.bio, isBioExpanded]);
  useEffect(() => {
    if (wasPending.current && !isReviewPending && !reviewError) {
      setIsReviewOpen(false);
    }
    wasPending.current = isReviewPending;
  }, [isReviewPending, reviewError]);

  // من md فصاعداً (كل الشاشات الكبيرة، بما فيها xl+): الأزرار تنتقل تحت صورة
  // المعلم، و"نبذة عني" وما بعدها تزيح لتصطف تحت عمود الاسم/المعلومات بدل ما
  // تمتد من تحت الصورة. على الموبايل فقط يبقى الشكل الأصلي (بعرض كامل).
  const [isCompactLayout, setIsCompactLayout] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const update = () => setIsCompactLayout(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: teacher.name, text: `Check out ${teacher.name}'s teacher profile`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch (error) {
      if (error.name !== "AbortError") console.error("Failed to share profile:", error);
    }
  };

  const hasInfoRow = teacher.typeLabel || teacher.country || teacher.languages?.length > 0 || teacher.reviewsCount > 0;

  const statBullets = [
    (teacher.experienceShort || teacher.experienceLabel) && {
      icon: CalendarCheck,
      label: tp("teacher.stats.experience"),
      value: teacher.experienceShort || teacher.experienceLabel,
    },
    teacher.completedSessions > 0 && {
      icon: Layers,
      label: tp("teacher.stats.completedSessions"),
      value: `+${fmt(teacher.completedSessions)}`,
    },
    teacher.satisfactionRate != null && {
      icon: GraduationCap,
      label: tp("teacher.stats.retention"),
      value: `${teacher.satisfactionRate}%`,
    },
    teacher.teachingModeLabel && {
      icon: BookOpen,
      label: tp("teacher.stats.teachingType"),
      value: teacher.teachingModeLabel,
    },
  ].filter(Boolean);

  // على الموبايل والميني-آيباد (أقل من md): صف بعرض الشاشة كامل تحت الصورة
  // مباشرة — أيقونتا المشاركة/المفضلة بعرض ثابت، وزرّا المراسلة/التقييم
  // يتمددان (flex-1) ليملآ ما تبقى من العرض بالتساوي. من md فصاعداً: الشكل
  // القديم (pills بتدرّج لوني) اللي كان موجود قبل آخر عملية push.
  const buttonsRowSimple = (
    <div className="mt-3 flex items-stretch gap-1.5">
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line/60 text-ink-soft transition-colors hover:border-primary/40 hover:text-primary"
        aria-label={tp("teacher.shareProfile")}
        title={tp("teacher.shareProfile")}
      >
        <Share2 size={15} />
      </button>
      {onToggleFavorite && (
        <FavoriteButton active={isFavorite} onClick={onToggleFavorite} className="!h-10 !w-10 shrink-0 border border-line/60" />
      )}
      <StartChatButton teacherId={teacher.id} variant="plain" fullWidth compact className="min-w-0 flex-1" />
      <button
        type="button"
        onClick={() => setIsReviewOpen(true)}
        className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-white px-2 text-[11px] font-bold text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-500">
          <Star size={13} className="fill-amber-400 text-amber-500" />
        </span>
        <span className="truncate">{tp("teacher.rateTeacher")}</span>
      </button>
    </div>
  );

  const buttonsRowPill = (
    <div className="mt-3 flex flex-col items-stretch gap-2">
      <button
        type="button"
        onClick={handleShare}
        aria-label={tp("teacher.shareProfile")}
        title={tp("teacher.shareProfile")}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Share2 size={15} />
        </span>
        <span className="whitespace-nowrap">{tp("teacher.shareProfile")}</span>
      </button>
      <StartChatButton teacherId={teacher.id} variant="plain" fullWidth />
      <button
        type="button"
        onClick={() => setIsReviewOpen(true)}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-500">
          <Star size={15} className="fill-amber-400 text-amber-500" />
        </span>
        <span className="whitespace-nowrap">{tp("teacher.rateTeacher")}</span>
      </button>
    </div>
  );

  const buttonsRow = isCompactLayout ? buttonsRowPill : buttonsRowSimple;

  const bodyBelowContent = (
    <>
      {teacher.bio && (
            <div className="mt-3">
              <p className="text-[17px] font-bold text-ink">{tp("teacher.bioLabel")}</p>
              <p
                ref={bioRef}
                className={`mt-1 whitespace-pre-line text-[15px] leading-6 text-gray-700 ${isBioExpanded ? "" : "line-clamp-3"}`}
              >
                {teacher.bio}
              </p>
              {bioNeedsClamp && (
                <button
                  type="button"
                  onClick={() => setIsBioExpanded((v) => !v)}
                  className="mt-1 text-sm font-bold text-primary hover:underline"
                >
                  {isBioExpanded ? t("teacher.readLess") : t("teacher.readMore")}
                </button>
              )}
            </div>
          )}

          {(teacher.subjects?.length > 0 ||
            teacher.curricula?.length > 0 ||
            teacher.languages?.length > 0 ||
            teacher.qualifications?.length > 0 ||
            teacher.curriculumStages?.length > 0 ||
            teacher.examPrep?.length > 0) && (
            <div className="mt-4 flex flex-col gap-2.5 text-start">
              {teacher.subjects?.length > 0 && (
                <FactChipsRow icon={BookOpen} label={t("teacher.subjects")} items={teacher.subjects} />
              )}
              {teacher.curricula?.length > 0 && (
                <FactChipsRow icon={Layers} label={t("teacher.curricula")} items={teacher.curricula} />
              )}
              {teacher.languages?.length > 0 && (
                <FactChipsRow
                  icon={LanguagesIcon}
                  label={t("teacher.languagesTaught")}
                  items={teacher.languages.map((l) => l.label)}
                />
              )}
              {teacher.qualifications?.length > 0 && (
                <FactChipsRow icon={Medal} label={t("teacher.qualifications")} items={teacher.qualifications} />
              )}
              {teacher.examPrep?.length > 0 && (
                <LongTextRow
                  icon={Award}
                  label={tp("teacher.examPrep")}
                  text={teacher.examPrep.join("، ")}
                  items={teacher.examPrep}
                  isExpanded={isExamPrepExpanded}
                  onToggle={() => setIsExamPrepExpanded((v) => !v)}
                  t={t}
                />
              )}
            </div>
          )}

          {statBullets.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line/60 pt-4 text-[15px] sm:grid-cols-4">
              {statBullets.map(({ icon: Icon, label, value }, i) => (
                <div key={i} className="flex items-center gap-2" style={{ justifyContent: "right" }}>
                  {Icon && (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Icon size={16} />
                    </span>
                  )}
                  <span className="flex flex-col text-right leading-tight">
                    <strong className="text-ink">{value}</strong>
                    <span className="text-[13px] text-gray-700">{label}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
    </>
  );

  return (
    <div className="mt-6 text-start">
      <div className="flex items-start gap-3">
        {/* صورة المعلم + السعر تحتها (+ الأزرار تحتها أيضاً على md/lg فقط) —
            أول عنصر، تظهر عاليمين بصفحة RTL */}
        <div className="flex shrink-0 flex-col items-center gap-2">
          <div className="relative h-16 w-16 sm:h-20 sm:w-20">
            <div className="h-full w-full overflow-hidden rounded-full ring-2 ring-primary/15">
              <img
                src={teacher.avatar || "/teacher.webp"}
                alt={teacher.name}
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            </div>
            {teacher.isVerified && (
              <span className="absolute bottom-0 end-0 flex h-6 w-6 items-center justify-center rounded-full bg-white">
                <BadgeCheck size={22} className="fill-[#2E9E6B] text-white" strokeWidth={2} />
              </span>
            )}
            {isCompactLayout && onToggleFavorite && (
              <FavoriteButton
                active={isFavorite}
                onClick={onToggleFavorite}
                className="!absolute !-right-3 !-top-3 !h-7 !w-7 !bg-white border border-line/60"
              />
            )}
          </div>
          {isCompactLayout && buttonsRow}
        </div>

        {/* الاسم + نوع التعليم/التقييم/الدولة — جنب الصورة عاليسار. على md/lg
            فقط تنضم "نبذة عني" وما بعدها هون كمان (تحت عمود الاسم/المعلومات
            بدل ما تمتد من تحت الصورة)، والأزرار تنتقل لعمود الصورة بدلها. */}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-ink sm:text-2xl">{teacher.name}</h1>

          {hasInfoRow && (
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-700">
              {teacher.typeLabel && (
                <span className="flex items-center gap-1 font-semibold" style={{ color: "#3B5998" }}>
                  <GraduationCap size={14} /> {teacher.typeLabel}
                </span>
              )}
              {teacher.reviewsCount > 0 && (
                <span className="flex items-center gap-1">
                  <Star size={14} className="fill-amber-400 text-amber-400" />
                  <span className="font-bold text-ink">{String(teacher.rating).replace(".", ",")}</span>
                  <span className="text-xs text-gray-700">({formatNumber(teacher.reviewsCount)})</span>
                </span>
              )}
              {teacher.country && (
                <span className="flex items-center gap-1 font-semibold" style={{ color: "#3B5998" }}>
                  <MapPin size={14} /> {teacher.country}
                </span>
              )}
            </div>
          )}

          {isCompactLayout && <div className="text-start">{bodyBelowContent}</div>}
        </div>
      </div>

      {/* بعرض الشاشة كامل تحت صف الصورة/الاسم مباشرة — مو محصورة بعرض عمود الاسم الضيق */}
      {!isCompactLayout && buttonsRow}

      {!isCompactLayout && <div className="text-start">{bodyBelowContent}</div>}

      {isReviewOpen && (
        <ReviewFormModal
          title={tp("teacher.rateTeacher")}
          isPending={isReviewPending}
          error={reviewError}
          onClose={() => setIsReviewOpen(false)}
          onSubmit={(reviewData) => onSubmitReview?.(reviewData)}
        />
      )}
    </div>
  );
}

/** صف "حقيقة قصيرة" (مواد/مناهج/لغات/مؤهلات) — ليبل + أيقونة فوق شرائح ملونة لكل عنصر، بدل جملة نصية متتالية */
function FactChipsRow({ icon: Icon, label, items }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="flex shrink-0 items-center gap-1.5 text-[15px] font-semibold text-ink">
        <Icon size={18} className="text-primary" />
        {label}:
      </span>
      {items.map((item, i) => (
        <span
          key={i}
          className="rounded-full bg-primary/10 px-2.5 py-1 text-[13px] font-medium text-primary"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

/** صف نص طويل قابل للطي (تحضير امتحانات/طريقة تدريس) — نفس نمط "نبذة عني" (line-clamp + اقرأ المزيد) */
/** حد تقريبي بطول النص — تحته النص بيضهر كامل بسطرين بلا داعي لزر "اقرأ المزيد" */
const LONG_TEXT_CLAMP_THRESHOLD = 110;

function LongTextRow({ icon: Icon, label, text, items, isExpanded, onToggle, t }) {
  // أكتر من عنصر وحد = فعلاً تعداد (بنود مستقلة لا جملة واحدة متّصلة) — يُعرض
  // كقائمة بتصميم واضح بدل دمجهم بجملة نصية طويلة واحدة بفواصل
  const isList = Array.isArray(items) && items.length > 1;

  if (isList) {
    return (
      <div className="flex items-start gap-x-2">
        <Icon size={18} className="mt-0.5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink">{label}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {items.map((item, i) => (
              <li
                key={i}
                className="flex items-center gap-2 rounded-xl bg-primary/5 px-3 py-2 text-[14px] leading-6 text-gray-700"
              >
                <CheckCircle2 size={16} className="shrink-0 text-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const needsClamp = text.length > LONG_TEXT_CLAMP_THRESHOLD;
  return (
    <div className="flex items-start gap-x-2">
      <Icon size={18} className="mt-0.5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-ink">{label}</p>
        <p
          className={`text-[15px] leading-6 text-gray-700 ${needsClamp && !isExpanded ? "line-clamp-2" : ""}`}
        >
          {text}
        </p>
        {needsClamp && (
          <button
            type="button"
            onClick={onToggle}
            className="mt-0.5 text-sm font-bold text-primary hover:underline"
          >
            {isExpanded ? t("teacher.readLess") : t("teacher.readMore")}
          </button>
        )}
      </div>
    </div>
  );
}
