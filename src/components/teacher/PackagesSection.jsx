import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Ban,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Gift,
  GraduationCap,
  Hourglass,
  Layers,
  Loader2,
  MessageCircle,
  Package,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { Drawer } from "@/components/ui/Drawer";
import { Pagination } from "@/components/dashboard/Pagination";
import { useNow } from "@/hooks/useNow";
import { useAuth } from "@/hooks/useAuth";
import { useStartConversation } from "@/hooks/useChat";
import { useT } from "@/hooks/useT";
import { useCurrencyStore } from "@/store";
import { convertPrice } from "@/lib/currency";
import { formatDate, formatDateTime } from "@/lib/formatters";
import { timeLeft } from "@/lib/pendingActions";
import { gradeNumberByName, gradePrefixByName } from "@/lib/curriculumGradeConvert";

function formatGradesForCurriculum(curriculumName, grades, defaultPrefix) {
  const prefix = gradePrefixByName(curriculumName, defaultPrefix);
  const numbers = grades.map((g) => gradeNumberByName(curriculumName, g));
  return `${prefix} ${numbers.join("، ")}`;
}

/**
 * الصف المخزَّن بالباقة كانوني موحَّد دائماً — بس عرضه هون يتبدّل حسب مصطلح
 * كل منهج مرتبط فيها. منهج واحد أو بلا منهج: سطر واحد متل اليوم بالضبط.
 * أكتر من منهج بنفس الباقة (حالة حقيقية موجودة): سطر منفصل لكل منهج بمصطلحه
 * الخاص — نفس الصف الكانوني ممكن يتسمّى مختلف كلياً حسب المنهج (Year 10
 * بريطاني = Grade 9 أمريكي)، فعرضه مرة وحدة بس كان رح يضلّل نص الطلاب.
 */
export function gradesDisplay(pkg, defaultPrefix) {
  if (!pkg.grades?.length) return null;
  const grades = [...pkg.grades].map(Number).sort((a, b) => a - b);
  const curricula = pkg.curricula ?? [];
  if (curricula.length <= 1) {
    return formatGradesForCurriculum(curricula[0], grades, defaultPrefix);
  }
  return curricula.map((name) => `${name}: ${formatGradesForCurriculum(name, grades, defaultPrefix)}`).join("   —   ");
}

/**
 * شريحة واحدة لكل منهج فيها اسمه وصفوفه سوا — بدل ما يظهر اسم المنهج مرتين
 * (مرة بسطر "الوزاري: الصف..." ومرة تانية ببطاقة منفصلة تحته بنفس الاسم).
 */
export function curriculumChips(pkg, defaultPrefix) {
  const curricula = pkg.curricula ?? [];
  if (!curricula.length) return [];
  const grades = pkg.grades?.length ? [...pkg.grades].map(Number).sort((a, b) => a - b) : null;
  return curricula.map((name) => ({
    name,
    gradesText: grades ? formatGradesForCurriculum(name, grades, defaultPrefix) : null,
  }));
}

/**
 * ملاحظة اسم خانة المادة (مثلاً "علوم متقدمة"، "أمريكي - عالمي") — تظهر بس
 * للمناهج يلي فعلاً إلها خانة مصنَّفة لهاد المزيج (subject_id + grades)، منهج
 * واحد أو أكتر بنفس الباقة ممكن يختلفوا (واحد إله خانة والتاني لأ).
 */
function subjectSlotNote(pkg) {
  const curricula = pkg.curricula ?? [];
  const labels = pkg.subjectSlotLabels ?? [];
  const parts = curricula
    .map((name, i) => (labels[i] ? `${name}: ${labels[i]}` : null))
    .filter(Boolean);
  return parts.length ? `(${parts.join("، ")})` : null;
}

const CURRENCY_SYMBOL = { USD: "$", EUR: "€", GBP: "£", AED: "د.إ" };

/** Rotating gradient palette — assigned by card position, so it's varied per card but stable across re-renders */
export const CARD_GRADIENTS = [
  "linear-gradient(135deg, #6498F2E6 0%, #255CB6E6 100%)",
  "linear-gradient(135deg, #C889F7E6 0%, #7B41B0E6 100%)",
  "linear-gradient(135deg, #70EADAE6 0%, #15879CE6 100%)",
  "linear-gradient(135deg, #FDBCD6E6 0%, #D5438CE6 100%)",
  "linear-gradient(135deg, #A0DDFDE6 0%, #2F88E3E6 100%)",
  "linear-gradient(135deg, #EA8E9DE6 0%, #CC2A55E6 100%)",
];

/** مساري الموجة الزخرفية بخلفية كل كارد باقة — من التصميم المرجعي بالضبط، بنفس viewBox 0 0 564 392 */
const CARD_WAVE_PATH_1 = "M0 0H360 C326 38 286 78 245 119 C174 188 123 238 0 250Z";
const CARD_WAVE_PATH_2 = "M0 278 C100 273 157 245 229 218 C332 179 421 195 564 244 V392H0Z";

/** أيقونة نجوم متلألئة (نجمة كبيرة + صغيرتين) — زخرفة خلفية للباقة "المميزة" */
function SparkleBurstIcon({ size = 24, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M7.657 6.247c.11-.33.576-.33.686 0l.645 1.937a2.89 2.89 0 0 0 1.829 1.828l1.936.645c.33.11.33.576 0 .686l-1.937.645a2.89 2.89 0 0 0-1.828 1.829l-.645 1.936a.361.361 0 0 1-.686 0l-.645-1.937a2.89 2.89 0 0 0-1.828-1.828l-1.937-.645a.361.361 0 0 1 0-.686l1.937-.645a2.89 2.89 0 0 0 1.828-1.828l.645-1.937zM3.794 1.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387A1.734 1.734 0 0 0 4.593 5.69l-.387 1.162a.217.217 0 0 1-.412 0L3.407 5.69A1.734 1.734 0 0 0 2.31 4.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387A1.734 1.734 0 0 0 3.407 2.31l.387-1.162zM10.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.156 1.156 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.156 1.156 0 0 0-.732-.732L9.1 2.137a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732L10.863.1z" />
    </svg>
  );
}

/** أيقونة وسم خصم (تاغ) — زخرفة خلفية الباقة "المميزة" فقط */
function TagDiscountIcon({ size = 24, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M386.251,134.696c-1.36,0-2.738-0.307-4.027-0.96c-4.43-2.228-6.22-7.628-3.992-12.062c25.914-51.481,62.416-101.168,72.294-111.042C457.342,3.817,466.387,0.039,476.01,0c0.044,0,0.097,0,0.149,0c9.588,0,18.58,3.72,25.335,10.479c3.509,3.509,3.509,9.197,0,12.703c-3.509,3.509-9.194,3.509-12.703,0c-3.387-3.387-8.097-5.242-12.711-5.216c-4.843,0.022-9.404,1.93-12.851,5.373c-7.22,7.216-42.809,54.482-68.942,106.414C392.708,132.889,389.541,134.696,386.251,134.696z" />
      <path d="M413.209,53.898H289.892c-14.294,0-28.003,5.678-38.111,15.786L5.283,316.181c-7.017,7.016-7.017,18.391,0,25.407l165.149,165.149c7.017,7.017,18.391,7.017,25.407,0l246.497-246.498c10.108-10.107,15.786-23.816,15.786-38.111V98.812C458.124,74.007,438.014,53.898,413.209,53.898z M405.316,144.816c-10.525,10.525-27.588,10.525-38.111,0c-10.525-10.525-10.525-27.587,0-38.111s27.588-10.525,38.111,0S415.84,134.293,405.316,144.816z" />
      <path d="M32.246,343.144L278.742,96.646c10.108-10.107,23.817-15.786,38.111-15.786H440.17c5.343,0,10.394,1.094,15.147,2.805c-6.234-17.315-22.646-29.767-42.109-29.767H289.892c-14.294,0-28.003,5.678-38.111,15.786L5.283,316.181c-7.017,7.016-7.017,18.391,0,25.407l26.962,26.962C25.229,361.536,25.229,350.16,32.246,343.144z" />
      <path d="M386.269,134.696c-3.29,0-6.456-1.807-8.035-4.947c-2.228-4.43-0.439-9.83,3.992-12.062c51.924-26.12,99.19-61.718,106.41-68.939c3.447-3.447,5.352-8.009,5.377-12.851c0.018-4.816-1.834-9.33-5.219-12.715s-8.097-5.242-12.711-5.216c-4.843,0.022-9.404,1.93-12.851,5.373c-3.509,3.509-9.194,3.509-12.703,0c-3.509-3.504-3.509-9.194,0-12.703C457.343,3.816,466.387,0.039,476.011,0c0.044,0,0.097,0,0.149,0c9.588,0,18.58,3.72,25.335,10.479c6.799,6.794,10.518,15.847,10.483,25.488c-0.044,9.618-3.816,18.668-10.641,25.484c-9.869,9.878-59.565,46.389-111.042,72.289C389.006,134.389,387.62,134.696,386.269,134.696z" />
      <path d="M242.533,369.643c-6.202,0-11.229-5.027-11.229-11.229V180.563c0-6.202,5.027-11.229,11.229-11.229s11.229,5.027,11.229,11.229v177.852C253.762,364.617,248.735,369.643,242.533,369.643z" />
      <path d="M179.012,307.666c-10.193,0-19.782-3.974-26.993-11.185c-7.211-7.207-11.185-16.795-11.185-26.993c0-10.198,3.974-19.786,11.185-26.997c7.211-7.207,16.799-11.18,26.993-11.18c10.202,0,19.791,3.974,26.993,11.189c7.211,7.207,11.185,16.795,11.185,26.988c0,10.198-3.974,19.786-11.185,26.997C198.803,303.692,189.215,307.666,179.012,307.666z M179.012,253.768c-4.193,0-8.141,1.636-11.114,4.606c-2.973,2.97-4.606,6.917-4.606,11.114c0,4.197,1.632,8.145,4.606,11.111c5.948,5.952,16.282,5.925,22.229,0.009c2.973-2.973,4.606-6.921,4.606-11.119c0-4.197-1.632-8.145-4.606-11.111c0-0.004,0-0.004,0-0.009C187.153,255.404,183.214,253.768,179.012,253.768z" />
      <path d="M306.054,307.666c-10.202,0-19.791-3.974-26.993-11.189c-7.211-7.202-11.185-16.79-11.185-26.988c0-10.198,3.974-19.786,11.185-26.997c7.202-7.207,16.79-11.18,26.993-11.18c10.193,0,19.782,3.974,26.993,11.185c7.211,7.211,11.185,16.795,11.185,26.993c0,10.198-3.974,19.786-11.185,26.997C325.835,303.692,316.247,307.666,306.054,307.666z M306.054,253.768c-4.202,0-8.141,1.636-11.114,4.602c-2.973,2.973-4.606,6.921-4.606,11.119c0,4.197,1.632,8.145,4.606,11.111c5.948,5.943,16.282,5.957,22.229,0.004c2.973-2.97,4.606-6.917,4.606-11.114c0-4.197-1.632-8.145-4.606-11.111c0-0.004,0-0.004,0-0.004C314.195,255.404,310.248,253.768,306.054,253.768z" />
    </svg>
  );
}

/** أيقونة دائرة خصم (علامة %) — بجانب وسم "مميزة مخفضة" */
function DiscountCircleIcon({ size = 24, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M168.015,117.138c-32.074,0-56.601,13.585-56.601,50.941v53.583c0,37.357,24.527,50.941,56.601,50.941c31.697,0,56.601-13.584,56.601-50.941v-53.583C224.616,130.722,199.712,117.138,168.015,117.138z M186.883,221.662c0,12.453-7.169,18.112-18.867,18.112s-18.49-5.661-18.49-18.112v-53.583c0-12.453,6.792-18.112,18.49-18.112s18.867,5.661,18.867,18.112V221.662z" />
      <path d="M319.329,101.667c-6.792,0-12.829,3.019-15.848,9.433L171.035,383.164c-1.133,2.264-1.887,4.906-1.887,7.17c0,9.433,8.301,19.999,21.132,19.999c7.17,0,14.339-3.773,16.979-9.434l132.824-272.063c1.131-2.264,1.509-4.906,1.509-7.17C341.592,109.592,329.894,101.667,319.329,101.667z" />
      <path d="M341.214,238.643c-32.073,0-56.6,13.584-56.6,50.941v53.583c0,37.357,24.527,50.941,56.6,50.941c31.697,0,56.601-13.584,56.601-50.941v-53.583C397.816,252.227,372.912,238.643,341.214,238.643z M360.082,343.166c0,12.453-7.17,18.112-18.868,18.112s-18.489-5.661-18.489-18.112v-53.583c0-12.453,6.792-18.112,18.489-18.112c11.698,0,18.868,5.661,18.868,18.112V343.166z" />
      <path d="M256,0C114.509,0,0,114.497,0,256c0,141.49,114.497,256,256,256c141.489,0,256-114.497,256-256C512,114.512,397.503,0,256,0z M256,478.657c-122.773,0-222.657-99.883-222.657-222.657S133.227,33.343,256,33.343S478.657,133.227,478.657,256S378.773,478.657,256,478.657z" />
    </svg>
  );
}

/** أيقونة بريق متناثر (ثلاث نجمات مخطّطة + نقطتين) — زخرفة خلفية ثانوية للباقة "المميزة" */
function SparkleScatterIcon({ size = 24, strokeWidth = 2, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M17.9,9.9c-4.6,0.9-6,2.3-6.9,6.9c-0.9-4.6-2.3-6-6.9-6.9C8.7,9,10.1,7.6,11,3C11.9,7.6,13.3,9,17.9,9.9z" />
      <path d="M21.8,25c-3.2,0.6-4.1,1.6-4.8,4.8c-0.6-3.2-1.6-4.1-4.8-4.8c3.2-0.6,4.1-1.6,4.8-4.8C17.6,23.4,18.6,24.4,21.8,25z" />
      <path d="M29,15c-2.6,0.5-3.4,1.3-3.9,3.9c-0.5-2.6-1.3-3.4-3.9-3.9c2.6-0.5,3.4-1.3,3.9-3.9C25.6,13.7,26.4,14.5,29,15z" />
      <line x1="5" y1="23" x2="5" y2="23" />
      <line x1="28" y1="6" x2="28" y2="6" />
    </svg>
  );
}

function buildSubjectGradientMap(packages = []) {
  const subjects = [
    ...new Set(
      packages.map((pkg) => String(pkg.subject ?? "").trim()).filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, "ar"));

  return Object.fromEntries(
    subjects.map((subject, index) => [
      subject.toLowerCase(),
      CARD_GRADIENTS[index % CARD_GRADIENTS.length],
    ]),
  );
}

/** ألوان الهوية البصرية للباقات */
export const BRAND_SUBJECT_GRADIENTS = [
  "linear-gradient(135deg, #38BDF8E6 0%, #0284C7E6 100%)",
  "linear-gradient(135deg, #8B7BEAE6 0%, #4E3FB0E6 100%)",
  "linear-gradient(135deg, #34C3B8E6 0%, #2E8FC0E6 100%)",
  "linear-gradient(135deg, #E0607AE6 0%, #B33B63E6 100%)",
  "linear-gradient(135deg, #D9B44AE6 0%, #A67C1EE6 100%)",
  "linear-gradient(135deg, #30779EE6 0%, #1A4156E6 100%)",
  "linear-gradient(135deg, #9C27B0E6 0%, #551560E6 100%)",
  "linear-gradient(135deg, #3F6FAEE6 0%, #254268E6 100%)",
];

/** المجانية والحرة تحتفظان بألوانهما الخاصة */
export const TRIAL_GRADIENT =
  "linear-gradient(135deg, #10B981E6 0%, #047857E6 100%)";

export const FLEXIBLE_GRADIENT =
  "linear-gradient(135deg, #0EA5E9E6 0%, #6D28D9E6 100%)";

export const CAMPAIGN_GRADIENT =
  "linear-gradient(135deg, #F59E0BE6 0%, #B45309E6 100%)";

/** الباقة "المميزة" يضعها الأدمن — لون ذهبي مميز يطغى على لون المادة الاعتيادي */
export const FEATURED_GRADIENT =
  "linear-gradient(135deg, #FEE592E6 0%, #C47910E6 100%)";

/** استخراج لون ثابت للمادة */
function getSubjectGradient(subject) {
  if (!subject) return BRAND_SUBJECT_GRADIENTS[0];

  let hash = 0;
  const key = String(subject).trim().toLowerCase();

  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }

  return BRAND_SUBJECT_GRADIENTS[hash % BRAND_SUBJECT_GRADIENTS.length];
}

/** تحديد لون الباقة */

export function gradientForPackage(pkg, index, subjectGradientMap = {}) {
  if (pkg.isTrial) return TRIAL_GRADIENT;
  if (pkg.isFlexible) return FLEXIBLE_GRADIENT;
  if (pkg.isFeatured) return FEATURED_GRADIENT;

  const subject = String(pkg.subject ?? "")
    .trim()
    .toLowerCase();

  return (
    subjectGradientMap[subject] ??
    CARD_GRADIENTS[Math.max(index, 0) % CARD_GRADIENTS.length]
  );
}

/**
 * اسم الباقة كـslug بلا فراغات — روابط المشاركة تستخدمه بدل id الرقمي، كي يبقى
 * اسم الباقة مقروءاً بالرابط بدل % ترميز الـencodeURIComponent، وبنفس الوقت
 * يبقى الرابط "كلمة وحدة" فما تطبيقات التواصل (واتساب مثلاً) توقف التعرّف على
 * الرابط عند أول فراغ — المسافات تتحول لـ"-" بدل ما تُترك فراغات حرفية.
 */
function slugifyPackageTitle(title) {
  return (title ?? "")
    .trim()
    .replace(/[\s]+/g, "-")
    .replace(/[?#&%/]/g, "");
}

/** "50 $" — number then symbol, matching the design */
export function priceLabel(amountUSD, code) {
  const value = convertPrice(amountUSD ?? 0, code).toLocaleString("en-US");
  return `${value} ${CURRENCY_SYMBOL[code] ?? code}`;
}

/** ألوان هويّتنا الأصلية بصيغة صلبة (مش غراديانت) — تنفع كنص/حدود/خلفية زر */
const BRAND_SOLID_PALETTE = ["#3B5998", "#C2185B", "#7E57C2", "#2FA8CC"];

/**
 * لون صلب ثابت لكل باقة (بالاعتماد على id الباقة، مش ترتيبها)، مستخدَم بأي
 * مكان يحتاج نفس الباقة نفس اللون بالضبط (سكرول الباقات المصغّر، وبطاقة
 * "الباقة المختارة" بدرج الحجز) — بخلاف gradientForPackage يلي بيتغيّر حسب
 * ترتيب الباقة بقائمتها.
 */
export function solidColorForPackage(pkg, index) {
  const key = String(pkg?.id ?? index);
  let hash = 0;
  for (let i = 0; i < key.length; i += 1)
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return BRAND_SOLID_PALETTE[hash % BRAND_SOLID_PALETTE.length];
}

/** الحرة: "من 2 إلى 10 جلسة"، والثابتة عدد جلساتها */
function sessionsLabel(pkg, t) {
  return pkg.isFlexible && pkg.maxSessions
    ? t("teacher.flexibleSessionsRange")
        .replace("{min}", pkg.sessionsCount)
        .replace("{max}", pkg.maxSessions)
    : `${pkg.sessionsCount} ${t("teacher.sessionsCountLabel")}`;
}

/**
 * Group packages have no recurring weekly pattern — the teacher picks an
 * explicit calendar date per session, so `schedules` is a flat list of
 * {date, start_time} sorted ascending.
 */
function scheduleDates(schedules) {
  return [...(schedules ?? [])]
    .map((s) => s.date)
    .filter(Boolean)
    .sort();
}

/** رابط الحجز في لوحة الطالب — نفس معرّف `booking-{id}` الذي تبنيه قائمة باقاتي */
function bookingDetailsPath(bookingId) {
  return `/dashboard/student/packages/booking-${bookingId}`;
}

/**
 * وضع الطالب مع الباقة كما يعرضه الباك (my_booking / trial_used / campaign_right_used):
 * awaitingTeacher | awaitingPayment | subscribed | rightUsed | null (يحجز عادياً).
 * مهلة الدفع التي انقضت أثناء بقاء الصفحة مفتوحة تُعامَل كأن لا حجز — الباك لا يمنعها.
 */
function viewerState(pkg, now) {
  const booking = pkg.myBooking;
  if (booking?.status === "pending_teacher_confirmation")
    return "awaitingTeacher";
  if (booking?.status === "pending_payment") {
    return booking.holdExpiresAt &&
      new Date(booking.holdExpiresAt).getTime() <= now
      ? null
      : "awaitingPayment";
  }
  if (booking) return "subscribed";
  if (pkg.trialUsed || pkg.campaignRightUsed) return "rightUsed";
  return null;
}

const STATE_BADGE = {
  awaitingTeacher: {
    icon: Hourglass,
    key: "teacher.myBooking.awaitingTeacherBadge",
    color: "text-[#B45309]",
  },
  awaitingPayment: {
    icon: CreditCard,
    key: "teacher.myBooking.awaitingPaymentBadge",
    color: "text-primary",
  },
  subscribed: {
    icon: CheckCircle2,
    key: "teacher.myBooking.subscribedBadge",
    color: "text-success",
  },
};

const STATE_CTA = {
  awaitingTeacher: "teacher.myBooking.viewRequest",
  awaitingPayment: "teacher.myBooking.completePayment",
  subscribed: "teacher.myBooking.viewSubscription",
};

/** سطر التفصيل تحت العنوان — الموعد المطلوب / مهلة الدفع / الجلسات المتبقية */
function stateDetail(t, state, booking, now) {
  if (state === "awaitingTeacher" && booking.requestedAt) {
    return t("teacher.myBooking.requestedAt").replace(
      "{date}",
      formatDateTime(booking.requestedAt),
    );
  }
  if (state === "awaitingPayment" && booking.holdExpiresAt) {
    return timeLeft(
      t,
      booking.holdExpiresAt,
      now,
      "dashboard.pendingActions.paymentTimeLeft",
    ).text;
  }
  if (state === "subscribed" && booking.sessionsRemaining != null) {
    return t("teacher.myBooking.sessionsRemaining").replace(
      "{n}",
      booking.sessionsRemaining,
    );
  }
  return null;
}

/* ─────────────────────────── Details drawer ─────────────────────────── */

/** One info row — icon in a soft primary circle + label, same rhythm as the booking drawer's own rows */
function DetailRow({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line p-3 text-sm text-ink">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
        <Icon size={16} />
      </span>
      <span className="text-start">{children}</span>
    </div>
  );
}

/** نسخ رابط مباشر للباقة — فتحه من أي مكان آخر يفتح صفحة المعلم ودرّج هذه الباقة تلقائياً (راجع useEffect أدنى PackagesSection) */
/** أيقونة سهم مشاركة/إعادة توجيه */
function ShareArrowIcon({ size = 24, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M590.3872 924.16a61.44 61.44 0 0 1-61.44-61.44v-174.3872c-161.1776-1.3312-279.4496 62.6176-370.5344 199.3728a64.9216 64.9216 0 0 1-78.1824 25.088 64.9728 64.9728 0 0 1-42.1888-70.5024c25.9584-192.8704 100.7104-338.8928 222.1568-433.9712C351.6416 336.6912 452.5568 307.9168 528.896 296.96V145.6128a61.44 61.44 0 0 1 105.984-42.6496l335.0016 358.7584a61.44 61.44 0 0 1 0 85.0432l-334.4896 358.4a61.44 61.44 0 0 1-45.0048 18.9952z" />
    </svg>
  );
}

function ShareButton({ url, corner = "left-3 top-3" }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const copy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(t("teacher.sharePackage"), url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? t("teacher.sharePackageCopied") : t("teacher.sharePackage")}
      title={copied ? t("teacher.sharePackageCopied") : t("teacher.sharePackage")}
      className={`absolute z-20 flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm transition-colors hover:bg-white/30 ${corner}`}
    >
      {copied ? (
        <Check size={14} strokeWidth={2.75} />
      ) : (
        <ShareArrowIcon size={13} />
      )}
      {copied ? t("teacher.sharePackageCopied") : t("teacher.shareLabel")}
    </button>
  );
}

/** شريط زاوية قطري — نفس مبدأ شرائط "تخفيض" الكلاسيكية، بس بلون ذهبي يطابق هوية الباقة المميزة */
function FeaturedCornerRibbon() {
  const t = useT();
  return (
    <div className="pointer-events-none absolute -right-14 top-6 z-30 w-[210px] rotate-45 border-y border-dashed border-white/50 bg-[#DC2626] py-2 text-center shadow-md">
      <span className="inline-flex items-center justify-center gap-1.5 text-sm font-bold text-white">
        <DiscountCircleIcon size={17} />
        {t("teacher.featuredBadge")}
      </span>
    </div>
  );
}

function PackageDetailsDrawer({ pkg, onClose }) {
  const t = useT();
  const currency = useCurrencyStore((s) => s.currency);
  const isGroup = pkg?.sessionFormat === "group";
  const dates = pkg && isGroup ? scheduleDates(pkg.schedules) : [];

  return (
    <Drawer open={Boolean(pkg)} onClose={onClose} title={pkg?.title}>
      {pkg && (
        <div className="flex flex-col gap-5 text-start">
          {pkg.subject && (
            <p className="-mt-2 text-sm font-medium text-ink-soft">
              {pkg.subject}
              {subjectSlotNote(pkg) && ` ${subjectSlotNote(pkg)}`}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-pill px-3 py-1.5 text-xs font-semibold ${
                isGroup
                  ? "bg-[#E9F8FC] text-[#6BCEEE]"
                  : "bg-[#FEEDEA] text-[#F74E28]"
              }`}
            >
              {t(`teacher.packageBadge.${isGroup ? "group" : "individual"}`)}
            </span>
            {pkg.isTrial && (
              <span className="rounded-pill bg-[#EAF8EF] px-3 py-1.5 text-xs font-semibold text-[#34C759]">
                {t("teacher.trialBadge")}
              </span>
            )}
            {pkg.isFlexible && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-[#F1EBFF] px-3 py-1.5 text-xs font-semibold text-[#6D28D9]">
                <SlidersHorizontal size={12} />
                {t("teacher.flexibleBadge")}
              </span>
            )}
            {pkg.curricula?.map((c) => (
              <span
                key={c}
                className="rounded-pill bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-soft"
              >
                {c}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            {pkg.sessionsCount != null && (
              <DetailRow icon={Layers}>{sessionsLabel(pkg, t)}</DetailRow>
            )}
            {pkg.durationPerSession != null && (
              <DetailRow icon={Clock}>
                {pkg.durationPerSession} {t("teacher.sessionMinutes")}
              </DetailRow>
            )}
            {isGroup && pkg.capacity != null && (
              <DetailRow icon={Users}>
                {pkg.enrolledCount ?? 0}/{pkg.capacity}{" "}
                {t("teacher.seatsReservedSuffix")}
              </DetailRow>
            )}
            {pkg.grades?.length > 0 && (
              <DetailRow icon={GraduationCap}>
                {gradesDisplay(pkg, t("teacher.gradePrefix"))}
              </DetailRow>
            )}
          </div>

          {dates.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-bold text-ink">
                {t("teacher.scheduleLabel")}
              </h4>
              <div className="flex flex-col gap-2">
                {dates.map((d) => (
                  <div
                    key={d}
                    className="flex items-center gap-3 rounded-2xl border border-line p-3 text-sm text-ink"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                      <CalendarDays size={16} />
                    </span>
                    {formatDate(d)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {pkg.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">
              {pkg.description}
            </p>
          )}

          <div className="flex items-center justify-between rounded-2xl bg-primary-light px-4 py-3.5">
            <span className="text-sm font-bold text-ink">
              {pkg.isFlexible ? t("teacher.startsFrom") : t("booking.total")}
            </span>
            <span className="text-2xl font-bold text-primary">
              {pkg.isTrial
                ? t("teacher.freePackage")
                : priceLabel(pkg.price, currency)}
            </span>
          </div>
        </div>
      )}
    </Drawer>
  );
}

/* ─────────────────────────────── Card ─────────────────────────────── */

function PackageCard({
  pkg,
  index,
  selected,
  onSelect,
  onDetails,
  subjectGradientMap,
  teacherId,
}) {
  const t = useT();
  const navigate = useNavigate();
  const now = useNow();
  const currency = useCurrencyStore((s) => s.currency);
  const isGroup = pkg.sessionFormat === "group";
  const isTrial = pkg.isTrial;
  const state = viewerState(pkg, now);
  const badge = STATE_BADGE[state];
  const detail = badge ? stateDetail(t, state, pkg.myBooking, now) : null;

  const capacity = pkg.capacity ?? 0;
  const enrolled = Math.min(pkg.enrolledCount ?? 0, capacity);
  const reservedPct =
    capacity > 0 ? Math.round((enrolled / capacity) * 100) : 0;
  const isCampaign = pkg.isCampaign;
  const isFlexible = !isTrial && pkg.isFlexible;
  const gradient = gradientForPackage(pkg, index, subjectGradientMap);
  return (
    <div
      style={{ background: gradient }}
      className={`relative z-0 flex min-h-[290px] flex-col overflow-hidden rounded-2xl p-5 text-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition ${
        selected
          ? "ring-4 ring-white/80"
          : isTrial
            ? "ring-2 ring-[#FCD34D] shadow-[0_8px_28px_rgba(16,185,129,0.45)]"
            : isFlexible
              ? "ring-2 ring-[#C4B5FD] shadow-[0_8px_28px_rgba(109,40,217,0.4)]"
              : ""
      }`}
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

      {teacherId && (
        <ShareButton
          url={`${window.location.origin}/teacher/${teacherId}?package=${slugifyPackageTitle(pkg.title)}#packages`}
          corner="left-5 top-5"
        />
      )}

      {isTrial && (
        <>
          {/* هدية كبيرة شفافة في الخلفية — هوية بصرية للجلسة المجانية */}
          <Gift
            size={150}
            strokeWidth={1.25}
            className="pointer-events-none absolute -bottom-6 -left-6 -rotate-12 text-white/15"
            aria-hidden="true"
          />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#FCD34D] px-3 py-1.5 text-xs font-bold text-[#78350F] shadow-md">
            <Sparkles size={13} />
            {t("teacher.trialRibbon")}
          </span>
        </>
      )}

      {isFlexible && (
        <>
          {/* منزلقات كبيرة شفافة في الخلفية — "أنت تحدد العدد" */}
          <SlidersHorizontal
            size={150}
            strokeWidth={1.25}
            className="pointer-events-none absolute -bottom-6 -left-6 -rotate-12 text-white/15"
            aria-hidden="true"
          />
          <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#6D28D9] shadow-md">
            <Sparkles size={13} />
            {t("teacher.flexibleRibbon")}
          </span>
        </>
      )}

      {isCampaign && (
        <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#B45309] shadow-md">
          <Sparkles size={13} />
          {t("campaign.offerRibbon")}
        </span>
      )}

      {pkg.isFeatured && (
        <>
          {/* وسم "مميزة" يضعه الأدمن — شريط زاوية قطري بلا أثر على السعر، بس يُظهر الباقة مختلفة بصرياً (لون الكارد نفسه صار ذهبياً، gradientForPackage) */}
          <FeaturedCornerRibbon />
          <TagDiscountIcon
            size={120}
            className="pointer-events-none absolute bottom-20 left-2 rotate-6 text-white/20"
          />
        </>
      )}

      {/* Session-type badge */}
      <div className={`flex flex-wrap gap-2 ${pkg.isFeatured ? "mr-24" : ""}`}>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm">
          {isGroup ? <Users size={13} /> : <BookOpen size={13} />}
          {t(`teacher.packageBadge.${isGroup ? "group" : "individual"}`)}
        </span>
        {pkg.isTrial && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#34C759]">
            <Gift size={13} />
            {t("teacher.trialBadge")}
          </span>
        )}
        {isFlexible && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6D28D9]">
            <SlidersHorizontal size={13} />
            {t("teacher.flexibleBadge")}
          </span>
        )}
        {badge && (
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow-md ${badge.color}`}
          >
            <badge.icon size={13} />
            {t(badge.key)}
          </span>
        )}
      </div>

      {/* Title + subject — no attendee avatars, just the package's own data */}
      <div className="mt-4">
        <h4
          className={`text-lg font-bold leading-snug text-white ${pkg.isFeatured ? "mr-10" : ""}`}
        >
          {pkg.title}
        </h4>
        {pkg.subject && (
          <p className="text-base font-medium text-white/75">
            {pkg.subject}
            {subjectSlotNote(pkg) && ` ${subjectSlotNote(pkg)}`}
          </p>
        )}
        {isTrial && (
          <p className="mt-1 text-sm font-medium text-white/85">
            {t("teacher.trialTagline")}
          </p>
        )}
        {isCampaign && (
          <p className="mt-1 text-sm font-medium text-white/85">
            {t("campaign.offerTagline")}
          </p>
        )}
        {isFlexible && (
          <p className="mt-1 text-sm font-medium text-white/85">
            {t("teacher.flexibleTagline")}
          </p>
        )}
        {detail && (
          <p className="mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#1E1E1E]">
            <Clock size={13} />
            {detail}
          </p>
        )}
      </div>

      {/* Sessions / duration line — replaces the reference's "N Files" row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-base font-medium text-white/90">
        {pkg.sessionsCount != null && (
          <span className="inline-flex items-center gap-1.5">
            <Layers size={15} />
            {isTrial ? t("teacher.trialOneSession") : sessionsLabel(pkg, t)}
          </span>
        )}
        {pkg.durationPerSession != null && (
          <span className="inline-flex items-center gap-1.5">
            <Clock size={15} />
            {pkg.durationPerSession} {t("teacher.sessionMinutes")}
          </span>
        )}
      </div>

      {/* Group seats — replaces the reference's "Teacher: Name" line with real, varying data */}
      {isGroup && capacity > 0 && (
        <div className="mt-3">
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90">
            <CalendarDays size={15} />
            {enrolled}/{capacity} {t("teacher.seatsReservedSuffix")}
          </span>
          <div className="relative mt-1.5 h-[7px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="absolute right-0 top-0 h-full rounded-full bg-white"
              style={{ width: `${reservedPct}%` }}
            />
          </div>
        </div>
      )}

      {pkg.curricula?.length > 0 && (
        <div className="mt-3 flex flex-col gap-1.5">
          {curriculumChips(pkg, t("teacher.gradePrefix")).map(({ name, gradesText }) => (
            <span key={name} className="inline-flex flex-wrap items-center gap-1.5 text-base font-medium text-white/90">
              <GraduationCap size={15} />
              {name}
              {gradesText && <span className="text-sm font-medium text-white/70">{gradesText}</span>}
            </span>
          ))}
        </div>
      )}

      {/* Bottom block — pinned to the card bottom, price above the buttons */}
      <div className="mt-auto flex flex-col gap-3 pt-4">
        {isTrial ? (
          <span className="inline-flex items-center gap-2 text-2xl font-bold leading-none text-white">
            <Gift size={22} />
            {t("teacher.freePackage")}
          </span>
        ) : isFlexible && pkg.sessionPrice != null ? (
          // الحرة: سعر الجلسة هو الأساس (الطالب يختار العدد)، والحد الأدنى "يبدأ من" تحته
          <span className="flex flex-col gap-1.5">
            <span className="inline-flex items-baseline gap-1.5 text-white">
              <span dir="ltr" className="text-2xl font-bold leading-none">
                {priceLabel(pkg.sessionPrice, currency)}
              </span>
              <span className="text-sm font-medium text-white/80">
                {t("teacher.perSession")}
              </span>
            </span>
            <span className="w-fit rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white/90 ring-1 ring-white/25">
              {t("teacher.startsFrom")}{" "}
              <span dir="ltr">{priceLabel(pkg.price, currency)}</span>
            </span>
          </span>
        ) : (
          <span
            dir="ltr"
            className="text-2xl font-bold leading-none text-white"
          >
            {priceLabel(pkg.price, currency)}
          </span>
        )}

        <div className="flex gap-2">
          {badge ? (
            // حجز قائم — بدل زر حجز ينتهي بخطأ "اشتراك قائم"، يأخذه لحجزه في لوحته
            <button
              type="button"
              onClick={() => navigate(bookingDetailsPath(pkg.myBooking.id))}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-bold transition-opacity hover:opacity-90 ${badge.color}`}
            >
              {t(STATE_CTA[state])}
            </button>
          ) : state === "rightUsed" ? (
            <button
              type="button"
              disabled
              className="flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-2xl bg-white/70 px-2 py-3 text-xs font-semibold text-[#1E1E1E]"
            >
              <Ban size={14} />
              {t(
                pkg.trialUsed
                  ? "teacher.myBooking.trialUsed"
                  : "teacher.myBooking.campaignRightUsed",
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(pkg)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-semibold text-[#1E1E1E] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {selected && <Check size={15} strokeWidth={3} />}
              {isGroup
                ? t("teacher.bookSeat")
                : isTrial
                  ? t("teacher.trialCta")
                  : t("teacher.bookPackage")}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDetails(pkg)}
            className="flex-1 rounded-2xl border border-white/60 py-3 text-sm text-white transition-colors hover:bg-white/10"
          >
            {t("teacher.viewDetails")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * الباقة المجانية بلا مادة أصلاً (subject_id محظور لها عمداً، راجع ValidatesTrialPackage) —
 * فتُعرض كبانر عريض بعرض القسم كاملاً فوق كل شيء، بهوية بصرية مميزة كونها الدافع الأول
 * لتجربة المعلم، لا كباقة عادية ضمن الشبكة.
 */
function TrialBanner({ pkg, selected, onSelect, onDetails, teacherId }) {
  const t = useT();
  const navigate = useNavigate();
  const now = useNow();
  const state = viewerState(pkg, now);
  const badge = STATE_BADGE[state];
  const detail = badge ? stateDetail(t, state, pkg.myBooking, now) : null;

  return (
    <div
      style={{ background: TRIAL_GRADIENT }}
      className={`relative flex flex-col items-stretch gap-5 overflow-hidden rounded-2xl px-4 py-6 text-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] sm:flex-row sm:items-center sm:justify-between ${
        selected
          ? "ring-4 ring-white/80"
          : "ring-2 ring-[#FCD34D] shadow-[0_8px_28px_rgba(16,185,129,0.45)]"
      }`}
    >
      <Gift
        size={190}
        strokeWidth={1.1}
        className="pointer-events-none absolute -bottom-10 -left-10 -rotate-12 text-white/10"
        aria-hidden="true"
      />

      {teacherId && (
        <ShareButton
          url={`${window.location.origin}/teacher/${teacherId}?package=${slugifyPackageTitle(pkg.title)}#packages`}
        />
      )}

      <div className="relative z-10 flex flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#FCD34D] px-3 py-1.5 text-xs font-bold text-[#78350F] shadow-md">
            <Sparkles size={13} />
            {t("teacher.trialRibbon")}
          </span>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#34C759]">
            <Gift size={13} />
            {t("teacher.trialBadge")}
          </span>
          {badge && (
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow-md ${badge.color}`}
            >
              <badge.icon size={13} />
              {t(badge.key)}
            </span>
          )}
        </div>
        <h4 className="text-xl font-bold text-white">{pkg.title}</h4>
        <p className="text-sm font-medium text-white/85">
          {t("teacher.trialTagline")}
        </p>
        {detail && (
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#1E1E1E]">
            <Clock size={13} />
            {detail}
          </p>
        )}
      </div>

      <div className="relative z-10 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:min-w-[260px]">
        <span className="inline-flex items-center justify-center gap-2 text-2xl font-bold leading-none text-white">
          <Gift size={22} />
          {t("teacher.freePackage")}
        </span>
        <div className="flex gap-2">
          {badge ? (
            <button
              type="button"
              onClick={() => navigate(bookingDetailsPath(pkg.myBooking.id))}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-bold transition-opacity hover:opacity-90 ${badge.color}`}
            >
              {t(STATE_CTA[state])}
            </button>
          ) : state === "rightUsed" ? (
            <button
              type="button"
              disabled
              className="flex flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-2xl bg-white/70 px-2 py-3 text-xs font-semibold text-[#1E1E1E]"
            >
              <Ban size={14} />
              {t("teacher.myBooking.trialUsed")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(pkg)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-semibold text-[#1E1E1E] transition-opacity hover:opacity-90"
            >
              {selected && <Check size={15} strokeWidth={3} />}
              {t("teacher.trialCta")}
            </button>
          )}
          <button
            type="button"
            onClick={() => onDetails(pkg)}
            className="flex-1 rounded-2xl border border-white/60 py-3 text-sm text-white transition-colors hover:bg-white/10"
          >
            {t("teacher.viewDetails")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * الباقة الحرة — بانر عريض كالمجانية بهويتها الخاصة: الطالب يختار عدد جلساته بين حدّيها،
 * فسعر الجلسة هو الرقم الأساسي والحد الأدنى "يبدأ من" تحته.
 */
/**
 * الطالب يحدد عدد جلسات الحرة بنفسه — نوجّهه لمراسلة المعلم قبل الحجز ليتفقا على العدد المناسب
 * لمستواه. الزائر يُحوَّل لتسجيل الدخول، والمحادثة للطلاب فقط (كـ ContactTeacherNotice في BookingWidget).
 */
function FlexibleChatPrompt({ teacherId }) {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const start = useStartConversation();
  // الزر ظاهر للجميع — المحادثة للطلاب فقط، فالمعلم والأدمن يرونه معطّلاً مع سبب ذلك
  const canChat = !!teacherId && (!isAuthenticated || user?.role === "student");

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-white/15 px-4 py-3 ring-1 ring-white/25 sm:flex-row sm:items-center sm:justify-between">
      <span className="flex flex-1 items-center gap-2 text-start text-sm font-medium leading-relaxed text-white">
        <MessageCircle size={16} className="shrink-0" />
        {t("teacher.flexibleChatHint")}
      </span>
      <button
        type="button"
        disabled={!canChat || start.isPending}
        title={canChat ? undefined : t("teacher.chatStudentsOnly")}
        onClick={() =>
          isAuthenticated
            ? start.mutate({ teacherId })
            : navigate("/login", { state: { from: location } })
        }
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#6D28D9] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {start.isPending ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <MessageCircle size={15} />
        )}
        {t("booking.contactTeacher")}
      </button>
      {start.isError && (
        <span className="text-xs text-white">{start.error?.message}</span>
      )}
    </div>
  );
}

function FlexibleBanner({ pkg, selected, onSelect, onDetails, chatTeacherId, teacherId }) {
  const t = useT();
  const navigate = useNavigate();
  const now = useNow();
  const currency = useCurrencyStore((s) => s.currency);
  const state = viewerState(pkg, now);
  const badge = STATE_BADGE[state];
  const detail = badge ? stateDetail(t, state, pkg.myBooking, now) : null;

  return (
    <div
      style={{ background: FLEXIBLE_GRADIENT }}
      className={`relative flex flex-col gap-5 overflow-hidden rounded-2xl px-4 py-6 text-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] ${
        selected
          ? "ring-4 ring-white/80"
          : "ring-2 ring-[#C4B5FD] shadow-[0_8px_28px_rgba(109,40,217,0.4)]"
      }`}
    >
      <SlidersHorizontal
        size={190}
        strokeWidth={1.1}
        className="pointer-events-none absolute -bottom-10 -left-10 -rotate-12 text-white/10"
        aria-hidden="true"
      />

      {pkg.isFeatured && <FeaturedCornerRibbon />}

      {teacherId && (
        <ShareButton
          url={`${window.location.origin}/teacher/${teacherId}?package=${slugifyPackageTitle(pkg.title)}#packages`}
          corner="left-4 top-6"
        />
      )}

      {/* المعلومات يميناً، والسعر والأزرار يساراً بمحاذاة رأسية واحدة */}
      <div className="relative z-10 flex flex-col items-stretch gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2">
          <div
            className={`flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center ${pkg.isFeatured ? "mr-14" : ""}`}
          >
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#6D28D9] shadow-md">
              <Sparkles size={13} />
              {t("teacher.flexibleRibbon")}
            </span>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30">
              <SlidersHorizontal size={13} />
              {t("teacher.flexibleBadge")}
            </span>
            {badge && (
              <span
                className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow-md ${badge.color}`}
              >
                <badge.icon size={13} />
                {t(badge.key)}
              </span>
            )}
          </div>
          <h4
            className={`text-xl font-bold text-white ${pkg.isFeatured ? "mr-16" : ""}`}
          >
            {pkg.title}
          </h4>
          {pkg.subject && (
            <p
              className={`-mt-1 text-sm font-medium text-white/75 ${pkg.isFeatured ? "mr-16" : ""}`}
            >
              {pkg.subject}
              {subjectSlotNote(pkg) && ` ${subjectSlotNote(pkg)}`}
            </p>
          )}
          <p className="text-sm font-medium text-white/85">
            {t("teacher.flexibleTagline")}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-medium text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <Layers size={15} />
              {sessionsLabel(pkg, t)}
            </span>
            {pkg.grades?.length > 0 && (
              <span>{gradesDisplay(pkg, t("teacher.gradePrefix"))}</span>
            )}
          </div>
          {detail && (
            <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#1E1E1E]">
              <Clock size={13} />
              {detail}
            </p>
          )}
        </div>

        <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:min-w-[280px]">
          <div className="flex flex-col items-center gap-1.5 text-white">
            <span className="inline-flex items-baseline gap-1.5">
              <span dir="ltr" className="text-2xl font-bold leading-none">
                {priceLabel(pkg.sessionPrice ?? pkg.price, currency)}
              </span>
              {pkg.sessionPrice != null && (
                <span className="text-sm font-medium text-white/80">
                  {t("teacher.perSession")}
                </span>
              )}
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white/90 ring-1 ring-white/25">
              {t("teacher.startsFrom")}{" "}
              <span dir="ltr">{priceLabel(pkg.price, currency)}</span>
            </span>
          </div>
          <div className="flex gap-2">
            {badge ? (
              <button
                type="button"
                onClick={() => navigate(bookingDetailsPath(pkg.myBooking.id))}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-bold transition-opacity hover:opacity-90 ${badge.color}`}
              >
                {t(STATE_CTA[state])}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(pkg)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-sm font-semibold text-[#1E1E1E] transition-opacity hover:opacity-90"
              >
                {selected && <Check size={15} strokeWidth={3} />}
                {t("teacher.bookPackage")}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDetails(pkg)}
              className="flex-1 rounded-2xl border border-white/60 py-3 text-sm text-white transition-colors hover:bg-white/10"
            >
              {t("teacher.viewDetails")}
            </button>
          </div>
        </div>
      </div>

      {/* بعرض الشريط كاملاً تحت الصف — لا يدفع عمود السعر عن محاذاته */}
      {!badge && (
        <div className="relative z-10">
          <FlexibleChatPrompt teacherId={chatTeacherId} />
        </div>
      )}
    </div>
  );
}

/**
 * تاغات الفلترة — مستخرجة من بيانات باقات هذا المعلم فعلياً (المادة/المرحلة/المنهج)
 * لا قائمة ثابتة، فتبقى ذات صلة بما يُدرّسه هذا المعلم تحديداً بلا خيارات عشوائية.
 */
function collectFilterTags(packages) {
  const seen = new Set();
  const tags = [];
  const add = (label) => {
    if (label && !seen.has(label)) {
      seen.add(label);
      tags.push(label);
    }
  };
  for (const pkg of packages) {
    add(pkg.subject);
    (pkg.curricula ?? []).forEach(add);
  }
  return tags;
}

const PACKAGES_PAGE_SIZE = 6;
const ALL_PACKAGES_PAGE_SIZE = 12;

/**
 * سلايدر أفقي بالسحب + نقاط ترقيم أسفله — يُستخدم لعرض باقات النوع الواحد
 * (مجانية أو حرة) كشرائح. يتدهور بسلاسة لعنصر واحد بعرض كامل بلا نقاط
 * إن وُجد عنصر واحد فقط، فلا حاجة لمنطق سلايدر إضافي بالحالة الشائعة.
 */
function PackageSlider({ items, renderItem }) {
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // items مصفوفة جديدة بكل رندر (filter/slice) — الاعتماد عليها مباشرة بالـ effect كان يعيد ضبط
  // activeIndex لـ0 ويبني Observer جديد بكل تحديث (حتى الناتج عن سحب المستخدم نفسه)، فتتجمد النقاط
  const itemsKey = items.map((it) => it.id).join(",");

  useEffect(() => {
    setActiveIndex(0);
    const root = scrollRef.current;
    if (!root || items.length <= 1) return undefined;
    const children = Array.from(root.children);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = children.indexOf(entry.target);
            if (idx !== -1) setActiveIndex(idx);
          }
        });
      },
      { root, threshold: [0.6] },
    );
    children.forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [itemsKey]);

  if (items.length === 0) return null;

  const scrollToIndex = (idx) => {
    scrollRef.current?.children[idx]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={scrollRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1"
      >
        {items.map((item, i) => (
          <div
            key={item.id}
            className="grid w-[92%] shrink-0 snap-start sm:w-full"
          >
            {renderItem(item, i)}
          </div>
        ))}
      </div>

      {items.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={String(i + 1)}
              onClick={() => scrollToIndex(i)}
              className={`h-2 rounded-full transition-all ${i === activeIndex ? "w-5 bg-primary" : "w-2 bg-line/70"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * نسخة الشاشات المتوسطة/الكبيرة من قسم مجاني/حر: بطاقة وحيدة تاخد العرض كامل، بطاقتان
 * جنب بعض بلا أسهم لما يكون العدد بالضبط اثنين، أو صفحات من بطاقتين بأسهم دائرية + نقاط
 * لما يكون العدد أكتر من اثنين — بعكس PackageSlider (بطاقة واحدة بالسحب) المستخدَم للموبايل.
 */
const PAIR_GROUP_ACCENTS = {
  green: "text-[#059669] enabled:hover:border-[#059669]/40 enabled:hover:text-[#059669]",
  blue: "text-[#0EA5E9] enabled:hover:border-[#0EA5E9]/40 enabled:hover:text-[#0EA5E9]",
};
const PAIR_GROUP_DOT_ACCENTS = { green: "bg-[#059669]", blue: "bg-[#0EA5E9]" };

function PackagePairGroup({ items, renderItem, accent = "green" }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(items.length / 2));
  const safePage = Math.min(page, pageCount - 1);
  const visible = items.slice(safePage * 2, safePage * 2 + 2);
  const showNav = items.length > 2;
  const accentCls = PAIR_GROUP_ACCENTS[accent] ?? PAIR_GROUP_ACCENTS.green;
  const dotAccentCls = PAIR_GROUP_DOT_ACCENTS[accent] ?? PAIR_GROUP_DOT_ACCENTS.green;

  if (items.length === 0) return null;

  if (items.length === 1) {
    return (
      <div className="px-12">
        <div className="grid">{renderItem(items[0])}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative px-12">
        {showNav && (
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            aria-label="السابق"
            className={`absolute start-0 top-1/2 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-line/60 bg-white shadow-md transition-colors enabled:animate-nudge-x disabled:cursor-not-allowed disabled:opacity-40 ${accentCls}`}
          >
            <ChevronRight size={30} strokeWidth={3} />
          </button>
        )}

        <div className="grid grid-cols-2 gap-4">
          {visible.map((item) => (
            <div key={item.id} className="grid">
              {renderItem(item)}
            </div>
          ))}
        </div>

        {showNav && (
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={safePage === pageCount - 1}
            aria-label="التالي"
            className={`absolute end-0 top-1/2 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-line/60 bg-white shadow-md transition-colors enabled:animate-nudge-x disabled:cursor-not-allowed disabled:opacity-40 ${accentCls}`}
          >
            <ChevronLeft size={30} strokeWidth={3} />
          </button>
        )}
      </div>

      {showNav && (
        <div className="flex items-center justify-center gap-1.5">
          {Array.from({ length: pageCount }).map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={String(i + 1)}
              onClick={() => setPage(i)}
              className={`h-2 rounded-full transition-all ${i === safePage ? `w-5 ${dotAccentCls}` : "w-2 bg-line/70"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── Section ───────────────────────────── */

/** teacherId: slug المعلم لروابط صفحاته، chatTeacherId: معرّفه الرقمي لبدء محادثة معه */
export function PackagesSection({
  packages,
  isLoading,
  isError,
  refetch,
  selectedPackageId,
  onSelect,
  teacherId,
  chatTeacherId,
  showAll = false,
}) {
  const t = useT();
  const navigate = useNavigate();
  const [detailsPkg, setDetailsPkg] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState(null);
  const [freeFlexTab, setFreeFlexTab] = useState("trial");
  const regularScrollRef = useRef(null);
  const [regularActiveIndex, setRegularActiveIndex] = useState(0);
  const [allPackagesPage, setAllPackagesPage] = useState(1);
  const [searchParams, setSearchParams] = useSearchParams();
  const autoOpenedSharedPackage = useRef(false);

  // رابط مشاركة باقة (ShareButton) — فتح الصفحة بـ ?package=اسم-الباقة يفتح درّج الحجز تلقائياً مرة واحدة
  useEffect(() => {
    if (autoOpenedSharedPackage.current) return;
    const sharedSlug = searchParams.get("package");
    if (!sharedSlug || !packages?.length) return;
    const found = packages.find((p) => slugifyPackageTitle(p.title) === sharedSlug);
    if (!found) return;
    autoOpenedSharedPackage.current = true;
    onSelect?.(found);
    const next = new URLSearchParams(searchParams);
    next.delete("package");
    setSearchParams(next, { replace: true });
  }, [packages, searchParams, setSearchParams, onSelect]);

  const trialPackages = (packages ?? []).filter((p) => p.isTrial);
  // الحرة بانر عريض بعد المجانية — خارج شبكة الباقات العادية وبحثها
  const flexiblePackages = (packages ?? []).filter(
    (p) => !p.isTrial && p.isFlexible,
  );
  const hasTrial = trialPackages.length > 0;
  const hasFlexible = flexiblePackages.length > 0;
  const showFreeFlexTabs = hasTrial && hasFlexible;
  const activeFreeFlexTab = showFreeFlexTabs
    ? freeFlexTab
    : hasTrial
      ? "trial"
      : "flexible";
  const regularPackages = (packages ?? []).filter(
    (p) => !p.isTrial && !p.isFlexible,
  );
  const subjectGradientMap = buildSubjectGradientMap(regularPackages);
  // عروض الحملة أولاً — بلا أثر على ترتيب الباقات العادية بينها
  const rank = (p) => (p.isCampaign ? 1 : 0);
  const sortedPackages = [...regularPackages].sort((a, b) => rank(b) - rank(a));

  const filterTags = collectFilterTags(sortedPackages);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredPackages = sortedPackages.filter((pkg) => {
    const matchesTag =
      !activeTag ||
      pkg.subject === activeTag ||
      (pkg.stages ?? []).includes(activeTag) ||
      (pkg.curricula ?? []).includes(activeTag);
    const matchesQuery =
      !normalizedQuery ||
      pkg.title?.toLowerCase().includes(normalizedQuery) ||
      pkg.subject?.toLowerCase().includes(normalizedQuery);
    return matchesTag && matchesQuery;
  });
  const totalAllPackagesPages = showAll
    ? Math.max(1, Math.ceil(filteredPackages.length / ALL_PACKAGES_PAGE_SIZE))
    : 1;
  const currentAllPackagesPage = Math.min(allPackagesPage, totalAllPackagesPages);
  const visiblePackages = showAll
    ? filteredPackages.slice(
        (currentAllPackagesPage - 1) * ALL_PACKAGES_PAGE_SIZE,
        currentAllPackagesPage * ALL_PACKAGES_PAGE_SIZE,
      )
    : filteredPackages.slice(0, PACKAGES_PAGE_SIZE);
  const showViewAllTag = !showAll && Boolean(teacherId);

  const selectTag = (tag) => {
    setActiveTag((prev) => (prev === tag ? null : tag));
    setAllPackagesPage(1);
  };

  // نقاط ترقيم السحب الأفقي بالموبايل فقط (sm+ شبكة أعمدة لا سلايدر) — تتبع البطاقة الظاهرة فعلياً.
  // visiblePackages مصفوفة جديدة بكل رندر (slice) — اعتماد الـ effect عليها مباشرة كان يعيد ضبط
  // المؤشر لـ0 ويبني Observer جديد بكل تحديث (حتى الناتج عن سحب المستخدم نفسه)، فتتجمد النقاط.
  const visiblePackagesKey = visiblePackages.map((p) => p.id).join(",");
  useEffect(() => {
    setRegularActiveIndex(0);
    const root = regularScrollRef.current;
    if (!root || visiblePackages.length <= 1) return undefined;
    const children = Array.from(root.children);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = children.indexOf(entry.target);
            if (idx !== -1) setRegularActiveIndex(idx);
          }
        });
      },
      { root, threshold: [0.6] },
    );
    children.forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [visiblePackagesKey]);

  if (!isLoading && !isError && packages.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="mb-3 text-start">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#1E1E1E]">
          <Package size={18} className="text-primary" />
          {t("teacher.packages")}
        </h3>
        <p className="mt-1 text-sm text-ink-soft">
          {t("teacher.packagesSubtitle")}
        </p>
      </div>

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[290px] rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {(hasTrial || hasFlexible) && (
            <>
              {/* الموبايل والشاشات المتوسطة والميني-آيباد: تابان + بطاقة واحدة بالسحب (بلا أسهم) */}
              <div className="flex flex-col gap-4 xl:hidden">
                {showFreeFlexTabs && (
                  <div className="mx-auto flex w-fit items-center gap-1 rounded-pill bg-canvas p-1">
                    <button
                      type="button"
                      onClick={() => setFreeFlexTab("trial")}
                      className={`rounded-pill px-5 py-2 text-sm font-bold transition-colors ${
                        activeFreeFlexTab === "trial"
                          ? "bg-white text-ink shadow-sm"
                          : "text-ink-soft"
                      }`}
                    >
                      {t("teacher.freePackagesTab")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFreeFlexTab("flexible")}
                      className={`rounded-pill px-5 py-2 text-sm font-bold transition-colors ${
                        activeFreeFlexTab === "flexible"
                          ? "bg-white text-ink shadow-sm"
                          : "text-ink-soft"
                      }`}
                    >
                      {t("teacher.flexiblePackagesTab")}
                    </button>
                  </div>
                )}

                {activeFreeFlexTab === "trial" ? (
                  <PackageSlider
                    items={trialPackages}
                    renderItem={(pkg) => (
                      <TrialBanner
                        pkg={pkg}
                        selected={pkg.id === selectedPackageId}
                        onSelect={onSelect}
                        onDetails={setDetailsPkg}
                        teacherId={teacherId}
                      />
                    )}
                  />
                ) : (
                  <PackageSlider
                    items={flexiblePackages}
                    renderItem={(pkg) => (
                      <FlexibleBanner
                        pkg={pkg}
                        chatTeacherId={chatTeacherId}
                        selected={pkg.id === selectedPackageId}
                        onSelect={onSelect}
                        onDetails={setDetailsPkg}
                        teacherId={teacherId}
                      />
                    )}
                  />
                )}
              </div>

              {/* الشاشات الكبيرة فقط: قسمان متتاليان، كل قسم بطاقة واحدة كاملة العرض،
                  أو بطاقتان جنب بعض بلا أسهم، أو صفحات من بطاقتين بأسهم ونقاط لما يزيد العدد */}
              <div className="hidden flex-col gap-8 xl:flex">
                {hasTrial && (
                  <div className="flex flex-col gap-4">
                    <h3 className="text-lg font-bold text-ink">{t("teacher.freePackagesTab")}</h3>
                    <PackagePairGroup
                      items={trialPackages}
                      accent="green"
                      renderItem={(pkg) => (
                        <TrialBanner
                          pkg={pkg}
                          selected={pkg.id === selectedPackageId}
                          onSelect={onSelect}
                          onDetails={setDetailsPkg}
                          teacherId={teacherId}
                        />
                      )}
                    />
                  </div>
                )}

                {hasFlexible && (
                  <div className="flex flex-col gap-4">
                    <h3 className="text-lg font-bold text-ink">{t("teacher.flexiblePackagesTab")}</h3>
                    <PackagePairGroup
                      items={flexiblePackages}
                      accent="blue"
                      renderItem={(pkg) => (
                        <FlexibleBanner
                          pkg={pkg}
                          chatTeacherId={chatTeacherId}
                          selected={pkg.id === selectedPackageId}
                          onSelect={onSelect}
                          onDetails={setDetailsPkg}
                          teacherId={teacherId}
                        />
                      )}
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {regularPackages.length > 0 && (
            <>
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <Search
                    size={18}
                    className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-soft"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setAllPackagesPage(1);
                    }}
                    placeholder={t("teacher.packagesSearchPlaceholder")}
                    className="w-full rounded-btn border border-line bg-white py-2.5 pe-10 ps-4 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {(showViewAllTag || filterTags.length > 0) && (
                  <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {showViewAllTag && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/teacher/${teacherId}/packages`)
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-pill bg-primary px-4 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
                      >
                        <ArrowRight size={14} />
                        {t("teacher.packagesViewAll")}
                      </button>
                    )}
                    {filterTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => selectTag(tag)}
                        className={`shrink-0 rounded-pill px-4 py-1.5 text-xs font-bold transition-colors ${
                          activeTag === tag
                            ? "bg-primary text-white"
                            : "border border-line bg-white text-ink-soft hover:bg-canvas"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredPackages.length === 0 ? (
                <EmptyState title={t("teacher.packagesNoMatch")} />
              ) : (
                <>
                  <div
                    ref={regularScrollRef}
                    className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-3"
                  >
                    {visiblePackages.map((pkg, i) => (
                      <div
                        key={pkg.id}
                        className="grid w-[90%] shrink-0 snap-start sm:w-auto"
                      >
                        <PackageCard
                          pkg={pkg}
                          index={i}
                          subjectGradientMap={subjectGradientMap}
                          selected={pkg.id === selectedPackageId}
                          onSelect={onSelect}
                          onDetails={setDetailsPkg}
                          teacherId={teacherId}
                        />
                      </div>
                    ))}
                  </div>

                  {visiblePackages.length > 1 && (
                    <div className="flex items-center justify-center gap-1.5 sm:hidden">
                      {visiblePackages.map((pkg, i) => (
                        <button
                          key={pkg.id}
                          type="button"
                          aria-label={String(i + 1)}
                          onClick={() =>
                            regularScrollRef.current?.children[
                              i
                            ]?.scrollIntoView({
                              behavior: "smooth",
                              inline: "start",
                              block: "nearest",
                            })
                          }
                          className={`h-2 rounded-full transition-all ${i === regularActiveIndex ? "w-5 bg-primary" : "w-2 bg-line/70"}`}
                        />
                      ))}
                    </div>
                  )}

                  {!showAll &&
                    filteredPackages.length > PACKAGES_PAGE_SIZE && (
                      <button
                        type="button"
                        onClick={() => navigate(`/teacher/${teacherId}/packages`)}
                        className="mx-auto inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-6 py-3 text-sm font-bold text-ink transition-colors hover:bg-canvas"
                      >
                        {t("teacher.packagesViewAll")}
                        <ArrowRight size={16} className="arrow-nudge" />
                      </button>
                    )}

                  {showAll && totalAllPackagesPages > 1 && (
                    <div className="flex flex-col items-center gap-3">
                      <Pagination
                        page={currentAllPackagesPage}
                        totalPages={totalAllPackagesPages}
                        onChange={setAllPackagesPage}
                      />
                      <span className="text-sm text-ink-soft">
                        {t("teacher.packagesShowingPrefix")}{" "}
                        {(currentAllPackagesPage - 1) * ALL_PACKAGES_PAGE_SIZE + 1}-
                        {Math.min(
                          currentAllPackagesPage * ALL_PACKAGES_PAGE_SIZE,
                          filteredPackages.length,
                        )}{" "}
                        {t("teacher.packagesShowingOf")} {filteredPackages.length}{" "}
                        {t("teacher.packagesUnit")}
                      </span>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      )}

      <PackageDetailsDrawer
        pkg={detailsPkg}
        onClose={() => setDetailsPkg(null)}
      />
    </div>
  );
}
