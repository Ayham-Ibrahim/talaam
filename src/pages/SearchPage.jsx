import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ChevronDown, SlidersHorizontal, X, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PageContainer } from "@/components/layout/PageContainer";
import { Seo } from "@/components/seo/Seo";
import { teacherListJsonLd, faqJsonLd } from "@/lib/seo";
import { SearchHero } from "@/components/search/SearchHero";
import { SearchFilters } from "@/components/search/SearchFilters";
import { SortDropdown } from "@/components/search/SortDropdown";
import {
  TeacherCard,
  TeacherCardSkeleton,
} from "@/components/teacher/TeacherCard";
import { Pagination } from "@/components/dashboard/Pagination";
import { FaqSection } from "@/components/common/FaqAccordion";
import { Button, EmptyState, ErrorState } from "@/components/ui";
import { useTeachers } from "@/hooks/useTeachers";
import { useFilters, usePageContentText } from "@/hooks/useMeta";
import { useT } from "@/hooks/useT";
import { gradeNumberById, gradePrefixById } from "@/lib/curriculumGradeConvert";

const RESULTS_PER_PAGE = 12;

// أسئلة شائعة افتراضية — نفس النصوص الموجودة كـdefaultValue بـpageContentFields.js
// (صفحة "search")، الأدمن يعدّلها من لوحة محتوى الصفحات الثابتة
const DEFAULT_FAQS = [
  {
    question: "كيف أختار المعلم المناسب لي؟",
    answer:
      "يمكنك تصفية النتائج حسب المادة والمرحلة الدراسية والمنهج واللغة والسعر والتقييم، ثم مقارنة الملفات الشخصية للمعلمين المعتمدين قبل الحجز.",
  },
  {
    question: "هل كل المعلمين الظاهرين بالبحث موثّقون؟",
    answer: "نعم، لا يظهر أي معلم بنتائج البحث العامة إلا بعد مراجعة وثائقه والموافقة عليه من فريق TAALAM.",
  },
  {
    question: "ماذا لو لم أجد معلماً يناسب احتياجي بالضبط؟",
    answer: "جرّب تخفيف بعض الفلاتر (مثل المنهج أو اللغة) أو تواصل معنا مباشرة وسنساعدك بإيجاد المعلم المناسب.",
  },
];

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

const DEFAULT_FILTERS = {
  level: "school",
  grade: null,
  major: null,
  courseField: null,
  subject: null,
  curriculum: null,
  language: null,
  minPrice: null,
  maxPrice: null,
  minRating: null,
  sort: "rating",
};

// تغيير حقل أب يمسح الحقول التابعة له — كي لا تبقى مثلاً "الصف 11" مختارة بعد
// التحويل لـ"جامعي"، أو مادة مدرسية بعد التحويل لـ"دورات" (قوائمها تتغير مع النوع).
// الهرمية الإجبارية بالفلتر المدرسي: المنهاج ← الصف ← المادة — تغيير أي حلقة
// يمسح كل ما بعدها (راجع التعليق بـSearchFilters.jsx) كي لا يبقى اختيار غير
// متوافق مع الحلقة الجديدة (مادة تخص منهج/صف لم يعودا مختارين مثلاً).
const DEPENDENTS = {
  level: ["grade", "major", "courseField", "subject", "curriculum"],
  curriculum: ["grade", "subject"],
  grade: ["subject"],
};

const SORT_KEYS = [
  { value: "rating", labelKey: "search.sortRating" },
  { value: "students", labelKey: "search.sortStudents" },
  { value: "oldest", labelKey: "search.sortOldest" },
];

const PRICE_DEBOUNCE_MS = 500;

function useDebouncedValue(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

const optionLabel = (options, value) =>
  options?.find((o) => String(o.value) === String(value))?.label ??
  String(value);

export function SearchPage() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();

  // يدعم الدخول المباشر برابط مُفلتَر مسبقاً (مثلاً بطاقات "أنواع التعليم" في
  // الصفحة الرئيسية: /search?type=school) — القيمة الأولية فقط عبر دالة lazy
  // init، لا تتزامن مع الرابط بعدها؛ اختيار المستخدم اليدوي هو مصدر الحقيقة لاحقاً.
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  // الفلاتر تُطبَّق فوراً عند الاختيار (لا draft/زر تطبيق) — ما عدا حقلَي
  // السعر المكتوبين يدوياً فيُؤخَّران قليلاً كي لا يُرسَل طلب لكل رقم.
  const [values, setValues] = useState(() => ({
    ...DEFAULT_FILTERS,
    level: searchParams.get("type") ?? DEFAULT_FILTERS.level,
    // يدعم أيضاً دخول مباشر مُفلتَر بمادة (ويدجت "اختيار سريع للمواد" بالهيرو: /search?subject=5)
    // — قيم خيارات الدروب داون (meta.subjects/curricula) أرقام (id)، فلازم
    // تحويل الرابط النصّي لرقم، وإلا SmoothSelect ما يلاقي الخيار المطابق
    // (مقارنة ===) ويبقى عارضاً "الكل" رغم أنّ الفلتر الفعلي مطبَّق بصمت
    subject: parseIdParam(searchParams.get("subject")) ?? DEFAULT_FILTERS.subject,
    // ودخول مباشر مُفلتَر بمنهج (اقتراحات صندوق بحث الهيرو: /search?curriculum=4)
    curriculum: parseIdParam(searchParams.get("curriculum")) ?? DEFAULT_FILTERS.curriculum,
    // ودخول مباشر مُفلتَر بصف (اقتراحات صندوق بحث الهيرو: /search?grade=10) —
    // خلافاً لـsubject/curriculum، قيم خيارات الصفوف (meta.grades) نصّية أصلاً
    // (value: String(g))، فتُقرأ كما هي بلا تحويل لرقم
    grade: searchParams.get("grade") ?? DEFAULT_FILTERS.grade,
    major: parseIdParam(searchParams.get("major")) ?? DEFAULT_FILTERS.major,
    courseField: parseIdParam(searchParams.get("courseField")) ?? DEFAULT_FILTERS.courseField,
    language: searchParams.get("language") ?? DEFAULT_FILTERS.language,
    minPrice: parseNumParam(searchParams.get("minPrice")) ?? DEFAULT_FILTERS.minPrice,
    maxPrice: parseNumParam(searchParams.get("maxPrice")) ?? DEFAULT_FILTERS.maxPrice,
    minRating: parseNumParam(searchParams.get("minRating")) ?? DEFAULT_FILTERS.minRating,
    sort: searchParams.get("sort") ?? DEFAULT_FILTERS.sort,
  }));
  const [filtersOpen, setFiltersOpen] = useState(false);
  // يدعم أيضاً دخول مباشر برابط فيه رقم صفحة محدَّد (مشاركة نتيجة بحث معيّنة)
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get("page"));
    return Number.isInteger(p) && p > 0 ? p : 1;
  });
  const resultsRef = useRef(null);
  const minPrice = useDebouncedValue(values.minPrice, PRICE_DEBOUNCE_MS);
  const maxPrice = useDebouncedValue(values.maxPrice, PRICE_DEBOUNCE_MS);

  // المواد تُجلَب حسب نوع التعليم المختار كي لا تُعرض مواد جامعية ضمن "مدرسي"
  // مثلاً. "الصف" مدرسي حصراً ويظهر حتى بلا نوع مختار صراحة (انظر showGrade
  // بـ SearchFilters، وgrades بالباك اند توجد فقط لـschool/null) — فإن اختير
  // صف بلا نوع نفترض "مدرسي" ضمنياً عند جلب meta، وإلا بقيت قائمة المواد
  // تشمل الجامعي والدورات رغم اختيار صف مدرسي (الفلتر لازم يكون تراكمياً لا
  // مستقلاً).
  const effectiveLevel = values.level ?? (values.grade ? "school" : undefined);
  const { data: meta } = useFilters(effectiveLevel);

  const filters = useMemo(
    () => ({
      type: values.level ?? undefined,
      subject: values.subject ?? undefined,
      curriculum: values.curriculum ?? undefined,
      grade: values.grade ?? undefined,
      language: values.language ?? undefined,
      major: values.major ?? undefined,
      courseField: values.courseField ?? undefined,
      q: q || undefined,
      minPrice: minPrice ?? undefined,
      maxPrice: maxPrice ?? undefined,
      minRating: values.minRating ?? undefined,
      sort: values.sort ?? undefined,
    }),
    [
      q,
      values.level,
      values.subject,
      values.curriculum,
      values.grade,
      values.major,
      values.courseField,
      values.language,
      values.minRating,
      values.sort,
      minPrice,
      maxPrice,
    ],
  );

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useTeachers({ ...filters, page, perPage: RESULTS_PER_PAGE });
  const teachers = data?.data ?? [];
  const total = data?.total;
  const totalPages = data?.lastPage ?? 1;
  // اسم خانة المادة (مثلاً "علوم متقدمة") لمزيج منهج+صف+مادة الفلتر الحالي —
  // null لو الفلتر غير مكتمل (بلا منهج/صف/مادة معاً) أو المزيج بلا تصنيف
  const subjectSlotLabel = data?.subjectSlotLabel;

  // تغيير أي فلتر (أو البحث النصي) يرجع للصفحة الأولى — الصفحة الحالية
  // بفلتر سابق قد لا تكون موجودة أصلاً بنتائج الفلتر الجديد. نتجاهل أول
  // تشغيل (التحميل الأول) كي لا يُفقَد رقم الصفحة القادم من الرابط أعلاه.
  const skipNextPageReset = useRef(true);
  useEffect(() => {
    if (skipNextPageReset.current) {
      skipNextPageReset.current = false;
      return;
    }
    setPage(1);
  }, [filters]);

  // مزامنة الفلاتر الحالية مع رابط الصفحة (?q=&type=&subject=...) كي يبقى
  // البحث قابلاً للمشاركة وثابتاً عند تحديث الصفحة — replace لا push، كي لا
  // يتراكم سجل تصفّح بكل تغيير فلتر
  useEffect(() => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    if (values.level) next.set("type", values.level);
    if (values.grade) next.set("grade", values.grade);
    if (values.major != null) next.set("major", values.major);
    if (values.courseField != null) next.set("courseField", values.courseField);
    if (values.subject != null) next.set("subject", values.subject);
    if (values.curriculum != null) next.set("curriculum", values.curriculum);
    if (values.language) next.set("language", values.language);
    if (values.minPrice != null) next.set("minPrice", values.minPrice);
    if (values.maxPrice != null) next.set("maxPrice", values.maxPrice);
    if (values.minRating != null) next.set("minRating", values.minRating);
    if (values.sort && values.sort !== DEFAULT_FILTERS.sort) next.set("sort", values.sort);
    if (page > 1) next.set("page", String(page));
    setSearchParams(next, { replace: true });
  }, [q, values, page, setSearchParams]);

  const goToPage = (p) => {
    setPage(p);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // قائمة أسئلة شائعة ديناميكية (إضافة/حذف حر من الداشبورد، راجع
  // FaqListEditor.jsx) — فاضية = ما يظهر إطلاقاً (راجع FaqSection)
  const faqContent = usePageContentText("search");
  const faqs = (faqContent("faqs", DEFAULT_FAQS) || []).filter((faq) => faq.question && faq.answer);

  const handleChange = (key, value) =>
    setValues((prev) => {
      if (prev[key] === value) return prev;
      const next = { ...prev, [key]: value };
      (DEPENDENTS[key] ?? []).forEach((dep) => {
        next[dep] = null;
      });
      return next;
    });
  const handleReset = () => {
    setValues(DEFAULT_FILTERS);
    setFiltersOpen(false);
  };

  // شرائح الفلاتر النشطة فوق النتائج — كل شريحة تُزال بنقرة وتمرّ بنفس
  // handleChange فتمسح توابعها كذلك.
  const activeChips = [
    values.grade && {
      key: "grade",
      label: values.curriculum
        ? `${gradePrefixById(values.curriculum, t("search.grade"))} ${gradeNumberById(values.curriculum, Number(values.grade))}`
        : optionLabel(meta?.grades, values.grade),
    },
    values.major && {
      key: "major",
      label: optionLabel(meta?.majors, values.major),
    },
    values.courseField && {
      key: "courseField",
      label: optionLabel(meta?.courseFields, values.courseField),
    },
    values.subject && {
      key: "subject",
      label: optionLabel(meta?.subjects, values.subject),
    },
    values.curriculum && {
      key: "curriculum",
      label: optionLabel(meta?.curricula, values.curriculum),
    },
    values.language && {
      key: "language",
      label: optionLabel(meta?.languages, values.language),
    },
    values.minRating != null && {
      key: "minRating",
      label: (
        <>
          {values.minRating}
          {values.minRating < 5 && "+"}{" "}
          <Star size={12} className="fill-star text-star" />
        </>
      ),
    },
    (values.minPrice != null || values.maxPrice != null) && {
      key: "price",
      label: `${t("search.price")}: ${values.minPrice ?? 0} – ${values.maxPrice ?? "∞"}`,
    },
  ].filter(Boolean);
  const removeChip = (key) => {
    if (key === "price") {
      setValues((prev) => ({ ...prev, minPrice: null, maxPrice: null }));
    } else {
      handleChange(key, null);
    }
  };

  const seoTitle = q
    ? `نتائج البحث عن "${q}" | مدرسون معتمدون - TAALAM`
    : "ابحث عن معلم خصوصي معتمد | TAALAM";
  const seoDescription = q
    ? `تصفّح أفضل المعلمين المعتمدين لـ "${q}" على TAALAM — قارن التقييمات والمناهج واللغات واحجز حصتك مباشرة.`
    : "تصفّح وقارن بين مئات المعلمين المعتمدين حسب المادة والمرحلة والمنهج واللغة والتقييم، واحجز حصتك الخصوصية الآن على TAALAM.";

  return (
    <PageContainer>
      <Seo
        title={seoTitle}
        description={seoDescription}
        path="/search"
        jsonLd={[teacherListJsonLd(teachers), faqJsonLd(faqs)].filter(Boolean)}
        pageKey="search"
      />
      <div className="container-app py-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          {/*
            Below `lg`, this used to be a permanently-expanded ~6-field
            filter panel that rendered FIRST in DOM — i.e. above SearchHero
            and above any results, so mobile visitors had to scroll past
            the entire filter form before seeing anything else. Desktop is
            unchanged (still the permanent sidebar); mobile now gets
            SearchHero first, with filters tucked behind a collapsed
            toggle further down the page (see below).
          */}
          <div className="hidden lg:block">
            <SearchFilters
              meta={meta}
              value={values}
              onChange={handleChange}
              onReset={handleReset}
            />
          </div>

          <div className="flex-1">
            <SearchHero
              activeType={values.level}
              onSelectType={(v) => handleChange("level", v)}
            />

            {/* Mobile-only filter toggle + collapsible drawer */}
            <div className="mt-4 lg:hidden">
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-bold text-ink transition-colors hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal size={16} />
                  {t("search.filterTitle")}
                  {activeChips.length > 0 && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-white">
                      {activeChips.length}
                    </span>
                  )}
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
                      <SearchFilters
                        meta={meta}
                        value={values}
                        onChange={handleChange}
                        onReset={handleReset}
                        onDone={() => setFiltersOpen(false)}
                        resultsCount={total}
                        hideHeading
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Sort + search row */}
            <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
              <div className="w-full sm:max-w-sm">
                <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5">
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={t("search.searchPlaceholder")}
                    className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
                  />
                  <Search size={18} className="text-ink-soft" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                {total != null && (
                  <span className="text-sm text-ink-soft">
                    <span className="font-bold text-ink">{total}</span>{" "}
                    {t("search.resultsCount")}
                    {subjectSlotLabel && (
                      <span className="text-ink-soft"> — {subjectSlotLabel}</span>
                    )}
                  </span>
                )}
                <span className="text-sm font-bold text-primary">
                  {t("search.sortBy")}
                </span>
                <SortDropdown
                  value={values.sort}
                  onChange={(v) => handleChange("sort", v)}
                  options={SORT_KEYS.map((opt) => ({ value: opt.value, label: t(opt.labelKey) }))}
                />
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => removeChip(chip.key)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                  >
                    {chip.label}
                    <X size={12} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-medium text-ink-soft underline-offset-2 hover:text-ink hover:underline"
                >
                  {t("search.clearAll")}
                </button>
              </div>
            )}

            {/* شبكة النتائج — ترقيم صفحات كلاسيكي (12 معلماً بالصفحة)، لا سحب لانهائي */}
            <div ref={resultsRef} className="mt-6">
              {isError ? (
                <ErrorState onRetry={refetch} />
              ) : (
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-4 lg:gap-y-3">
                  {isLoading
                    ? Array.from({ length: RESULTS_PER_PAGE }).map((_, i) => (
                        <TeacherCardSkeleton key={i} />
                      ))
                    : teachers.map((teacher) => (
                        <TeacherCard key={teacher.id} teacher={teacher} />
                      ))}
                </div>
              )}

              {!isLoading && !isError && teachers.length > 0 && totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
                </div>
              )}

              {!isLoading &&
                !isError &&
                teachers.length === 0 &&
                (activeChips.length > 0 ? (
                  <EmptyState
                    title={t("search.emptyFiltered")}
                    hint={t("search.emptyFilteredHint")}
                    action={
                      <Button variant="outline" onClick={handleReset}>
                        {t("search.clearAll")}
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    title={t("states.empty")}
                    hint={t("states.emptyHint")}
                  />
                ))}
            </div>
          </div>
        </div>
      </div>

      <FaqSection title={t("search.faqTitle")} faqs={faqs} />
    </PageContainer>
  );
}
