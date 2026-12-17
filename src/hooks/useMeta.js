import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { packageService, courseService, reviewService, metaService } from '@/services';
import { legalPageService } from '@/services/legalPageService';
import { seoSettingService } from '@/services/seoSettingService';
import { pageContentService } from '@/services/pageContentService';
import { heroImageService } from '@/services/heroImageService';
import { featuredReviewService } from '@/services/featuredReviewService';
import { academicSupporterService } from '@/services/academicSupporterService';
import { useAuthStore } from '@/store';

export function usePackages(teacherId) {
  // باقات الحملة تظهر لحسابات الحملة فقط — المشاهد جزء من المفتاح كي لا يُعاد كاش زائر بعد الدخول
  const viewerId = useAuthStore((s) => s.user?.id ?? 'guest');
  return useQuery({
    queryKey: [...queryKeys.teachers.packages(teacherId), viewerId],
    queryFn: () => packageService.getByTeacher(teacherId),
    enabled: !!teacherId,
  });
}

export function useCourses(teacherId) {
  return useQuery({
    queryKey: queryKeys.teachers.courses(teacherId),
    queryFn: () => courseService.getByTeacher(teacherId),
    enabled: !!teacherId,
  });
}

/** باقات الدعم الأكاديمي للمدرس الجامعي (تظهر ببروفايله العام كبقية باقاته) */
export function useTeacherSupportPackages(teacherId) {
  return useQuery({
    queryKey: queryKeys.teachers.supportPackages(teacherId),
    queryFn: () => academicSupporterService.getTeacherSupportPackages(teacherId),
    enabled: !!teacherId,
  });
}

export function useReviews(teacherId, { realOnly = false } = {}) {
  return useQuery({
    queryKey: queryKeys.teachers.reviews(teacherId, realOnly),
    queryFn: () => reviewService.getByTeacher(teacherId, { realOnly }),
    enabled: !!teacherId,
  });
}

export function useRatingSummary(teacherId) {
  return useQuery({
    queryKey: queryKeys.teachers.ratingSummary(teacherId),
    queryFn: () => reviewService.getRatingSummary(teacherId),
    enabled: !!teacherId,
  });
}

export function useFilters(educationType) {
  return useQuery({
    queryKey: queryKeys.meta.filters(educationType),
    queryFn: () => metaService.getFilters(educationType),
    staleTime: 30 * 60 * 1000,
    // يُبقي القوائم السابقة ظاهرة أثناء جلب قوائم نوع تعليم آخر بدل وميض فارغ
    placeholderData: (prev) => prev,
  });
}

export function useStats() {
  return useQuery({
    queryKey: queryKeys.meta.stats(),
    queryFn: () => metaService.getStats(),
    staleTime: 10 * 60 * 1000,
  });
}

/** البريد والعنوان الرسميان — تُعدَّل من لوحة الأدمن (الإعدادات)، تتغيّر نادراً */
export function useContactInfo() {
  return useQuery({
    queryKey: queryKeys.meta.contactInfo(),
    queryFn: () => metaService.getContactInfo(),
    staleTime: 30 * 60 * 1000,
  });
}

/** مدة تبديل صور قسم الهيرو — تُعدَّل من لوحة الأدمن (الإعدادات)، تتغيّر نادراً */
export function useHeroSettings() {
  return useQuery({
    queryKey: queryKeys.meta.heroSettings(),
    queryFn: () => metaService.getHeroSettings(),
    staleTime: 30 * 60 * 1000,
  });
}

/** مهلة التحضير وأقصى مدى للحجز — لحجب الأوقات القريبة حيث لا تُستخدم available-slots */
export function useBookingRules(enabled = true) {
  return useQuery({
    queryKey: queryKeys.meta.bookingRules(),
    queryFn: () => metaService.getBookingRules(),
    staleTime: 30 * 60 * 1000,
    enabled,
  });
}

/** المواد الأكثر طلباً فعلياً — ويدجت "اختيار سريع للمواد" بالهيرو، enabled لأنها تُطلب بس وقت الحاجة */
export function useTopSubjects(limit = 4, enabled = true) {
  return useQuery({
    queryKey: queryKeys.meta.topSubjects(limit),
    queryFn: () => metaService.getTopSubjects(limit),
    staleTime: 10 * 60 * 1000,
    enabled,
  });
}

// اقتراحات q الفاضي ("الأكثر شيوعاً") محفوظة بـlocalStorage (ساعة، بنفس مدة كاش
// الباك-إند) — ذاكرة React Query بالمتصفح تُمسح عند إعادة تحميل الصفحة (F5)، فبدونها
// كل reload يعرض مؤشر تحميل من جديد ريثما يرد الخادم، حتى لو كان كاش الباك-إند نفسه
// ساخناً فعلاً. القراءة من التخزين تُستخدَم كبيانات أولية فورية (initialData)، وبالتوازي
// يصير طلب فعلي بالخلفية يُحدِّث النسخة المخزَّنة لمرة الإعادة التالية.
const POPULAR_SUGGESTIONS_CACHE_KEY = 'taalam:hero-search-popular-suggestions';
const POPULAR_SUGGESTIONS_CACHE_TTL = 60 * 60 * 1000;

function readPopularSuggestionsCache() {
  try {
    const raw = localStorage.getItem(POPULAR_SUGGESTIONS_CACHE_KEY);
    if (!raw) return null;
    const { data, savedAt } = JSON.parse(raw);
    if (!data || !savedAt || Date.now() - savedAt > POPULAR_SUGGESTIONS_CACHE_TTL) return null;
    return { data, savedAt };
  } catch {
    return null;
  }
}

function writePopularSuggestionsCache(data) {
  try {
    localStorage.setItem(POPULAR_SUGGESTIONS_CACHE_KEY, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // تجاهل (تصفّح خاص أو تخزين ممتلئ) — مجرّد تحسين تجربة، بلا أثر وظيفي
  }
}

/** اقتراحات صندوق بحث الهيرو — q فاضي (أو غير موجود) يرجّع الأكثر شيوعاً فعلياً،
    وأي نص مكتوب يرجّع مطابقات فورية. مفعّلة دائماً (حتى q فاضي) كي تظهر الاقتراحات
    الشائعة بمجرّد التركيز على الحقل قبل الكتابة. */
export function useSearchSuggestions(q, enabled = true) {
  const isPopular = !q;
  const cached = isPopular ? readPopularSuggestionsCache() : null;

  const query = useQuery({
    queryKey: queryKeys.meta.searchSuggestions(q),
    queryFn: () => metaService.getSearchSuggestions(q),
    enabled,
    staleTime: q ? 60 * 1000 : 5 * 60 * 1000,
    placeholderData: (prev) => prev,
    ...(cached ? { initialData: cached.data, initialDataUpdatedAt: cached.savedAt } : {}),
  });

  useEffect(() => {
    if (isPopular && query.data) writePopularSuggestionsCache(query.data);
  }, [isPopular, query.data]);

  return query;
}

// آخر عمليات بحث المستخدم بصندوق بحث الهيرو — لكل مستخدم (أو زائر) على حدة،
// كي تظهر بالفتحة الجاية حتى بعد إعادة تحميل الصفحة أو تسجيل الخروج والدخول بحساب آخر
const RECENT_SEARCHES_MAX = 6;

function recentSearchesCacheKey(userId) {
  return `taalam:recent-searches:${userId}`;
}

function readRecentSearches(userId) {
  try {
    const raw = localStorage.getItem(recentSearchesCacheKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(userId, items) {
  try {
    localStorage.setItem(recentSearchesCacheKey(userId), JSON.stringify(items));
  } catch {
    // تجاهل (تصفّح خاص أو تخزين ممتلئ) — مجرّد تحسين تجربة، بلا أثر وظيفي
  }
}

export function useRecentSearches() {
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const [items, setItems] = useState(() => readRecentSearches(userId));

  useEffect(() => {
    setItems(readRecentSearches(userId));
  }, [userId]);

  const addRecentSearch = (entry) => {
    setItems((prev) => {
      const next = [entry, ...prev.filter((i) => i.path !== entry.path)].slice(0, RECENT_SEARCHES_MAX);
      writeRecentSearches(userId, next);
      return next;
    });
  };

  const clearRecentSearches = () => {
    writeRecentSearches(userId, []);
    setItems([]);
  };

  return { recentSearches: items, addRecentSearch, clearRecentSearches };
}

/** سياسة الخصوصية / الشروط والأحكام — عامة بلا مصادقة، تُعدَّل من لوحة الأدمن */
export function useLegalPage(slug) {
  return useQuery({
    queryKey: queryKeys.legalPages.detail(slug),
    queryFn: () => legalPageService.getBySlug(slug),
    enabled: !!slug,
    staleTime: 10 * 60 * 1000,
  });
}

/** نص السيو لكل صفحات الموقع دفعة واحدة — عامة بلا مصادقة، تُعدَّل من لوحة الأدمن */
export function useSeoSettings() {
  return useQuery({
    queryKey: queryKeys.seo.all(),
    queryFn: () => seoSettingService.getAll(),
    staleTime: 10 * 60 * 1000,
  });
}

/** نصوص محتوى كل الصفحات الثابتة دفعة واحدة — عامة بلا مصادقة، تُعدَّل من لوحة الأدمن */
export function usePageContentSettings() {
  return useQuery({
    queryKey: queryKeys.pageContent.all(),
    queryFn: () => pageContentService.getAll(),
    staleTime: 10 * 60 * 1000,
  });
}

/** صور الهيرو العائمة المرفوعة من الأدمن (تجربة محلية) — عامة بلا مصادقة، فاضية افتراضياً */
export function useHeroImages() {
  return useQuery({
    queryKey: queryKeys.heroImages.all(),
    queryFn: () => heroImageService.getAll(),
    staleTime: 2 * 60 * 1000,
  });
}

/** تقييمات مميزة يختارها الأدمن لقسم "ماذا يقول طلابنا" بالرئيسية — عامة بلا مصادقة، فاضية افتراضياً */
export function useFeaturedReviews() {
  return useQuery({
    queryKey: queryKeys.featuredReviews.all(),
    queryFn: () => featuredReviewService.getAll(),
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * يدمج نص المُخصَّص من الأدمن (إن وُجد) فوق النص الافتراضي المبرمَج بالمكوّن —
 * get(key, fallback) تعيد fallback كما هو إن لم يُعدِّل الأدمن هذا المفتاح،
 * فلا تغيير إطلاقاً بالسلوك الحالي لأي مكوّن لا يستخدم هذا الهوك بعد.
 */
export function usePageContentText(pageKey) {
  const { data } = usePageContentSettings();
  const overrides = data?.[pageKey];

  return (key, fallback) => overrides?.[key] || fallback;
}
