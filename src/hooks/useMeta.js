import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { packageService, courseService, reviewService, metaService } from '@/services';
import { legalPageService } from '@/services/legalPageService';
import { seoSettingService } from '@/services/seoSettingService';
import { pageContentService } from '@/services/pageContentService';
import { heroImageService } from '@/services/heroImageService';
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

export function useReviews(teacherId) {
  return useQuery({
    queryKey: queryKeys.teachers.reviews(teacherId),
    queryFn: () => reviewService.getByTeacher(teacherId),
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
