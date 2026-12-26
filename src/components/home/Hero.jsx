import { useNavigate, Link } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import {
  Phone,
  CheckCircle2,
  GraduationCap,
  BookOpen,
  Users,
  Tag,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useT } from "@/hooks/useT";
import { usePageContentText, useHeroImages, useHeroSettings, useStats, useTopSubjects } from "@/hooks/useMeta";
import { useFeaturedTeachers } from "@/hooks/useTeachers";
import { teacherProfilePath } from "@/lib/teacherPath";
import { HeroSearchBox } from "@/components/home/HeroSearchBox";

// احتياط طارئ بحت — لا يظهر إطلاقاً في الوضع الطبيعي، لأن لوحة الأدمن (صور
// الهيرو) تمنع حذف آخر صورة متبقية (راجع HeroImageController::destroy)، فتبقى
// صورة واحدة على الأقل دائماً بالداشبورد. يظهر فقط لو جاءت القائمة فاضية
// فعلياً (مثلاً قبل أي تشغيل لقاعدة بيانات جديدة لم يُضَف لها هيرو بعد).
const DEFAULT_SLIDE = {
  path: "/hero-default.jpg",
  gradient: ["#183060", "#101040", "#102840"],
};

// شريحة محايدة بلا صورة (path فاضي) تُعرض فقط أثناء التحميل الأول لصور
// الهيرو من الداشبورد — تمنع ظهور DEFAULT_SLIDE كومضة سريعة قبل وصول الصور
// الحقيقية (الغراديان وحده يظهر لحظياً، بدل صورة الرجل الافتراضية).
const LOADING_SLIDE = {
  path: null,
  gradient: ["#E7ECF3", "#E7ECF3", "#E7ECF3"],
};

// قصّ قطري بسيط للوحة الصورة (خط مستقيم، يتمدّد بثبات مهما كانت أبعاد
// اللوحة الفعلية) — "النهشات" الدائرية بالأسفل تُصنع بدوائر بيضاء حقيقية
// فوقها (Hero_BITE_CIRCLES) بدل محاولة قصّها بمنحنى Bezier يدوي، لأن ذاك
// تشوّه بشكل غير متوقَّع مع أي نسبة عرض:ارتفاع غير مربّعة تماماً.
// ملاحظة: الصفحة RTL، فـflex-row يعكس الترتيب البصري — لوحة الصورة (العنصر
// الثاني بالـDOM) تظهر على اليسار ولوحة النص (الأول) على اليمين. الحافة
// المشتركة بين اللوحتين هي حافة الصورة اليمنى، فالقصّ القطري يميل الزاوية
// العلوية اليمنى (لا اليسرى) كي يواجه لوحة النص بدل حافة الشاشة الخارجية.
const DIAGONAL_CLIP = "polygon(0% 0%, 86% 0%, 100% 100%, 0% 100%)";

// يُستبدَل بإعداد hero_slide_interval_seconds (لوحة الأدمن) بمجرّد وصوله — راجع useHeroSettings
const DEFAULT_SLIDE_INTERVAL_MS = 8000;

// لون أزرار CTA الافتراضي (نمط "صورة عادية") لما الأدمن لا يحدّد لوناً للزر — نفس primary الهوية
const DEFAULT_CTA_COLOR = "#3B5998";

const HERO_STAT_ORDER = ["teachers", "students", "sessions"];
const STAT_ICONS = { graduation: GraduationCap, book: BookOpen, users: Users };

function formatStatValue(value) {
  const n = Number(value) || 0;
  if (n >= 1000) {
    const k = n / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}K+`;
  }
  return `${n}+`;
}

/** بطاقة "عرض خاص" عائمة فوق خلفية اللوحة — بيانات باقة حقيقية (محدَّثة لحظياً
    من السيرفر، راجع HeroImageController::present) لا مجمَّدة وقت الإضافة.
    tagColor/buttonColor اختياريان من الداشبورد — فاضيان = هوية العلامة
    الافتراضية (DEFAULT_CTA_COLOR). oldPrice قيمة وهمية يُدخلها الأدمن يدوياً
    (لا علاقة لها بسعر الباقة الحقيقي) لعرضها مشطوبة فوق السعر الفعلي. */
function PackageOfferCard({ image, pkg, oldPrice, tagColor, buttonColor }) {
  if (!pkg) return null;

  // openPackage يفتح دروار حجز هذه الباقة تحديداً فوراً بصفحة المعلم (راجع TeacherProfilePage)
  const bookingHref = `${teacherProfilePath({ slug: pkg.teacherSlug })}?openPackage=${pkg.id}#packages`;

  return (
    <div className="relative z-10 ml-auto w-full max-w-[280px] rounded-2xl bg-white p-4 text-start shadow-lift">
      <span
        className="absolute -top-3 right-4 rounded-pill px-3 py-1 text-xs font-bold text-white"
        style={{ backgroundColor: tagColor || DEFAULT_CTA_COLOR }}
      >
        عرض خاص
      </span>

      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-surface">
        {image ? (
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <Tag size={28} className="text-ink-soft" />
        )}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <span className="text-sm font-bold text-ink">{pkg.title}</span>
        <span className="text-xs text-ink-soft">
          {[pkg.subject, pkg.teacherName].filter(Boolean).join(" — ")}
        </span>
        <span className="text-sm font-bold text-primary">
          {pkg.sessionsCount} جلسات بسعر {pkg.price} {pkg.currency}
          {oldPrice != null && (
            <>
              {" "}بدل{" "}
              <span className="text-accent-pink line-through">
                {oldPrice} {pkg.currency}
              </span>
            </>
          )}
          {pkg.discountPercent ? ` (خصم ${pkg.discountPercent}%)` : ""}
        </span>
        {pkg.validityDays && (
          <span className="text-xs text-ink-soft">العرض ساري لـ{pkg.validityDays} يوم من الاشتراك</span>
        )}
      </div>

      <Link
        to={bookingHref}
        className="mt-3 flex items-center justify-center rounded-xl py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
        style={{ backgroundColor: buttonColor || DEFAULT_CTA_COLOR }}
      >
        احجز الباقة
      </Link>
    </div>
  );
}

/** بطاقة "اختيار سريع للمواد" عائمة — نفس المواد المحسوبة تلقائياً (الأكثر
    اشتراكاً فعلياً من الطلاب)، بلا اختيار يدوي من الأدمن. */
function SubjectPickerCard({ subjects, onSelect }) {
  if (!subjects?.length) return null;

  return (
    <div className="relative z-10 ml-auto w-full max-w-[280px] rounded-2xl bg-white p-4 text-start shadow-lift">
      <span className="mb-3 block text-sm font-bold text-ink">ابدأ بالمادة التي تحتاجها</span>

      <div className="grid grid-cols-2 gap-2">
        {subjects.map((subject) => (
          <button
            key={subject.id}
            type="button"
            onClick={() => onSelect(subject.id)}
            className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
          >
            {subject.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** بطاقة "معلمون مميزون" عائمة — نفس بيانات/ترتيب قسم "أفضل المعلمين" بالصفحة
    الرئيسية (الأكثر اشتراكاً فعلياً)، تلقائي بالكامل بلا اختيار يدوي. */
function FeaturedTeachersCard({ teachers }) {
  if (!teachers?.length) return null;

  return (
    <div className="relative z-10 ml-auto w-full max-w-[280px] rounded-2xl bg-white p-4 text-start shadow-lift">
      <span className="mb-3 block text-sm font-bold text-ink">معلمون مميزون</span>

      <div className="flex flex-col gap-3">
        {teachers.slice(0, 3).map((teacher) => (
          <div key={teacher.id} className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface">
              {teacher.avatar ? (
                <img src={teacher.avatarThumb || teacher.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <Users size={18} className="text-ink-soft" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-ink">{teacher.name}</div>
              <div className="flex items-center gap-1 text-[11px] text-ink-soft">
                <Star size={11} className="fill-[#F5A623] text-[#F5A623]" />
                {teacher.rating?.toFixed(1) ?? "—"}
                {teacher.subjects?.[0] ? ` — ${teacher.subjects[0]}` : ""}
              </div>
            </div>
            <Link
              to={teacherProfilePath(teacher)}
              className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-primary-hover"
            >
              احجز
            </Link>
          </div>
        ))}
      </div>

      <Link
        to="/register/teacher"
        className="mt-3 block text-center text-xs font-semibold text-primary hover:text-primary-hover"
      >
        هل أنت معلم؟ روّج لنفسك هنا
      </Link>
    </div>
  );
}

const COUNTDOWN_UNITS = [
  { key: "days", label: "يوم" },
  { key: "hours", label: "ساعة" },
  { key: "minutes", label: "دقيقة" },
  { key: "seconds", label: "ثانية" },
];

/** الوقت المتبقي حتى endsAt — يتحدّث كل ثانية فعلياً (JS عادي، لا مكتبة حركة). */
function useCountdown(endsAt) {
  const [remaining, setRemaining] = useState(() => computeRemaining(endsAt));

  useEffect(() => {
    setRemaining(computeRemaining(endsAt));
    const id = setInterval(() => setRemaining(computeRemaining(endsAt)), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  return remaining;
}

function computeRemaining(endsAt) {
  const diffMs = endsAt ? new Date(endsAt).getTime() - Date.now() : 0;
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000));
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/** صف عدّاد تنازلي حقيقي (وقت فعلي، لا زخرفي) — يحل محلّ صف الإحصاءات لما يكون الويدجت الحالي حملة. */
function CountdownRow({ endsAt }) {
  const remaining = useCountdown(endsAt);

  return (
    <div className="mt-2 flex flex-col gap-2 border-t border-line pt-6">
      <span className="text-xs font-semibold text-ink-soft">ينتهي العرض بعد:</span>
      <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
        {COUNTDOWN_UNITS.map((unit) => (
          <div key={unit.key} className="flex min-w-[56px] flex-col items-center gap-1 rounded-xl bg-primary/10 px-3 py-2">
            <span className="text-lg font-bold text-primary">{String(remaining[unit.key]).padStart(2, "0")}</span>
            <span className="text-[10px] text-ink-soft">{unit.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  const t = useT();
  const content = usePageContentText("home");
  const navigate = useNavigate();
  const heroRef = useRef(null);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);

  // مدة التبديل قابلة للتعديل من لوحة الأدمن (الإعدادات) — افتراضياً 8 ثوانٍ
  // ريثما يصل الإعداد الحقيقي من السيرفر
  const { data: heroSettings } = useHeroSettings();
  const slideIntervalMs = (heroSettings?.slideIntervalSeconds ?? DEFAULT_SLIDE_INTERVAL_MS / 1000) * 1000;

  // صور الهيرو المرفوعة من داشبورد الأدمن (كل صورة بتدرّجها المحسوَّب وقت
  // الرفع بالسيرفر) — تُعرض وحدها حصراً؛ الشريحة الافتراضية المدمجة بالكود
  // (DEFAULT_SLIDE) لا تُقحَم معها، وتبقى فقط احتياطاً لحالة فراغ القائمة
  // الطارئة (راجع ملاحظة DEFAULT_SLIDE أعلاه). أثناء التحميل الأول (قبل وصول
  // أي رد من السيرفر) تُعرض LOADING_SLIDE المحايدة كي لا تومض DEFAULT_SLIDE
  // على الشاشة للحظة قبل ظهور الصور الحقيقية.
  const { data: heroImages, isLoading: heroImagesLoading } = useHeroImages();
  const slides =
    heroImages && heroImages.length > 0
      ? heroImages
      : heroImagesLoading
        ? [LOADING_SLIDE]
        : [DEFAULT_SLIDE];

  // إحصاءات حقيقية (نفس مصدر StatsBand) — ثلاثة فقط هون بترتيب ثابت
  const { data: stats } = useStats();
  const heroStats = HERO_STAT_ORDER
    .map((key) => (stats ?? []).find((s) => s.key === key))
    .filter(Boolean);

  // عرض تلقائي بحت — يدور بلا توقف بصرف النظر عن الهوفر، لا تفاعل مع الماوس هنا
  // إطلاقاً، إلا أثناء فتح مودال البحث (searchOpen) كي لا تتبدّل الشريحة من
  // تحت المستخدم وهو يكتب بحثه. slideIndex مُدرَج بالاعتماديات عمداً كي يُعاد
  // تشغيل المؤقّت من الصفر بكل مرة يتغيّر فيها (تلقائياً أو يدوياً عبر
  // الأسهم/النقاط/السحب) — بدونه كان المؤقّت القديم يكمل عدّه بعد أي تنقّل
  // يدوي فتصير الشريحة التالية تتبدّل بعد وقت متبقٍّ عشوائي بدل فترة كاملة.
  useEffect(() => {
    if (slides.length <= 1 || searchOpen) return;
    const id = setInterval(
      () => setSlideIndex((i) => (i + 1) % slides.length),
      slideIntervalMs,
    );
    return () => clearInterval(id);
  }, [slides.length, slideIntervalMs, searchOpen, slideIndex]);

  // لو صار عدد الصور أقل (حذف أدمن صورة) والمؤشر الحالي صار خارج النطاق
  useEffect(() => {
    if (slideIndex >= slides.length) setSlideIndex(0);
  }, [slideIndex, slides.length]);

  // تنقّل يدوي (نقاط/سهمان) — يلتف للطرف الآخر عند تجاوز الحدّين، يعمل فقط لما توجد أكثر من شريحة
  const goToSlide = (i) => setSlideIndex(((i % slides.length) + slides.length) % slides.length);
  const goToPrevSlide = () => goToSlide(slideIndex - 1);
  const goToNextSlide = () => goToSlide(slideIndex + 1);

  const currentSlide = slides[slideIndex] ?? slides[0];
  // يكرّر اللون الأول بنهاية التدرّج كي تُغلق الحلقة بصرياً بلا قفزة لونية
  // مفاجئة لما تدور الحركة من 100% رجوعاً لـ0%.
  const gradientStops = [...currentSlide.gradient, currentSlide.gradient[0]];

  // نص هيرو مخصص — متاح لكل الأنماط (لا حملة العدّ التنازلي فقط)، يستبدل
  // الشارة/العنوان/الوصف الافتراضي لو مُلئ بالداشبورد لهذا العنصر تحديداً.
  const widgetBadgeText = currentSlide.badgeText;
  const widgetHeading = currentSlide.heading;
  const widgetSubtitle = currentSlide.subtitle;
  // لون خلفية الوسم/الزر — متاحان لكل الأنماط من الداشبورد، فاضيان = الألوان الافتراضية أدناه
  const widgetTagColor = currentSlide.tagColor;
  const widgetButtonColor = currentSlide.buttonColor;

  // نمط "حملة/عدّ تنازلي": يستبدل أزرار البحث بزرّي "تصفح/احجز بالخصم"،
  // وصف الإحصاءات بعدّاد حقيقي، وشارة خصم فوق الصورة.
  const campaign = currentSlide.type === "campaign_countdown" ? currentSlide.campaign : null;
  // نمط "صورة عادية" (أو الافتراضي بلا type): حتى زرّي CTA مخصّصان (نص+رابط+لون) —
  // فاضي = أزرار البحث/التواصل الافتراضية كما كانت.
  const isPhoto = currentSlide.type === "photo" || !currentSlide.type;
  const photoCtas = isPhoto ? (currentSlide.ctas ?? []) : [];
  const isPackageOffer = currentSlide.type === "package_offer";
  // نمط "عرض خاص": path ثمبنيل الباقة داخل البطاقة، وbackgroundPath (اختيارية)
  // خلفية اللوحة الكاملة — لو غير مرفوعة يبقى الغراديانت وحده بلا صورة خلفية.
  const backgroundImageSrc = isPackageOffer ? currentSlide.backgroundPath : currentSlide.path;

  // نمط "اختيار سريع للمواد": شبكة أزرار إضافية فوق صندوق البحث — المواد
  // تلقائية بالكامل (الأكثر اشتراكاً فعلياً)، بلا اختيار يدوي من الأدمن.
  const isSubjectPicker = currentSlide.type === "subject_picker";
  const { data: topSubjects } = useTopSubjects(currentSlide.subjectCount ?? 4, isSubjectPicker);

  // نمط "معلمون مميزون": نفس بيانات/ترتيب قسم "أفضل المعلمين" أدناه بالصفحة
  // (استعلام مشترك، react-query بيدمجه بلا طلب إضافي لو القسمين ظاهرين سوا)
  const isFeaturedTeachers = currentSlide.type === "featured_teachers";
  const { data: featuredTeachers } = useFeaturedTeachers();

  // عنوان الهيرو ونصه الفرعي: slide-up بالتزامن مع تبديل الصورة/الغراديانت —
  // يعيد التشغيل مع كل تغيّر بـ slideIndex، لا مرة وحدة بس عند التحميل.
  useEffect(() => {
    if (!heroRef.current) return;

    let rafId;
    let ctx;
    let cancelled = false;

    const start = () => {
      if (cancelled) return;

      // القسم كلو بيضل Mounted بـdisplay:none خلف شاشة الانترو بأول فتح
      // بالجلسة (راجع App.jsx) — تشغيل الأنيميشن وهو مخفي بيخلّيه عالق على
      // opacity:0 حتى بعد ما تنكشف الصفحة. ننتظر لحظة ظهوره الفعلي قبل التشغيل.
      if (!heroRef.current || heroRef.current.getClientRects().length === 0) {
        rafId = requestAnimationFrame(start);
        return;
      }

      ctx = gsap.context(() => {
        if (titleRef.current) {
          gsap.set(titleRef.current, { y: 20, opacity: 0 });
          gsap.to(titleRef.current, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" });
        }
        if (subtitleRef.current) {
          gsap.set(subtitleRef.current, { y: 20, opacity: 0 });
          gsap.to(subtitleRef.current, { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay: 0.15 });
        }
      }, heroRef);
    };

    start();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ctx) ctx.revert();
    };
  }, [slideIndex]);

  return (
    <section className="container-app pt-6" ref={heroRef}>
      {/* ارتفاع أدنى موحَّد (شاشات lg فقط) — بدونه كانت شرائح البطاقات العائمة
          (عرض خاص/معلمون مميزون/اختيار مواد) أطول من الشريحة الافتراضية
          (صورة+نص فقط بلا بطاقة)، فيتغيّر ارتفاع قسم الهيرو كله بتبديل الشرائح */}
      <motion.div
        drag={slides.length > 1 ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0}
        onDragEnd={(_, info) => {
          // سحب يدوي بالماوس/اللمس على كل المقاسات — dragElastic={0} يمنع أي
          // تحريك بصري فعلي للبطاقة أثناء السحب (كان يُنتج خطاً عمودياً
          // متذبذباً عند حافة القصّ القطري للوحة الصورة)، فقط اتجاه السحب
          // ومسافته (info.offset.x) يُستخدَمان لتبديل الشريحة
          if (info.offset.x < -60) goToNextSlide();
          else if (info.offset.x > 60) goToPrevSlide();
        }}
        className="relative flex flex-col overflow-hidden rounded-card bg-white shadow-soft lg:min-h-[480px] lg:flex-row"
      >
        {/* سهما التنقّل اليدوي — يظهران فقط لو كان هناك أكثر من شريحة واحدة */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrevSlide}
              aria-label="الشريحة السابقة"
              className="absolute inset-y-0 left-2 z-20 flex items-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-lift transition-colors hover:bg-white">
                <ChevronLeft size={20} />
              </span>
            </button>
            <button
              type="button"
              onClick={goToNextSlide}
              aria-label="الشريحة التالية"
              className="absolute inset-y-0 right-2 z-20 flex items-center"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-lift transition-colors hover:bg-white">
                <ChevronRight size={20} />
              </span>
            </button>
          </>
        )}

        {/* اللوحة البيضاء (النص) */}
        <div className="relative z-10 flex flex-col justify-center gap-6 px-6 py-10 text-center sm:px-10 lg:w-[55%] lg:px-14 lg:py-16 lg:text-start">
          <span
            className={`mx-auto inline-flex w-fit items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-semibold lg:mx-0 ${
              widgetTagColor ? "" : campaign ? "bg-[#F5A623]/10 text-[#F5A623]" : "bg-success-light text-[#34C759]"
            }`}
            style={widgetTagColor ? { backgroundColor: `${widgetTagColor}1A`, color: widgetTagColor } : undefined}
          >
            <CheckCircle2 size={16} /> {widgetBadgeText || content("hero.badge", t("home.heroBadge"))}
          </span>

          {/* سطران كحد أقصى (line-clamp-2) مع ارتفاع محجوز لسطرين دائماً — بعض
              العناوين المخصَّصة سطر واحد وبعضها سطران، فبلا هذا الحجز كانت
              ارتفاعات الشرائح تتفاوت بتبديل السلايدر */}
          {widgetHeading ? (
            <h1
              ref={titleRef}
              className="line-clamp-2 min-h-[76px] text-3xl font-bold leading-tight text-ink lg:min-h-[110px] lg:text-[44px]"
            >
              {widgetHeading}
            </h1>
          ) : (
            <h1
              ref={titleRef}
              className="line-clamp-2 min-h-[76px] text-3xl font-bold leading-tight text-ink lg:min-h-[110px] lg:text-[44px]"
            >
              {content("hero.title1", t("home.heroTitle1"))}{" "}
              <span className="text-primary">{content("hero.title2", t("home.heroTitle2"))}</span>
            </h1>
          )}

          <p ref={subtitleRef} className="mx-auto max-w-xl text-sm leading-relaxed text-ink-soft lg:mx-0 lg:text-base">
            {widgetSubtitle || content("hero.subtitle", t("home.heroSubtitle"))}
          </p>

          {campaign ? (
            /* أزرار نمط الحملة: تصفح المعلمين (ثانوي) + احجز الآن بالخصم (أساسي) */
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
              <Link
                to="/search"
                className="rounded-pill border border-primary px-6 py-3 text-center text-sm font-bold text-primary transition-colors hover:bg-primary/10"
              >
                تصفح المعلمين
              </Link>
              <Link
                to={campaign.ctaLink || "/search"}
                className="rounded-pill px-6 py-3 text-center text-sm font-bold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: widgetButtonColor || "#F5A623" }}
              >
                احجز الآن بالخصم
              </Link>
            </div>
          ) : photoCtas.length > 0 ? (
            /* أزرار CTA مخصَّصة (نمط "صورة عادية") — نص/رابط/لون كل واحد من الداشبورد */
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
              {photoCtas.map((cta, i) => (
                <Link
                  key={i}
                  to={cta.link || "/search"}
                  className="rounded-pill px-6 py-3 text-center text-sm font-bold text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: cta.color || DEFAULT_CTA_COLOR }}
                >
                  {cta.label || "ابدأ الآن"}
                </Link>
              ))}
            </div>
          ) : (
            /* أزرار الدعوة لإجراء: البحث (الأساسي) + تواصل معنا (ثانوي) */
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start">
              <HeroSearchBox
                placeholder={t("home.heroSearchPlaceholder")}
                className="flex-1 sm:max-w-sm"
                onOpenChange={setSearchOpen}
              />

              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 text-sm font-bold text-primary transition-colors hover:text-primary-hover"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                  <Phone size={16} />
                </span>
                {t("home.heroContactCta")}
              </Link>
            </div>
          )}

          {campaign ? (
            <CountdownRow endsAt={campaign.endsAt} />
          ) : (
            heroStats.length > 0 && (
              /* إحصاءات حقيقية — نفس مصدر قسم "أرقامنا" بالصفحة الرئيسية */
              <div className="mt-2 flex flex-wrap justify-center gap-6 border-t border-line pt-6 lg:justify-start">
                {heroStats.map((stat) => {
                  const Icon = STAT_ICONS[stat.icon] || Users;
                  return (
                    <div key={stat.key} className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Icon size={20} />
                      </span>
                      <div className="text-start">
                        <div className="text-lg font-bold text-ink">{formatStatValue(stat.value)}</div>
                        <div className="text-xs text-ink-soft">{stat.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>

        {/* اللوحة الملوَّنة (الصورة) — قصّ قطري بالأعلى فقط. order-first تجعلها
            أعلى لوحة النص على الشاشات الصغيرة (bellow lg) حيث العرض عمودي،
            وlg:order-none يُعيدها لترتيبها الأصلي بالـDOM على الشاشات الكبيرة */}
        <div className="relative order-first min-h-[320px] overflow-hidden sm:aspect-[6/5] sm:min-h-0 lg:order-none lg:aspect-auto lg:w-[45%]">
          <div className="absolute inset-0 lg:[clip-path:var(--hero-clip)]" style={{ "--hero-clip": DIAGONAL_CLIP }}>
            {/* خلفية الغراديانت — ألوانها مشتقة من الصورة الحالية، بحركة بطيئة
                مستمرة وكروسفيد بين الشرائح عند التبديل. */}
            <AnimatePresence initial={false}>
              <motion.div
                key={currentSlide.gradient.join("-")}
                className="absolute inset-0 z-0"
                style={{
                  backgroundImage: `linear-gradient(120deg, ${gradientStops.join(", ")})`,
                  backgroundSize: "300% 300%",
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
                exit={{ opacity: 0 }}
                transition={{
                  opacity: { duration: 1.1, ease: "easeInOut" },
                  backgroundPosition: { duration: 8, repeat: Infinity, ease: "easeInOut" },
                }}
              />
            </AnimatePresence>

            {/* حلقة زخرفية فوق الصورة نفسها (أعلى يسار اللوحة) */}
            <div className="pointer-events-none absolute right-6 top-8 hidden h-20 w-20 rounded-full border-2 border-white/25 lg:block" />

            {/* شارة نسبة الخصم — نمط "حملة/عدّ تنازلي" فقط */}
            {campaign && (
              <div
                className="absolute right-6 top-6 z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full text-white shadow-lift"
                style={{ backgroundColor: widgetTagColor || "#F5A623" }}
              >
                <span className="text-sm font-bold leading-none">{campaign.discountPercent}%</span>
                <span className="text-[9px] leading-none">خصم</span>
              </div>
            )}

            {/* الصورة الحقيقية المرفوعة من الأدمن تظهر بملء اللوحة لكل الأنماط.
                نمط "عرض خاص" حالة خاصة: صورته الأساسية (path) هي ثمبنيل الباقة
                داخل البطاقة بالأسفل، فخلفية اللوحة الكاملة هون تُؤخَذ من صورة
                الخلفية المنفصلة (backgroundPath) إن رُفعت، وإلا يبقى الغراديانت
                وحده بلا صورة كما كان الحال قبل إضافة هذا الحقل.
                باقي الأنماط (عدا ما فيه بطاقة عائمة فوق الصورة — اختيار مادة/عرض
                باقة/أفضل المعلمين) صورها ملصقات تسويقية كاملة (شعار + نص) لا
                صور أجواء عادية — قصّها (object-cover) يقطع عناصر مهمة من حوافها،
                فتظهر كاملة بلا قصّ (object-contain) والفراغ الجانبي يُملأ
                بغراديان الألوان المستخرج من نفس الصورة وقت الرفع. الأنماط ذات
                البطاقة العائمة (isPackageOffer/isFeaturedTeachers/isSubjectPicker)
                صورها خلفية أجواء فقط خلف البطاقة، فتبقى object-cover كما كانت
                (قصّها لا يفقد أي معلومة مهمة). */}
            {backgroundImageSrc && (
              <AnimatePresence initial={false}>
                <motion.img
                  key={backgroundImageSrc}
                  src={backgroundImageSrc}
                  alt=""
                  fetchpriority={slideIndex === 0 ? "high" : undefined}
                  decoding="async"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: "easeInOut" }}
                  className={`absolute inset-0 h-full w-full ${
                    !(isPackageOffer || isFeaturedTeachers || isSubjectPicker)
                      ? "object-cover object-top sm:object-contain lg:object-cover lg:object-top lg:object-[center_20%]"
                      : "object-cover object-top lg:object-[center_20%]"
                  }`}
                />
              </AnimatePresence>
            )}
          </div>

          {/* بطاقة "عرض خاص"/"معلمون مميزون"/"اختيار سريع للمواد" — عائمة فوق
              الخلفية الملوَّنة بلا قصّ قطري (خارج الـwrapper المقصوص عمداً كي
              تبقى مستطيلة واضحة) */}
          {(isPackageOffer || isFeaturedTeachers || isSubjectPicker) && (
            <div className="relative flex h-full items-center p-6 lg:p-8">
              <AnimatePresence initial={false} mode="wait">
                <motion.div
                  key={currentSlide.path}
                  className="w-full"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4 }}
                >
                  {isPackageOffer ? (
                    <PackageOfferCard
                      image={currentSlide.path}
                      pkg={currentSlide.package}
                      oldPrice={currentSlide.oldPrice}
                      tagColor={widgetTagColor}
                      buttonColor={widgetButtonColor}
                    />
                  ) : isFeaturedTeachers ? (
                    <FeaturedTeachersCard teachers={featuredTeachers} />
                  ) : (
                    <SubjectPickerCard subjects={topSubjects} onSelect={(id) => navigate(`/search?subject=${id}`)} />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>

      {/* نقاط تمثّل عدد شرائح الهيرو — قابلة للنقر للانتقال المباشر لأي شريحة */}
      {slides.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goToSlide(i)}
              aria-label={`الانتقال للشريحة ${i + 1}`}
              className={`h-2.5 rounded-full transition-all ${
                i === slideIndex ? "w-7 bg-primary" : "w-2.5 bg-line hover:bg-primary/40"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
