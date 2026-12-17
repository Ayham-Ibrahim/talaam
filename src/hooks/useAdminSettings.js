import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminSettingsService } from '@/services/adminSettingsService';
import { adminAuditLogService } from '@/services/adminAuditLogService';
import { adminReviewsService } from '@/services/adminReviewsService';
import { legalPageService } from '@/services/legalPageService';
import { seoSettingService } from '@/services/seoSettingService';
import { pageContentService } from '@/services/pageContentService';
import { heroImageService } from '@/services/heroImageService';
import { featuredReviewService } from '@/services/featuredReviewService';
import { packageService } from '@/services';

export function useAdminSettings() {
  return useQuery({
    queryKey: queryKeys.admin.settings(),
    queryFn: () => adminSettingsService.getSettings(),
  });
}

export function useUpdateSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }) => adminSettingsService.updateSetting(key, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings() }),
  });
}

export function useAdminAuditLog(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.auditLog(filters),
    queryFn: () => adminAuditLogService.getAuditLog(filters),
    keepPreviousData: true,
  });
}

export function useAdminReviews(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.reviews(filters),
    queryFn: () => adminReviewsService.getReviews(filters),
    keepPreviousData: true,
  });
}

function useInvalidateReviews() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
}

export function useHideReview() {
  const invalidate = useInvalidateReviews();
  return useMutation({
    mutationFn: ({ id, reason }) => adminReviewsService.hideReview(id, reason),
    onSuccess: invalidate,
  });
}

export function useUnhideReview() {
  const invalidate = useInvalidateReviews();
  return useMutation({
    mutationFn: (id) => adminReviewsService.unhideReview(id),
    onSuccess: invalidate,
  });
}

/** ميزة مؤقتة: رفع تقييمات يدوية لمعلم من لوحة الأدمن — راجع ReviewImportService بالباك */
export function useImportTeacherReviews(teacherId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file) => adminReviewsService.importForTeacher(teacherId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.seededReviews(teacherId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.teacherDetail(teacherId) });
    },
  });
}

export function useSeededReviews(teacherId) {
  return useQuery({
    queryKey: queryKeys.admin.seededReviews(teacherId),
    queryFn: () => adminReviewsService.getSeededReviews(teacherId),
    enabled: !!teacherId,
  });
}

export function useDeleteSeededReview(teacherId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => adminReviewsService.deleteSeededReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.seededReviews(teacherId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.teacherDetail(teacherId) });
    },
  });
}

/** تعديل أقسام سياسة الخصوصية/الشروط والأحكام — الأدمن يقرأ عبر useLegalPage العامة نفسها */
export function useUpdateLegalPage(slug) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sections) => legalPageService.update(slug, sections),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.legalPages.detail(slug) }),
  });
}

/** تعديل نص السيو لصفحة واحدة — الأدمن يقرأ عبر useSeoSettings العامة نفسها */
export function useUpdateSeoSetting(pageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => seoSettingService.update(pageKey, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.seo.all() }),
  });
}

/** استيراد كلمات مفتاحية من ملف Excel/CSV لصفحة سيو واحدة — تُدمَج مع الموجود بلا تكرار */
export function useImportSeoKeywords(pageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file) => seoSettingService.importKeywords(pageKey, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.seo.all() }),
  });
}

/** تعديل نصوص محتوى صفحة ثابتة واحدة — الأدمن يقرأ عبر usePageContentSettings العامة نفسها */
export function useUpdatePageContent(pageKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content) => pageContentService.update(pageKey, content),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.pageContent.all() }),
  });
}

/** إدارة صور الهيرو العائمة (تجربة محلية) — الأدمن يقرأ عبر useHeroImages العامة نفسها */
export function useUploadHeroImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor } = {}) =>
      heroImageService.upload(file, { type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.heroImages.all() }),
  });
}

export function useUpdateHeroImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor } = {}) =>
      heroImageService.update(id, file, { type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.heroImages.all() }),
  });
}

export function useDeleteHeroImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => heroImageService.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.heroImages.all() }),
  });
}

export function useReorderHeroImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, direction }) => heroImageService.reorder(id, direction),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.heroImages.all() }),
  });
}

/** إدارة التقييمات المميزة بقسم "ماذا يقول طلابنا" — الأدمن يقرأ عبر useFeaturedReviews العامة نفسها */
export function useAddFeaturedReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId) => featuredReviewService.add(reviewId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.featuredReviews.all() }),
  });
}

export function useDeleteFeaturedReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => featuredReviewService.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.featuredReviews.all() }),
  });
}

export function useReorderFeaturedReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, direction }) => featuredReviewService.reorder(id, direction),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.featuredReviews.all() }),
  });
}

/** منتقي الباقات بنمط "عرض خاص" عند إضافة ويدجت هيرو جديد — يُستدعى فقط لما النمط مختار */
export function useHeroPackagePicker({ subjectId, sortByCheapest, enabled = true } = {}) {
  return useQuery({
    queryKey: ['admin', 'hero-package-picker', subjectId ?? null, !!sortByCheapest],
    queryFn: () => packageService.searchForHeroPicker({ subjectId, sortByCheapest }),
    enabled,
  });
}
