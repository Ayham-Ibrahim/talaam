import { useEffect, useRef, useState } from "react";

import {
  BookOpen,
  CalendarCheck,
  Check,
  Globe,
  GraduationCap,
  Layers,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
  Video,
  Share2,
} from "lucide-react";

import { FavoriteButton } from "@/components/ui";
import { useProfileT } from "@/hooks/useProfileT";
import { ReviewFormModal } from "@/components/dashboard/ReviewFormModal";
import { StartChatButton } from "@/components/chat/StartChatButton";

const fmt = (n) => (n == null ? null : Number(n).toLocaleString("en-US"));

/** Deep-navy banner — the base the neon glow/wave layers sit on */
const NEON_GRADIENT =
  "linear-gradient(135deg, #060B24 0%, #0E1A4D 45%, #17237E 78%, #1B2E9C 100%)";
/** Rotating ring "shine" — cyan → indigo → transparent, spun by animate-spin-slow */
const RING_SHINE =
  "conic-gradient(from 0deg, transparent 0%, #38E0FF 12%, transparent 30%, transparent 60%, #8B7BFF 76%, transparent 92%)";

/** One glowing bubble floating around the photo — purely decorative, teaching-themed */
function FloatingIcon({ Icon, style, delay, size = 40 }) {
  return (
    <div
      className="absolute flex items-center justify-center rounded-full bg-gradient-to-br from-[#3AD8FF] to-[#6C63FF] shadow-[0_0_18px_rgba(56,216,255,0.65)] motion-safe:animate-float"
      style={{
        width: size,
        height: size,
        animationDelay: `${delay}s`,
        ...style,
      }}
    >
      <Icon size={size * 0.45} className="text-white" strokeWidth={2} />
    </div>
  );
}

const FLOATING_ICONS = [
  {
    Icon: GraduationCap,
    style: { left: "48%", top: "-6%" },
    delay: 0,
    size: 44,
  },
  { Icon: Video, style: { left: "88%", top: "6%" }, delay: 0.6, size: 40 },
  { Icon: Star, style: { left: "98%", top: "42%" }, delay: 1.2, size: 36 },
  {
    Icon: MessageCircle,
    style: { left: "86%", top: "80%" },
    delay: 1.8,
    size: 38,
  },
  { Icon: BookOpen, style: { left: "46%", top: "96%" }, delay: 0.9, size: 42 },
  { Icon: Globe, style: { left: "6%", top: "80%" }, delay: 1.5, size: 36 },
  {
    Icon: ShieldCheck,
    style: { left: "-6%", top: "40%" },
    delay: 0.3,
    size: 40,
  },
  {
    Icon: CalendarCheck,
    style: { left: "8%", top: "6%" },
    delay: 2.1,
    size: 36,
  },
];

export function TeacherProfileHeader({
  teacher,
  isFavorite,
  onToggleFavorite,
  onSubmitReview,
  isReviewPending = false,
  reviewError = null,
}) {
  const t = useProfileT(teacher);

  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // isReviewPending ترجع false بعد نجاح الإرسال (لا فقط بعد فشله) — نغلق
  // النموذج فقط حين كانت true ثم أصبحت false بلا خطأ، لا كل مرة تتغيّر فيها
  // (وإلا كان سيُغلَق فوراً عند أول render بما أن isReviewPending تبدأ false).
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !isReviewPending && !reviewError) {
      setIsReviewOpen(false);
    }
    wasPending.current = isReviewPending;
  }, [isReviewPending, reviewError]);

  const handleShare = async () => {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: teacher.name,
          text: `Check out ${teacher.name}'s teacher profile`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Failed to share profile:", error);
      }
    }
  };

  // اونلاين/حضوري/كلاهما — بلا قيمة محفوظة بالداتابيز يُفترَض اونلاين افتراضياً (راجع teacherService.js)
  const teachingType = teacher.teachingModeLabel;

  const bullets = [
    (teacher.experienceShort || teacher.experienceLabel) && {
      icon: CalendarCheck,
      label: t("teacher.stats.experience"),
      value: teacher.experienceShort || teacher.experienceLabel,
      orderClass: "order-1",
    },
    teacher.completedSessions > 0 && {
      icon: Layers,
      label: t("teacher.stats.completedSessions"),
      value: `+${fmt(teacher.completedSessions)}`,
      orderClass: "order-2",
    },
    // على md/sm تُجمَّع هذه بجانب الخبرة/الجلسات المكتملة، وتبقى آخر عنصر كما كانت على lg
    teacher.satisfactionRate != null && {
      icon: GraduationCap,
      label: t("teacher.stats.retention"),
      value: `${teacher.satisfactionRate}%`,
      orderClass: "order-3 lg:order-4",
    },
    teachingType && {
      icon: BookOpen,
      label: t("teacher.stats.teachingType"),
      value: teachingType,
      orderClass: "order-4 lg:order-3",
    },
  ].filter(Boolean);

  const subtitleBits = [
    teacher.typeLabel && { icon: BookOpen, text: teacher.typeLabel },
    teacher.reviewsCount > 0 && {
      icon: Star,
      text: `${String(teacher.rating).replace(".", ",")} (${fmt(teacher.reviewsCount)} ${t("teacher.reviews")})`,
      iconClass: "fill-[#FFC94A] text-[#FFC94A]",
    },
    teacher.country && { icon: MapPin, text: teacher.country },
  ].filter(Boolean);

  return (
    <div
      className="relative overflow-hidden rounded-[28px] shadow-[0_8px_40px_rgba(15,23,90,0.35)]"
      style={{ background: NEON_GRADIENT }}
    >
      {/* Ambient color blobs for depth */}
      <div className="pointer-events-none absolute -top-16 right-10 h-64 w-64 rounded-full bg-[#5B4CFF]/30 blur-[80px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-56 w-56 rounded-full bg-[#00C2FF]/20 blur-[90px]" />

      {/* "Flash light" flare on the very left edge */}
      <div className="pointer-events-none absolute -left-16 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-white/25 blur-[70px] motion-safe:animate-flare-pulse" />

      <div className="relative z-10 flex flex-col items-stretch gap-8 p-6 pb-9 sm:p-10 sm:pb-12 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* ── Text column — start side ─── */}
        {/* "contents" on sm/md dissolves this wrapper so the badges row and the
            info block become independent flex items of the outer container —
            letting the photo slot between them via `order`. On lg it becomes a
            real flex column again, reproducing the original side-by-side layout. */}
        <div className="contents lg:flex lg:flex-1 lg:flex-col lg:items-start lg:gap-4 lg:text-start">
          <div className="order-1 mt-14 flex w-full items-center justify-center gap-3 lg:mt-0 lg:justify-between">
            <div className="flex flex-wrap items-center justify-center gap-2.5 lg:justify-start">
              {teacher.isVerified && (
                <span className="inline-flex items-center gap-1.5 rounded-2xl bg-[linear-gradient(270deg,#3AD8FF,#6C63FF,#3AD8FF)] bg-[length:200%_auto] px-3.5 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(58,216,255,0.45)] motion-safe:animate-[gradient-x_3s_ease_infinite] lg:animate-none lg:rounded-full lg:bg-none lg:bg-white/90 lg:px-3 lg:py-1 lg:text-[#0E1A4D] lg:shadow-none lg:backdrop-blur-sm">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2E9E6B]">
                    <Check size={11} className="text-white" strokeWidth={3} />
                  </span>
                  {t("teacher.verified")}
                </span>
              )}

              {/* Rate Teacher - Neon Squircle with Wave Gradient Animation */}
              <button
                type="button"
                onClick={() => setIsReviewOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[linear-gradient(270deg,#3AD8FF,#6C63FF,#3AD8FF)] bg-[length:200%_auto] px-3.5 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(58,216,255,0.45)] transition-all hover:scale-105 hover:shadow-[0_0_25px_rgba(108,99,255,0.65)] motion-safe:animate-[gradient-x_3s_ease_infinite]"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <Star size={14} className="fill-[#FFC94A] text-[#FFC94A]" />
                </div>
                <span>{t("teacher.rateTeacher")}</span>
              </button>

              {/* Share Profile - Neon Squircle with Text & Wave Gradient Animation — على الموبايل تظهر كأيقونة مجاورة للتشات بدلاً من هذا الزر، راجع المجموعة أسفل */}
              <button
                type="button"
                onClick={handleShare}
                aria-label={t("teacher.shareProfile")}
                title={t("teacher.shareProfile")}
                className="hidden items-center gap-2 rounded-2xl bg-[linear-gradient(270deg,#3AD8FF,#6C63FF,#3AD8FF)] bg-[length:200%_auto] px-3.5 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(58,216,255,0.45)] transition-all hover:scale-105 hover:shadow-[0_0_25px_rgba(108,99,255,0.65)] motion-safe:animate-[gradient-x_3s_ease_infinite] sm:inline-flex"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <Share2 size={14} />
                </div>
                <span>{t("teacher.shareProfile") || "مشاركة / Share"}</span>
              </button>
            </div>

            {/* مثبّت أعلى اليسار فعلياً (left-*، لا start-* المنطقي) على sm/md بغض النظر عن
                اتجاه RTL، بينما باقي عناصر الهيدر تصير بالمنتصف؛ على lg يرجع لتدفقه
                الطبيعي جنب باقي الشارات */}
            <div className="absolute left-4 top-4 z-20 flex shrink-0 items-center gap-2.5 sm:left-6 sm:top-6 lg:static lg:left-auto lg:top-auto">
              <StartChatButton
                teacherId={teacher.id}
                variant="neon"
                className="max-[639px]:[&_button]:!border-transparent max-[639px]:[&_button]:!bg-none max-[639px]:[&_button]:!bg-white/15 max-[639px]:[&_button]:!shadow-none max-[639px]:[&_button>span]:!bg-transparent max-[639px]:[&_svg]:!h-5 max-[639px]:[&_svg]:!w-5 max-[639px]:[&_svg]:!text-white"
              />
              {onToggleFavorite && (
                <FavoriteButton
                  active={isFavorite}
                  onClick={onToggleFavorite}
                  className={`!bg-white/15 [&_svg]:!text-white max-[639px]:[&_svg]:!h-5 max-[639px]:[&_svg]:!w-5 ${
                    isFavorite ? "max-[639px]:[&_svg]:!fill-accent-pink max-[639px]:[&_svg]:!text-accent-pink" : ""
                  }`}
                />
              )}

              {/* نسخة أيقونة فقط من "مشاركة الملف الشخصي" — على الموبايل فقط، جنب التشات/المفضلة */}
              <button
                type="button"
                onClick={handleShare}
                aria-label={t("teacher.shareProfile")}
                title={t("teacher.shareProfile")}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-transform hover:scale-110 sm:hidden"
              >
                <Share2 size={20} />
              </button>
            </div>
          </div>

          {/* info block: name + subtitle + stats — order-3 keeps it after the photo on sm/md */}
          <div className="order-3 flex flex-1 flex-col items-center gap-4 text-center lg:items-start lg:text-start">
            <div>
              <h1 className="text-[28px] font-bold leading-tight text-white sm:text-[36px]">
                {teacher.name}
              </h1>
              {subtitleBits.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-sm font-medium text-white/75 sm:text-base lg:justify-start">
                  {subtitleBits.map(({ icon: Icon, text, iconClass }, i) => (
                    <span key={i} className="flex items-center gap-3.5">
                      {i > 0 && <span className="h-3.5 w-px bg-white/25" />}
                      <span className="inline-flex items-center gap-1.5">
                        <Icon
                          size={16}
                          className={iconClass ?? "text-[#5FE4FF]"}
                          strokeWidth={2}
                        />
                        {text}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {bullets.length > 0 && (
              <div className="mt-1 flex flex-wrap justify-center gap-x-6 gap-y-4 sm:gap-x-8 lg:justify-start">
                {bullets.map(({ icon: Icon, label, value, orderClass, hideIconLabelOnMobile }) => (
                  <div key={label} className={`flex items-start gap-2.5 lg:items-center ${orderClass}`}>
                    <span
                      className={`items-center justify-center text-[#5FE4FF] lg:flex lg:h-9 lg:w-9 lg:shrink-0 lg:rounded-full lg:bg-white/10 lg:ring-1 lg:ring-white/20 ${
                        hideIconLabelOnMobile ? "hidden sm:flex" : "flex"
                      }`}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span className="flex flex-col leading-tight">
                      <span
                        className={`text-sm font-bold text-white ${hideIconLabelOnMobile ? "max-[639px]:font-normal" : ""}`}
                      >
                        {value}
                      </span>
                      <span className={`text-xs text-white/60 ${hideIconLabelOnMobile ? "hidden sm:inline" : ""}`}>
                        {label}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Photo column ── */}
        <div className="relative order-2 mx-auto h-[220px] w-[220px] shrink-0 sm:h-[260px] sm:w-[260px] lg:order-none lg:mx-0 lg:me-6">
          <div className="absolute inset-[-14px] rounded-full bg-[#38E0FF]/25 blur-3xl motion-safe:animate-glow-pulse" />

          <div className="absolute inset-0 hidden sm:block">
            {FLOATING_ICONS.map((f, i) => (
              <FloatingIcon key={i} {...f} />
            ))}
          </div>

          <div
            className="absolute inset-0 rounded-full motion-safe:animate-spin-slow"
            style={{ background: RING_SHINE }}
          />
          <div className="absolute inset-[6px] rounded-full bg-white/90" />
          <div className="absolute inset-[10px] overflow-hidden rounded-full">
            <img
              src={teacher.avatar || "/teacher.webp"}
              alt={
                teacher.subjects?.[0]
                  ? `${teacher.name} مدرس ${teacher.subjects[0]}`
                  : teacher.name
              }
              decoding="async"
              className="h-full w-full object-cover object-top"
            />
          </div>
        </div>
      </div>
      {isReviewOpen && (
        <ReviewFormModal
          title={t("teacher.rateTeacher")}
          isPending={isReviewPending}
          error={reviewError}
          onClose={() => setIsReviewOpen(false)}
          onSubmit={(reviewData) => {
            onSubmitReview?.(reviewData);
          }}
        />
      )}
    </div>
  );
}
