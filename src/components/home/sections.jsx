import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, animate } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  fadeUp,
  scaleIn,
  slideIn,
  staggerContainer,
  viewportOnce,
} from "@/lib/motion";
import { useRevealTimeline } from "@/motion/hooks";
import { SplitWords } from "@/motion/scroll/SplitWords";
import { ScrollReveal } from "@/motion/scroll/ScrollReveal";
import { useStaggerReveal } from "@/motion/scroll/useStaggerReveal";
import { AnimatedCard } from "@/motion/components";

gsap.registerPlugin(ScrollTrigger);
import {
  Star,
  GraduationCap,
  BookOpen,
  Users,
  Quote,
  Search,
  CalendarClock,
  Video,
  School,
  Landmark,
  ShieldCheck,
  ClipboardCheck,
  CreditCard,
  UserCheck,
  CheckCircle2,
  MousePointerClick,
  Target,
  BadgeCheck,
  FileText,
  Share2,
  ArrowLeft,
  Zap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  TeacherCard,
  TeacherCardSkeleton,
} from "@/components/teacher/TeacherCard";
import { Card, StarRating, Avatar, ErrorState } from "@/components/ui";
import { useFeaturedTeachers } from "@/hooks/useTeachers";
import { useStats as useStatsHook, useFilters } from "@/hooks/useMeta";
import { formatCompact } from "@/lib/formatters";
import { useT } from "@/hooks/useT";
import { useFeaturedReviews } from "@/hooks/useMeta";
import { usePageContentText } from "@/hooks/useMeta";

/* ---------- Education Types ---------- */
const EDUCATION_TYPE_ICONS = {
  school: School,
  university: Landmark,
  courses: BookOpen,
};
const EDUCATION_TYPE_STYLES = {
  school: { from: "#8FE6F7", to: "#39A5C9" },
  university: { from: "#7C9CD6", to: "#2F4A78" },
  courses: { from: "#E96FA6", to: "#8C0642" },
};
/** أيقونة البطاقة ("courses") → شريحة نوع التعليم في الرابط ("training") المطابقة لـ education_type في الباك اند */
const EDUCATION_TYPE_SLUG = {
  school: "school",
  university: "university",
  courses: "training",
};
const EDUCATION_TYPE_HREF = (icon) => `/teaching/${EDUCATION_TYPE_SLUG[icon]}`;

export function EducationTypes() {
  const t = useT();
  const content = usePageContentText("home");
  const types = t("home.educationTypes").map((type) => ({
    ...type,
    title: content(`educationTypes.${type.icon}.title`, type.title),
    desc: content(`educationTypes.${type.icon}.desc`, type.desc),
  }));
  const gridRef = useStaggerReveal({
    selector: ".education-type-card",
    start: "top 80%",
    y: 60,
    scale: 0.96,
    opacity: 0,
    stagger: 0.12,
    duration: 0.7,
    ease: "power3.out",
  });

  return (
    <section className="container-app mt-14">
      <SplitWords
        as="h2"
        className="text-center font-cairo text-2xl font-bold text-ink"
        y={40}
        stagger={0.08}
        duration={0.9}
        ease="power3.out"
        start="top 85%"
      >
        {content("educationTypes.title", t("home.educationTypesTitle"))}
      </SplitWords>
      <ScrollReveal
        y={20}
        opacity={0}
        duration={0.7}
        ease="power3.out"
        start="top 85%"
        className="mt-2 mb-8 text-center font-cairo text-lg text-ink-soft"
      >
        {content("educationTypes.subtitle", t("home.educationTypesSubtitle"))}
      </ScrollReveal>
      <div
        ref={gridRef}
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 relative"
      >
        {types.map((type) => {
          const Icon = EDUCATION_TYPE_ICONS[type.icon] || School;
          const style = EDUCATION_TYPE_STYLES[type.icon];
          return (
            <Link
              key={type.icon}
              to={EDUCATION_TYPE_HREF(type.icon)}
              aria-label={`${type.title} — ${t("home.educationTypesCta")}`}
              className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <AnimatedCard
                tilt={true}
                className="education-type-card flex h-full cursor-pointer flex-col items-center gap-2 rounded-2xl bg-white px-4 pb-6 pt-2 text-center shadow-card transition-shadow duration-200 hover:shadow-lift group"
              >
                <div className="relative h-[100px] w-[100px] shrink-0">
                  {/* Back squircle — solid gradient, peeking out top-right */}
                  <div
                    className="absolute right-0 top-1 h-[78%] w-[78%] rounded-[22%] shadow-md transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    style={{
                      background: `linear-gradient(135deg, ${style.from}, ${style.to})`,
                    }}
                  />

                  {/* Front squircle — frosted glass, holding the glyph */}
                  <motion.div
                    transition={{ duration: 0.3 }}
                    className="absolute bottom-2 left-3 flex h-[78%] w-[78%] items-center justify-center rounded-[22%] border border-[2px] border-white/50 shadow-lg backdrop-blur-sm transition-transform duration-300 group-hover:-translate-y-1"
                    style={{
                      background: `linear-gradient(135deg, ${style.from}CC 0%, ${style.to}55 50%)`,
                    }}
                  >
                    <Icon size={34} className="text-white drop-shadow" />
                  </motion.div>
                </div>
                <div className="flex h-full flex-col items-center gap-1 group-hover:-translate-y-0.5 transition-transform duration-300">
                  <h3 className="font-cairo text-xl font-bold text-ink">
                    {type.title}
                  </h3>
                  <p className="font-cairo text-base leading-loose text-ink-soft">
                    {type.desc}
                  </p>
                  <span
                    className="mt-auto flex items-center gap-1.5 pt-1 font-cairo text-sm font-bold opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ color: style.to }}
                  >
                    {t("home.educationTypesCta")}
                    <ArrowLeft
                      size={14}
                      className="transition-transform duration-300 group-hover:-translate-x-1"
                    />
                  </span>
                </div>
              </AnimatedCard>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Why Choose Us ---------- */
const WHY_CHOOSE_US_IMAGES = {
  certified: "/why_choose_us/3.webp",
  quality: "/why_choose_us/2.webp",
  support: "/why_choose_us/1.webp",
  reports: "/why_choose_us/4.webp",
  network: "/why_choose_us/5.webp",
  reviews: "/why_choose_us/6.webp",
};
const WHY_CHOOSE_US_BADGE_ICONS = {
  certified: UserCheck,
  quality: ShieldCheck,
  support: GraduationCap,
  reports: FileText,
  network: Share2,
  reviews: Users,
};
// Was a one-off #4A90E2 blue repeated for every key — swapped for the real
// brand primary so this section matches the rest of the product exactly.
const WHY_CHOOSE_US_COLORS = {
  certified: "#3B5998",
  quality: "#3B5998",
  support: "#3B5998",
  reports: "#3B5998",
  network: "#3B5998",
  reviews: "#3B5998",
};

export function WhyChooseUs() {
  const t = useT();
  const content = usePageContentText("home");
  const items = t("home.whyChooseUs").map((item) => ({
    ...item,
    title: content(`whyChooseUs.${item.icon}.title`, item.title),
    desc: content(`whyChooseUs.${item.icon}.desc`, item.desc),
  }));
  const gridRef = useStaggerReveal({
    selector: ".why-choose-card",
    start: "top 80%",
    y: 60,
    scale: 0.96,
    opacity: 0,
    stagger: 0.12,
    duration: 0.7,
    ease: "power3.out",
  });

  return (
    <section className="container-app mt-14">
      <SplitWords
        as="h2"
        className="text-center font-cairo text-2xl font-bold text-ink"
        y={40}
        stagger={0.08}
        duration={0.9}
        ease="power3.out"
        start="top 85%"
      >
        {content("whyChooseUs.title", t("home.whyChooseUsTitle"))}
      </SplitWords>
      <ScrollReveal
        y={20}
        opacity={0}
        duration={0.7}
        ease="power3.out"
        start="top 85%"
        className="mt-2 mb-8 text-center font-cairo text-lg text-ink-soft max-w-2xl mx-auto"
      >
        {content("whyChooseUs.subtitle", t("home.whyChooseUsSubtitle"))}
      </ScrollReveal>
      <div
        ref={gridRef}
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {items.map((item) => {
          const BadgeIcon = WHY_CHOOSE_US_BADGE_ICONS[item.icon] || ShieldCheck;
          const color = WHY_CHOOSE_US_COLORS[item.icon];
          const image = WHY_CHOOSE_US_IMAGES[item.icon];

          return (
            <AnimatedCard
              key={item.icon}
              tilt={true}
              className="why-choose-card group relative flex items-center gap-5 overflow-visible rounded-3xl p-7 shadow-[0_4px_18px_rgba(0,0,0,0.05)] transition-shadow duration-300 hover:shadow-[0_8px_28px_rgba(0,0,0,0.09)]"
              style={{
                background: `linear-gradient(135deg, ${color}14, ${color}05 60%, ${color}05)`,
              }}
            >
              {/* Badge — top-right corner */}
              <span
                className="absolute -top-2 -right-2 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.12)]"
                style={{ color }}
              >
                <BadgeIcon size={18} />
              </span>

              {/* Text (first in DOM → renders on the right in RTL) */}
              <div className="flex-1 text-start">
                <h3 className="mb-2 font-cairo text-lg font-bold text-ink sm:text-xl">
                  {item.title}
                </h3>
                <p className="font-cairo text-sm leading-relaxed text-ink-soft">
                  {item.desc}
                </p>
              </div>

              {/* Illustration (second in DOM → renders on the left in RTL) */}
              <div className="flex h-28 w-28 shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105 sm:h-32 sm:w-32">
                <img
                  src={image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain mix-blend-screen"
                />
              </div>
            </AnimatedCard>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Featured Teachers ---------- */
/**
 * A native `overflow-x-auto` track, not a GSAP ScrollTrigger pin — an
 * earlier `pin: true` horizontal-scroll-jack over this section reserved a
 * fixed scroll distance regardless of actual content width and mismeasured
 * the track on mount, producing dead vertical gaps and visually duplicated
 * cards. Native scroll avoids both failure modes entirely.
 */
export function FeaturedTeachers() {
  const t = useT();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useFeaturedTeachers();

  // Defensive de-dupe by id — cheap, harmless if the API never sends
  // duplicates, and a real safeguard if it ever does.
  const teachers = isLoading
    ? []
    : Array.from(new Map((data ?? []).map((tc) => [tc.id, tc])).values());

  return (
    <section className="container-app mt-14">
      <SplitWords
        as="h2"
        className="text-center font-bold text-2xl text-ink mb-8"
        y={40}
        stagger={0.08}
        duration={0.9}
        ease="power3.out"
        start="top 85%"
      >
        {t("home.topTeachers")}
      </SplitWords>
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : (
        <div className="-mx-4 flex gap-6 overflow-x-auto px-4 pb-2 no-scrollbar snap-x snap-mandatory sm:mx-0 sm:px-0">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="w-[320px] shrink-0 snap-start sm:w-[340px]"
                >
                  <TeacherCardSkeleton />
                </div>
              ))
            : teachers.map((teacher) => (
                <div
                  key={teacher.id}
                  className="w-[320px] shrink-0 snap-start sm:w-[340px]"
                >
                  <TeacherCard teacher={teacher} />
                </div>
              ))}
        </div>
      )}
      {!isError && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => navigate("/search")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary px-6 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
          >
            {t("home.topTeachersMore")}
          </button>
        </div>
      )}
    </section>
  );
}

/* ---------- Stats Band ---------- */
const STAT_ICONS = {
  star: Star,
  graduation: GraduationCap,
  book: BookOpen,
  users: Users,
};
const STAT_COLORS = {
  star: "text-star bg-star/10",
  graduation: "text-ink-soft bg-line/50",
  book: "text-price bg-price/10",
  users: "text-accent-pink bg-accent-pink/10",
};

import { Counter } from "@/components/ui";

function StatItem({ stat, started }) {
  const Icon = STAT_ICONS[stat.icon] || Star;

  return (
    <motion.div variants={fadeUp} className="flex items-center gap-4">
      <div
        className={`w-14 h-14 rounded-2xl flex items-center justify-center ${STAT_COLORS[stat.icon]}`}
      >
        <Icon size={24} />
      </div>
      <div>
        <div className="text-2xl font-bold text-ink flex items-center gap-1">
          {started && <Counter from={0} to={stat.value} duration={1.5} />}
          {stat.value >= 1000 && <span>K</span>}
        </div>
        <div className="text-sm text-ink-soft">{stat.label}</div>
      </div>
    </motion.div>
  );
}

export function StatsBand() {
  const { data, isLoading } = useStatsHook();
  const items = data ?? [];
  const [started, setStarted] = useState(false);

  return (
    <section className="container-app mt-14">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={fadeUp}
        onViewportEnter={() => setStarted(true)}
      >
        <Card className="p-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            variants={staggerContainer(0.1)}
            className="grid grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {(isLoading ? Array.from({ length: 4 }) : items).map((stat, i) => {
              if (!stat) {
                return <div key={i} className="skeleton h-16 rounded-lg" />;
              }
              return <StatItem key={stat.key} stat={stat} started={started} />;
            })}
          </motion.div>
        </Card>
      </motion.div>
    </section>
  );
}

/* ---------- How It Works ---------- */
const STUDENT_ICONS = [
  UserCheck,
  GraduationCap,
  Search,
  CalendarClock,
  Zap,
  CreditCard,
  Video,
];
const TEACHER_ICONS = [
  UserCheck,
  GraduationCap,
  FileText,
  BadgeCheck,
  CalendarClock,
  ClipboardCheck,
  Video,
  Landmark,
];
const CONNECTOR_PATTERNS = [
  {
    color: "#F74E28",
    viewBox: "0 0 199 188",
    path: "M198.298 1H62.3706C45.1267 1 28.6816 8.26882 17.0744 21.0212C-18.73 60.3579 9.17915 123.5 62.3706 123.5H119.798C155.42 123.5 184.298 152.378 184.298 188",
  },
  {
    color: "#6BCEEE",
    viewBox: "0 0 461 249",
    path: "M193.526 248H64.6259C47.0217 248 30.2076 240.692 18.1978 227.821C-19.6781 187.228 9.10695 121 64.6258 121H399.393C434.101 121 461.569 91.6398 459.26 57.0089C457.159 25.491 430.981 1 399.393 1H237.026",
  },
  {
    color: "#B00852",
    viewBox: "0 0 199 188",
    path: "M0 187H135.927C153.171 187 169.616 179.731 181.223 166.979C217.028 127.642 189.119 64.5 135.927 64.5H78.5C42.8776 64.5 14 35.6224 14 0",
  },
];

/* Card silhouette with a concave notch on one edge for the circle to nest into. */
function NotchedCardShape({ mirrored }) {
  return (
    <svg
      viewBox="0 0 517 133"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_4px_14px_rgba(0,0,0,0.12)] ${
        mirrored ? "-scale-x-100" : ""
      }`}
    >
      <path
        d="M510.252 109.164C510.252 117.856 503.206 124.902 494.515 124.902H7.53066C5.96751 124.902 6.42556 123.055 7.92422 122.611C31.3626 115.661 48.5795 92.5342 48.5795 65.0735C48.5794 37.5205 31.2464 14.3301 7.68728 7.46662C6.6415 7.16196 6.44141 5.90167 7.53066 5.90161H494.515C503.206 5.90161 510.252 12.9476 510.252 21.6393V109.164Z"
        fill="white"
        stroke="#E4E8E7"
        strokeWidth="1.3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function HowItWorks() {
  const t = useT();
  const [role, setRole] = useState("student");
  const [openIndex, setOpenIndex] = useState(null);
  const [supportsHover, setSupportsHover] = useState(true);
  const tabs = t("home.howItWorksTabs");
  const steps = role === "teacher" ? t("home.stepsTeacher") : t("home.steps");
  const icons = role === "teacher" ? TEACHER_ICONS : STUDENT_ICONS;

  useEffect(() => {
    setSupportsHover(window.matchMedia("(hover: hover)").matches);
  }, []);

  return (
    <section className="container-app mt-20">
      <motion.h2
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={fadeUp}
        className="text-center font-cairo text-2xl font-bold text-[#1E1E1E]"
      >
        {t("home.howItWorksTitle")}
      </motion.h2>
      <motion.p
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={fadeUp}
        className="mt-2 text-center font-cairo text-lg text-[#626262]"
      >
        {t("home.howItWorksSubtitle")}
      </motion.p>

      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={fadeUp}
        className="mx-auto mt-6 mb-12 flex w-full max-w-[291px] items-center gap-2 rounded-lg bg-[#F2F2F7] p-1"
      >
        {["teacher", "student"].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setRole(key);
              setOpenIndex(null);
            }}
            className={`flex-1 rounded-lg py-2.5 font-cairo text-sm font-semibold transition-colors duration-300 ${
              role === key
                ? "border border-[#4B6898] bg-[#4B6898] text-white shadow-sm"
                : "text-[#1E1E1E] hover:bg-black/5"
            }`}
          >
            {tabs[key]}
          </button>
        ))}
      </motion.div>

      <div dir="rtl" className="relative mx-auto max-w-5xl">
        {/* Decorative dashed connectors */}
        <div className="pointer-events-none absolute inset-0 w-full hidden lg:block">
          {Array.from({ length: steps.length - 1 }).map((_, i) => {
            const patternIndex = i % CONNECTOR_PATTERNS.length;
            const pattern = CONNECTOR_PATTERNS[patternIndex];
            const rowHeight = 100 / steps.length;
            const isThirdLine = patternIndex === 2;
            const top =
              rowHeight * (i + 0.5) + (isThirdLine ? rowHeight * 0.12 : 0);
            return (
              <svg
                key={i}
                viewBox={pattern.viewBox}
                preserveAspectRatio="none"
                fill="none"
                className={`absolute   left-[25%] -translate-x-[50%]  ${
                  isThirdLine
                    ? "w-[50%] -right-[200px]"
                    : patternIndex === 1
                      ? "w-[50%] -right-7"
                      : " w-[33%] left-[35%]"
                }`}
                style={{ top: `${top}%`, height: `${rowHeight}%` }}
              >
                <path
                  d={pattern.path}
                  stroke={pattern.color}
                  strokeWidth="2"
                  strokeDasharray="8 8"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            );
          })}
        </div>

        <div className="relative flex flex-col gap-10 lg:gap-36">
          {steps.map((step, i) => {
            const Icon = icons[i];
            const mirrored = i % 2 === 1;
            const enumeration = (
              <div>
                <span
                  className={`absolute top-[16%] h-[74%] w-[5%] bg-[linear-gradient(180deg,#6BCEEE_42%,#4B6898_42%)] ${
                    mirrored
                      ? "right-[17%] rounded-r-full"
                      : "left-[17%] rounded-l-full"
                  }`}
                />
                <span
                  className={`absolute top-[47%] flex h-[18%] w-[25%] items-center justify-center bg-[#4B6898] font-cairo text-sm font-bold text-white ${
                    mirrored
                      ? "-right-[5%] rounded-r-full"
                      : "-left-[5%] rounded-l-full"
                  }`}
                >
                  {step.no}
                </span>
              </div>
            );
            const circle = (
              <div
                className={`relative z-10 flex h-[90px] w-[90px] shrink-0 items-center justify-center rounded-full border border-[#E4E8E7] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.12)] lg:h-24 lg:w-24 
              ${mirrored ? "-mr-4 lg:mr-12" : "-ml-4 lg:ml-12"}
              `}
              >
                <div className="flex h-[92%] w-[92%] items-center justify-center rounded-full border border-[#E4E8E7] bg-[#EDF0F5]">
                  <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full bg-[#4B6898]">
                    <Icon className="text-white" size={26} />
                  </div>
                </div>
              </div>
            );

            const title = (
              <h3 className="text-center text-base font-bold text-[#4B6898] sm:text-xl">
                {step.title}
              </h3>
            );
            const desc = (
              <p className="max-w-[240px] text-center text-sm text-[#2D2D2D] sm:text-base">
                {step.desc}
              </p>
            );
            const divider = (
              <span className="h-12 w-px shrink-0 bg-line sm:h-16" />
            );
            const hasItems = Array.isArray(step.items);
            const isOpen = openIndex === i;
            const revealHandlers = hasItems
              ? supportsHover
                ? {
                    onMouseEnter: () => setOpenIndex(i),
                    onMouseLeave: () =>
                      setOpenIndex((cur) => (cur === i ? null : cur)),
                    onFocus: () => setOpenIndex(i),
                    onBlur: () =>
                      setOpenIndex((cur) => (cur === i ? null : cur)),
                  }
                : {
                    onClick: () =>
                      setOpenIndex((cur) => (cur === i ? null : i)),
                  }
              : {};

            const card = hasItems ? (
              <motion.div
                {...revealHandlers}
                tabIndex={0}
                role="button"
                aria-expanded={isOpen}
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.99 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className={`relative flex-1 cursor-pointer select-none outline-none ${mirrored ? "-mr-8" : "-ml-8"}`}
              >
                <NotchedCardShape mirrored={mirrored} />
                {/* الشكل الأبيض يبدأ وينتهي بنسبة من ارتفاع البطاقة (≈4.4% أعلى و≈6% أسفل)
                    فمع البطاقة المفتوحة الطويلة يكبر الفراغ — حشوة أكبر كي لا يخرج النص عنه */}
                <div className={`relative z-10 flex min-h-24 flex-col items-center justify-center gap-2 px-8 font-cairo lg:min-h-28 sm:px-12 ${isOpen ? "pt-8 pb-10" : "py-5"}`}>
                  {title}
                  <AnimatePresence initial={false} mode="wait">
                    {isOpen ? (
                      <motion.ul
                        key="items"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: "easeInOut" }}
                        className="flex w-full flex-col gap-1.5 overflow-hidden"
                      >
                        {step.items.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-sm text-[#2D2D2D] sm:text-base"
                          >
                            <CheckCircle2
                              size={16}
                              className="mt-0.5 shrink-0 text-[#6BCEEE]"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </motion.ul>
                    ) : (
                      <motion.span
                        key="hint"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#4B6898]/70"
                      >
                        <motion.span
                          animate={{ x: [0, 3, 0] }}
                          transition={{
                            duration: 1.4,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                        >
                          <MousePointerClick size={14} />
                        </motion.span>
                        {supportsHover
                          ? t("home.hoverHint")
                          : t("home.tapHint")}
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span
                    className={`absolute top-[4.5%] h-[89.5%] w-[3%] bg-[linear-gradient(180deg,#6BCEEE_42%,#4B6898_42%)] ${
                      mirrored
                        ? "left-[0%] rounded-l-full"
                        : "right-[0%] rounded-r-full"
                    }`}
                  />
                  <span
                    className={`absolute top-1/2 flex h-5 w-[8%] -translate-y-1/2 items-center justify-center bg-[#4B6898] font-cairo text-sm font-bold text-white ${
                      mirrored
                        ? "left-[0%] rounded-r-full"
                        : "right-[0%] rounded-l-full"
                    }`}
                  >
                    {step.no}
                  </span>
                </div>
              </motion.div>
            ) : (
              <div
                className={`relative h-24 flex-1 lg:h-28 ${mirrored ? "-mr-8" : "-ml-8"}`}
              >
                <NotchedCardShape mirrored={mirrored} />
                <div className="relative z-10 flex h-full items-center justify-center gap-4 px-6 font-cairo sm:gap-6 sm:px-10">
                  {mirrored ? (
                    <>
                      {title}
                      {divider}
                      {desc}
                      <span
                        className={`absolute top-1 h-[90%] w-[3%]  bg-[linear-gradient(180deg,#6BCEEE_42%,#4B6898_42%)] ${
                          mirrored
                            ? "left-[0%] rounded-l-full"
                            : "right-[0 %] rounded-r-full"
                        }`}
                      />
                      <span
                        className={`absolute top-[47%] flex h-[18%] w-[8%] items-center justify-center bg-[#4B6898] font-cairo text-sm font-bold text-white ${
                          mirrored
                            ? "left-[0%] rounded-r-full"
                            : "right-[0%] rounded-l-full"
                        }`}
                      >
                        {step.no}
                      </span>
                    </>
                  ) : (
                    <>
                      {desc}
                      {divider}
                      {title}
                      <span
                        className={`absolute top-1 h-[90%] w-[3%] bg-[linear-gradient(180deg,#6BCEEE_42%,#4B6898_42%)] ${
                          mirrored
                            ? " left-[0%] rounded-l-full"
                            : "right-[0%] rounded-r-full "
                        }`}
                      />
                      <span
                        className={`absolute top-[47%] flex h-[18%] w-[8%] items-center justify-center bg-[#4B6898] font-cairo text-sm font-bold text-white ${
                          mirrored
                            ? "left-[0%]  rounded-r-full"
                            : " right-[0%] rounded-l-full"
                        }`}
                      >
                        {step.no}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );

            return (
              <motion.div
                key={`${role}-${step.no}`}
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={slideIn(mirrored, 40)}
                className="flex"
              >
                <div
                  className={`flex flex-row-reverse w-full items-center lg:w-[58%] ${mirrored ? "mr-auto" : "ml-auto"}`}
                >
                  {mirrored ? (
                    <>
                      {card}
                      {circle}
                    </>
                  ) : (
                    <>
                      {circle}
                      {card}
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- Testimonials ---------- */

/** "طالب صف 12 — المنهج الوطني" أو ما توفّر منهما فقط — لا سطر إطلاقاً إن غاب الاثنان */
function studentMetaLabel(item) {
  const parts = [];
  if (item.studentGrade) parts.push(`صف ${item.studentGrade}`);
  if (item.curriculumName) parts.push(item.curriculumName);
  return parts.length ? parts.join(" — ") : null;
}

/**
 * تقييمات حقيقية يختارها الأدمن يدوياً من لوحة التحكم (FeaturedReviewsManager)
 * — بديل التقييمات الوهمية الثابتة سابقاً. لا بيانات بديلة: القسم لا يظهر
 * إطلاقاً ما لم يختر الأدمن تقييمات فعلية.
 */
export function Testimonials() {
  const t = useT();
  const { data: testimonials } = useFeaturedReviews();
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const gridRef = useStaggerReveal({
    selector: ".testimonial-card",
    start: "top 80%",
    y: 60,
    scale: 0.96,
    opacity: 0,
    stagger: 0.12,
    duration: 0.7,
    ease: "power3.out",
  });

  const updateScrollState = () => {
    const el = gridRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const scrolled = Math.abs(el.scrollLeft);
    setCanScrollPrev(scrolled > 4);
    setCanScrollNext(scrolled < maxScroll - 4);
  };

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return undefined;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [testimonials]);

  const scrollByCards = (direction) => {
    const el = gridRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.9;
    el.scrollBy({ left: direction * -amount, behavior: "smooth" });
  };

  if (!testimonials?.length) return null;

  return (
    <section className="container-app mt-20">
      <SplitWords
        as="h2"
        className="text-center font-bold text-2xl text-ink mb-10"
        y={40}
        stagger={0.08}
        duration={0.9}
        ease="power3.out"
        start="top 85%"
      >
        {t("home.testimonialsTitle")}
      </SplitWords>

      <div className="relative md:px-12">
        {canScrollPrev && (
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            aria-label="السابق"
            className="absolute start-0 top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-line/60 bg-white text-primary shadow-md transition-colors hover:border-primary/40 md:flex"
          >
            <ChevronRight size={28} strokeWidth={3} />
          </button>
        )}

        <div
          ref={gridRef}
          className={`no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 ${
            testimonials.length < 4 ? "justify-center" : ""
          }`}
        >
          {testimonials.map((item) => (
          <motion.div
            key={item.id}
            className="testimonial-card h-full w-[85vw] shrink-0 snap-start sm:w-[340px]"
            whileHover={{
              y: -6,
              transition: {
                type: "spring",
                stiffness: 300,
                damping: 22,
              },
            }}
          >
            <Card className="p-6 h-full min-h-[280px] flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <Quote className="text-primary/25" size={28} />
              </div>

              <p className="text-sm text-ink-soft leading-relaxed mb-5 flex-1 line-clamp-3">
                {item.comment}
              </p>

              <div className="flex items-center justify-between pt-3">
                <StarRating value={item.rating} size={13} />

                <div className="text-start">
                  <div className="text-[11px] text-ink-soft">
                    {t("home.testimonialTeacherLabel")}
                  </div>
                  <div className="text-sm font-semibold text-ink">{item.teacherName}</div>
                  <div className="text-xs text-ink-soft">
                    {t("home.testimonialByPrefix")} {item.studentName}
                    {studentMetaLabel(item) ? ` — ${studentMetaLabel(item)}` : ""}
                  </div>
                </div>
              </div>

              {item.teacherSlug && (
                <Link
                  to={`/teacher/${item.teacherSlug}`}
                  className="group/visit mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-primary/20 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
                >
                  زيارة صفحة {item.teacherName}
                  <ArrowLeft
                    size={14}
                    className="transition-transform duration-300 group-hover/visit:-translate-x-1"
                  />
                </Link>
              )}
            </Card>
          </motion.div>
          ))}
        </div>

        {canScrollNext && (
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            aria-label="التالي"
            className="absolute end-0 top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-line/60 bg-white text-primary shadow-md transition-colors hover:border-primary/40 md:flex"
          >
            <ChevronLeft size={28} strokeWidth={3} />
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------- CTA ---------- */
import { BackgroundParticles } from "@/motion/components";

export function CTASection() {
  const t = useT();
  const content = usePageContentText("home");
  const navigate = useNavigate();

  return (
    <section className="container-app mt-20 relative">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={scaleIn}
        className="relative overflow-hidden rounded-[24px] bg-[#4B6898] px-6 py-10 lg:min-h-[241px] lg:px-16 lg:py-0 group"
        style={{
          boxShadow:
            "0px 1px 5px rgba(0,0,0,0.1), inset 4px 4px 2px #5A75A2, inset -4px -4px 2px #5A75A2",
        }}
      >
        <BackgroundParticles count={15} color="bg-white/20" />

        {/* Soft scrolling breathing glow */}
        <motion.div
          animate={{ x: ["-10%", "10%", "-10%"], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(107,206,238,0.25)_0%,transparent_60%)] blur-2xl z-0"
        />

        <motion.img
          variants={slideIn(false, 60)}
          animate={{ y: [-5, 5, -5] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          src="/hero-cta-illustration.webp"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute left-4 top-0 hidden w-[220px] lg:block lg:left-10 lg:w-[280px] z-10"
        />
        <motion.div
          variants={staggerContainer(0.12)}
          className="relative z-10 mx-auto flex max-w-md flex-col items-center gap-6 py-4 text-center lg:mx-0 lg:ml-auto lg:mr-24 lg:max-w-[547px] lg:items-start lg:py-[25px] lg:text-start"
        >
          <motion.div variants={fadeUp} className="flex flex-col gap-0.5">
            <h2 className="font-cairo text-2xl font-bold leading-snug text-white lg:text-[32px] lg:leading-[60px]">
              {content("cta.title", t("home.ctaTitle"))}
            </h2>
            <p className="font-cairo text-sm font-medium text-white lg:text-lg lg:leading-[34px]">
              {content("cta.subtitle", t("home.ctaSubtitle"))}
            </p>
          </motion.div>
          <motion.button
            variants={fadeUp}
            whileHover={{
              scale: 1.05,
              boxShadow: "0 0 20px rgba(255,255,255,0.4)",
            }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={() => navigate("/search")}
            className="group/btn flex items-center justify-center gap-2.5 rounded-xl border border-white bg-white px-8 py-2.5 font-cairo text-sm font-medium text-[#4B6898] transition-all relative overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-2.5">
              {content("cta.button", t("home.ctaButton"))}
              <Target
                size={24}
                className="transition-transform duration-300 group-hover/btn:scale-110"
              />
            </span>
            <div className="absolute inset-0 bg-white/20 blur-md transform -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700 ease-in-out" />
          </motion.button>
        </motion.div>
      </motion.div>
    </section>
  );
}
