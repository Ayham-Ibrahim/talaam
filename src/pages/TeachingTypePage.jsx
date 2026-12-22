import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams, Navigate } from "react-router-dom";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PageContainer } from "@/components/layout/PageContainer";
import { Seo } from "@/components/seo/Seo";
import { teacherListJsonLd, faqJsonLd } from "@/lib/seo";
import { TeachingTypeBanner } from "@/components/teaching/TeachingTypeBanner";
import { TeachingTypeFilters } from "@/components/teaching/TeachingTypeFilters";
import { TeachingTypeSeoSection } from "@/components/teaching/TeachingTypeSeoSection";
import {
  TEACHING_TYPE_SLUGS,
  SLUG_TO_TEACHER_TYPE,
} from "@/components/teaching/teachingTypeConfig";
import {
  TeacherCard,
  TeacherCardSkeleton,
} from "@/components/teacher/TeacherCard";
import { EmptyState, ErrorState } from "@/components/ui";
import { Pagination } from "@/components/dashboard/Pagination";
import { useTeachers } from "@/hooks/useTeachers";
import { useFilters, usePageContentText } from "@/hooks/useMeta";
import { useT } from "@/hooks/useT";
import { TrainingCenterFilters } from "../components/teacher/TrainingCenterFilters";

// عنوان/وصف مخصَّص لكل نوع — يطابق صياغة بحث المستخدم الفعلية ("خصوصي"،
// "أونلاين"، "الإمارات") بدل قالب عام واحد مكرر بتغيير كلمة واحدة بين الصفحات
const TYPE_SEO = {
  school: {
    title: "دروس خصوصي مدرسية أونلاين في الإمارات | TAALAM",
    description:
      "احجز درساً خصوصياً مدرسياً أونلاين مع معلمين معتمدين في المناهج البريطانية والأمريكية والإماراتية، لكل المراحل من الأول حتى الثاني عشر، بأي إمارة.",
    // فقرة نصية حقيقية تظهر للزائر فعلياً (لا نص مخفي) — تحتوي الكلمات
    // المستهدفة طبيعياً بدل صفحة بلا أي محتوى نصي يربطها بكلمات البحث
    intro:
      "توفّر TAALAM دروساً خصوصية أونلاين لجميع المراحل الدراسية في الإمارات، من الصف الأول حتى الثاني عشر، بمعلمين معتمدين في المناهج البريطانية والأمريكية والإماراتية. احجز حصتك الأولى مع معلم خصوصي في دبي أو أبوظبي أو الشارقة أو أي إمارة أخرى خلال دقائق، وقارن بين المعلمين حسب المادة والمرحلة الدراسية والتقييم وسعر الحصة قبل الاشتراك. كل معلم على المنصة يمرّ بمراجعة شهاداته وخبرته قبل الظهور للطلاب، وتتوفّر حصص فردية أو ضمن مجموعة صغيرة حسب حاجة الطالب. سواء كنت تبحث عن معلم لمساعدة ابنك في مادة معينة أو مراجعة مكثفة قبل الامتحانات النهائية، يمكنك إيجاد المعلم المناسب والبدء بالتعلّم أونلاين بمرونة تامة بالوقت الذي يناسبك.",
    faqs: [
      {
        question: "كم تكلفة الدرس الخصوصي الأونلاين في الإمارات؟",
        answer:
          "تختلف تكلفة الدرس الخصوصي الأونلاين حسب المادة والمرحلة الدراسية وخبرة المعلم، وتظهر بوضوح في صفحة كل معلم قبل الحجز. يمكنك مقارنة الأسعار بين عدة معلمين معتمدين واختيار ما يناسب ميزانيتك.",
      },
      {
        question: "هل يمكن حجز حصة تجريبية مجانية قبل الاشتراك؟",
        answer:
          "نعم، يتيح العديد من المعلمين على TAALAM حصة تجريبية مجانية أو بسعر رمزي للتأكد من أسلوب الشرح قبل الاشتراك بباقة حصص كاملة.",
      },
      {
        question: "ما الفرق بين المعلم الخصوصي والمدرس الجامعي على المنصة؟",
        answer:
          "المعلم الخصوصي هنا متخصص بمناهج المرحلة المدرسية من الأول حتى الثاني عشر بالمناهج البريطانية والأمريكية والإماراتية، بينما المدرس الجامعي متخصص بمواد وتخصصات المرحلة الجامعية. كلاهما معتمد على TAALAM بعد مراجعة مؤهلاته وخبرته.",
      },
    ],
  },
  university: {
    title: "مدرس جامعي خصوصي أونلاين في الإمارات | TAALAM",
    description:
      "دروس خصوصية جامعية أونلاين في جميع التخصصات، مع مدرّسين وخبراء أكاديميين معتمدين، حجز فوري ومتابعة أداء دورية.",
    intro:
      "تتيح لك TAALAM إيجاد مدرس جامعي خصوصي أونلاين في الإمارات لمساعدتك بأي تخصص أو مادة جامعية، من الهندسة والعلوم إلى إدارة الأعمال والأدب واللغات. المدرّسون والخبراء الأكاديميون على المنصة معتمدون بعد مراجعة مؤهلاتهم العلمية وخبرتهم العملية، ويمكنك حجز حصتك الأولى فوراً دون انتظار. تناسب هذه الحصص الطالب الجامعي الذي يحتاج شرحاً إضافياً لمادة صعبة، أو مساعدة بمشروع تخرج أو بحث أكاديمي، أو تحضيراً مكثفاً لامتحان نهائي. يمكنك متابعة أدائك بشكل دوري مع المدرّس نفسه عبر باقات حصص متعددة بدل حصة واحدة متفرقة، ما يضمن استمرارية حقيقية في الفهم بدل حل سريع لمشكلة لحظية. كل ذلك أونلاين بالكامل وبمرونة تامة بالوقت والمكان، من أي إمارة كنت فيها.",
    faqs: [
      {
        question: "كم تكلفة الدرس الجامعي الخصوصي الأونلاين؟",
        answer:
          "تختلف التكلفة حسب التخصص وعدد الحصص المطلوبة وخبرة المدرّس، وتظهر بوضوح في صفحة كل مدرّس قبل الحجز. يمكنك مقارنة عدة مدرّسين بنفس التخصص واختيار الأنسب لميزانيتك.",
      },
      {
        question: "هل يمكن حجز حصة تجريبية مجانية قبل الاشتراك؟",
        answer:
          "نعم، يتيح عدد من المدرّسين الجامعيين على TAALAM حصة تجريبية مجانية أو بسعر رمزي قبل الاشتراك بباقة حصص كاملة، للتأكد من ملاءمة أسلوب الشرح لك.",
      },
      {
        question: "ما الفرق بين المدرس الجامعي ومراكز التدريب على المنصة؟",
        answer:
          "المدرس الجامعي يقدّم دروساً خصوصية فردية بمواد وتخصصات أكاديمية محددة، بينما مراكز التدريب تقدّم دورات تدريبية منظَّمة بشهادات معتمدة في مجالات مهنية متنوعة. كلاهما معتمد على TAALAM وفق مراجعة مستقلة.",
      },
    ],
  },
  training: {
    title: "دورات تدريبية معتمدة أونلاين في الإمارات | TAALAM",
    description:
      "تصفّح دورات تدريبية من مراكز معتمدة في الإمارات، بشهادات موثوقة ومدربين محترفين في مجالات متنوعة.",
    intro:
      "تجمع TAALAM لك أفضل مراكز التدريب المعتمدة في الإمارات لتصفّح دوراتها التدريبية أونلاين ومقارنتها بسهولة قبل التسجيل. تغطي الدورات المتاحة مجالات متنوعة مثل اللغات ومهارات الأعمال والتقنية والتطوير المهني، بمدربين محترفين وشهادات موثوقة عند إتمام الدورة. يمكنك تصفية الدورات حسب المجال والمستوى والسعر لإيجاد ما يناسب هدفك المهني أو الدراسي بسرعة. كل مركز تدريب على المنصة يمرّ بمراجعة قبل الظهور للطلاب، فتطمئن أن الشهادة التي ستحصل عليها معترف بها فعلياً عند جهة الاعتماد الخاصة بها. سواء كنت تبحث عن دورة قصيرة لصقل مهارة محددة أو برنامجاً تدريبياً أشمل، يمكنك حجز مكانك أونلاين خلال دقائق والبدء بالتعلّم من أي إمارة كنت فيها.",
    faqs: [
      {
        question: "هل الشهادات الصادرة عن مراكز التدريب على TAALAM معتمدة؟",
        answer:
          "نعم، مراكز التدريب الظاهرة على المنصة تمرّ بمراجعة قبل قبولها، والشهادة الصادرة عن كل دورة معترف بها من جهة الاعتماد الخاصة بذلك المركز كما هو موضّح بصفحة الدورة.",
      },
      {
        question: "هل يمكن حجز دورة تدريبية أونلاين بالكامل؟",
        answer:
          "نعم، جميع الدورات المعروضة هنا تُقدَّم أونلاين بالكامل، ما يتيح لك المتابعة من أي إمارة أو حتى خارج الإمارات بمرونة بالوقت الذي يناسبك.",
      },
      {
        question: "ما الفرق بين مركز التدريب والمعلم الخصوصي على المنصة؟",
        answer:
          "مركز التدريب يقدّم دورات منظَّمة بمنهج وجدول زمني محدد وشهادة عند الإتمام، بينما المعلم الخصوصي يقدّم حصصاً فردية مرنة حسب حاجة الطالب بدون شهادة رسمية. كلاهما معتمد على TAALAM بعد مراجعة مستقلة.",
      },
    ],
  },
};

const RESULTS_PER_PAGE = 12;

// الهرمية الإجبارية بفلتر صفحة مدرسي: المنهاج ← الصف ← المادة — تغيير أي حلقة
// يمسح كل ما بعدها (نفس DEPENDENTS بـSearchPage.jsx تماماً). جامعي/دورات ما
// إلهن منهاج/صف أصلاً (راجع isSchool بـTeachingTypeFilters) فهاي القيم بتضل
// null دايماً بتلك الصفحات، لا تأثير.
const DEPENDENTS = {
  curriculum: ["grade", "subject"],
  grade: ["subject"],
};

const DEFAULT_FILTERS = {
  grade: null,
  subject: null,
  curriculum: null,
  major: null,
  courseField: null, // Added courseField for training centers
  language: null,
  minPrice: null,
  maxPrice: null,
  minRating: null,
};

/** رقم id صحيح من باراميتر رابط نصّي، أو null إن كان غائباً/غير رقمي */
function parseIdParam(raw) {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) ? n : null;
}

/** رقم (صحيح أو عشري) من باراميتر رابط نصّي — للسعر والتقييم، أو null إن كان غائباً/غير رقمي */
function parseNumParam(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function TeachingTypePage() {
  const t = useT();
  const { type } = useParams();
  const isValidSlug = TEACHING_TYPE_SLUGS.includes(type);
  const slug = isValidSlug ? type : "school";

  const [searchParams, setSearchParams] = useSearchParams();

  // يدعم الدخول المباشر برابط مُفلتَر مسبقاً (مشاركة نتيجة فلترة معيّنة) —
  // القيمة الأولية فقط عبر دالة lazy init، لا تتزامن مع الرابط بعدها؛ اختيار
  // المستخدم اليدوي هو مصدر الحقيقة لاحقاً (نفس نمط SearchPage.jsx)
  const [selected, setSelected] = useState(() => ({
    ...DEFAULT_FILTERS,
    grade: searchParams.get("grade") ?? DEFAULT_FILTERS.grade,
    subject: parseIdParam(searchParams.get("subject")) ?? DEFAULT_FILTERS.subject,
    curriculum: parseIdParam(searchParams.get("curriculum")) ?? DEFAULT_FILTERS.curriculum,
    major: parseIdParam(searchParams.get("major")) ?? DEFAULT_FILTERS.major,
    courseField: parseIdParam(searchParams.get("courseField")) ?? DEFAULT_FILTERS.courseField,
    language: searchParams.get("language") ?? DEFAULT_FILTERS.language,
    minPrice: parseNumParam(searchParams.get("minPrice")) ?? DEFAULT_FILTERS.minPrice,
    maxPrice: parseNumParam(searchParams.get("maxPrice")) ?? DEFAULT_FILTERS.maxPrice,
    minRating: parseNumParam(searchParams.get("minRating")) ?? DEFAULT_FILTERS.minRating,
  }));
  const [filtersOpen, setFiltersOpen] = useState(false);
  // يدعم أيضاً دخول مباشر برابط فيه رقم صفحة محدَّد
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get("page"));
    return Number.isInteger(p) && p > 0 ? p : 1;
  });
  const resultsRef = useRef(null);

  const { data: meta } = useFilters(slug);

  const filters = useMemo(
    () => ({
      type: SLUG_TO_TEACHER_TYPE[slug],
      grade: selected.grade ?? undefined,
      subject: selected.subject ?? undefined,
      curriculum: selected.curriculum ?? undefined,
      major: selected.major ?? undefined,
      courseField: selected.courseField ?? undefined, // Pass courseField to query
      language: selected.language ?? undefined,
      minPrice: selected.minPrice ?? undefined,
      maxPrice: selected.maxPrice ?? undefined,
      minRating: selected.minRating ?? undefined,
      sort: "rating",
    }),
    [slug, selected],
  );

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useTeachers({ ...filters, page, perPage: RESULTS_PER_PAGE });
  const teachers = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.lastPage ?? 1;
  // اسم خانة المادة (مثلاً "علوم متقدمة") لمزيج منهج+صف+مادة الفلتر الحالي —
  // null لو الفلتر غير مكتمل (بلا منهج/صف/مادة معاً) أو المزيج بلا تصنيف
  const subjectSlotLabel = data?.subjectSlotLabel;

  // تغيير أي فلتر يرجع للصفحة الأولى — الصفحة الحالية بفلتر سابق قد لا تكون
  // موجودة أصلاً بنتائج الفلتر الجديد. نتجاهل أول تشغيل (التحميل الأول) كي لا
  // يُفقَد رقم الصفحة القادم من الرابط أعلاه.
  const skipNextPageReset = useRef(true);
  useEffect(() => {
    if (skipNextPageReset.current) {
      skipNextPageReset.current = false;
      return;
    }
    setPage(1);
  }, [filters]);

  // مزامنة الفلاتر الحالية مع رابط الصفحة (?grade=&subject=...) كي تبقى
  // النتيجة قابلة للمشاركة وثابتة عند تحديث الصفحة — replace لا push، كي لا
  // يتراكم سجل تصفّح بكل تغيير فلتر. نوع التعليم (slug) جزء من المسار نفسه
  // (/teaching/:type) فلا داعي لتكراره هون كـquery param.
  useEffect(() => {
    const next = new URLSearchParams();
    if (selected.grade) next.set("grade", selected.grade);
    if (selected.subject != null) next.set("subject", selected.subject);
    if (selected.curriculum != null) next.set("curriculum", selected.curriculum);
    if (selected.major != null) next.set("major", selected.major);
    if (selected.courseField != null) next.set("courseField", selected.courseField);
    if (selected.language) next.set("language", selected.language);
    if (selected.minPrice != null) next.set("minPrice", selected.minPrice);
    if (selected.maxPrice != null) next.set("maxPrice", selected.maxPrice);
    if (selected.minRating != null) next.set("minRating", selected.minRating);
    if (page > 1) next.set("page", String(page));
    setSearchParams(next, { replace: true });
  }, [selected, page, setSearchParams]);

  const goToPage = (p) => {
    setPage(p);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleChange = (key, value) =>
    setSelected((prev) => {
      if (prev[key] === value) return prev;
      const next = { ...prev, [key]: value };
      (DEPENDENTS[key] ?? []).forEach((dep) => {
        next[dep] = null;
      });
      return next;
    });
  const handleReset = () => {
    setSelected(DEFAULT_FILTERS);
    setFiltersOpen(false);
  };
  const isTrainingPage = slug === "training";

  // يدمج نص مخصَّص من لوحة الأدمن (إن وُجد) فوق الفقرة/الأسئلة الافتراضية
  // المبرمَجة أعلاه — content(key, fallback) تعيد fallback كما هو إن لم
  // يُعدِّل الأدمن هذا الحقل تحديداً (راجع pageContentFields.js لنفس المفاتيح).
  // يبقى هذا الهوك قبل أي return مبكر (isValidSlug) احتراماً لقاعدة ثبات ترتيب
  // الهوكس — slug نفسه يبقى "school" افتراضياً حتى لو الرابط غير صالح (أعلاه)
  // فلا قيمة undefined هنا رغم ذلك.
  const content = usePageContentText(`teaching-${slug}`);
  const intro = content("intro", TYPE_SEO[slug].intro);
  // قائمة أسئلة شائعة ديناميكية (إضافة/حذف حر من الداشبورد، راجع
  // FaqListEditor.jsx) — فاضية = لا يظهر القسم إطلاقاً (راجع filter أدناه)
  const faqs = (content("faqs", TYPE_SEO[slug].faqs) || []).filter((faq) => faq.question && faq.answer);

  if (!isValidSlug) return <Navigate to="/" replace />;


  // Choose the correct filter component based on whether it's a training center page
  const renderFilters = (isMobile = false) => {
    const commonProps = {
      meta,
      value: selected,
      onChange: handleChange,
      onReset: handleReset,
      ...(isMobile ? { hideHeading: true } : {}),
    };

    if (slug === "training") {
      return <TrainingCenterFilters {...commonProps} />;
    }
    return <TeachingTypeFilters {...commonProps} />;
  };

  return (
    <PageContainer>
      <Seo
        title={TYPE_SEO[slug].title}
        description={TYPE_SEO[slug].description}
        path={`/teaching/${slug}`}
        jsonLd={[teacherListJsonLd(teachers), faqJsonLd(faqs)].filter(Boolean)}
        pageKey={`teaching-${slug}`}
      />
      <div className="container-app py-8">
        <TeachingTypeBanner slug={slug} teachersCount={total} />

        {/* العنوان الرئيسي والعنوان الفرعي مع تطبيق الشرط لمراكز التدريب */}
        <div className="mt-10">
          <h2 className="font-cairo text-xl font-bold text-ink sm:text-2xl">
            {isTrainingPage
              ? t("teachingType.trainingCentersHeading") ||
                "شركاء التدريب المتاحون"
              : t("teachingType.teachersHeading")}
          </h2>
          <p className="mt-1 font-cairo text-sm text-ink-soft">
            {isTrainingPage
              ? t("teachingType.trainingCentersSubheading") ||
                "تصفح أفضل شركاء التدريب المعتمدين واحجز دوراتك الآن"
              : t("teachingType.teachersSubheading")}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-8 lg:flex-row">
          {/* الشريط الجانبي — سطح المكتب */}
          <div className="hidden lg:block">{renderFilters(false)}</div>

          <div className="flex-1">
            {/* زر إظهار الفلاتر — الجوال فقط */}
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className="flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-bold text-ink transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal size={16} />
                  {t("teachingType.filterTitle")}
                </span>
                <motion.span
                  animate={{ rotate: filtersOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="motion-reduce:transition-none"
                >
                  <ChevronDown size={16} className="text-ink-soft" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {filtersOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 rounded-2xl border border-line bg-surface p-5">
                      {renderFilters(true)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div ref={resultsRef} className="mt-6 lg:mt-0">
              {!isLoading && !isError && subjectSlotLabel && (
                <p className="mb-3 text-sm text-ink-soft">{subjectSlotLabel}</p>
              )}
              {isError ? (
                <ErrorState onRetry={refetch} />
              ) : (
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-4 lg:gap-y-3">
                  {isLoading
                    ? Array.from({ length: RESULTS_PER_PAGE }).map((_, i) => (
                        <TeacherCardSkeleton key={i} />
                      ))
                    : teachers.map((teacher) => (
                        <TeacherCard key={teacher.id} teacher={teacher} courseMode={isTrainingPage} />
                      ))}
                </div>
              )}

              {!isLoading && !isError && teachers.length > 0 && totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
                </div>
              )}

              {!isLoading && !isError && teachers.length === 0 && (
                <EmptyState
                  title={t("teachingType.empty")}
                  hint={t("teachingType.emptyHint")}
                />
              )}
            </div>
          </div>
        </div>

        <TeachingTypeSeoSection intro={intro} faqs={faqs} />
      </div>
    </PageContainer>
  );
}
