import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { teacherService } from '@/services/teacherService';

/**
 * Page-number pagination for the sidebar-filter pages (SearchPage,
 * TeachingTypePage) — `filters` should include `page`/`perPage` directly;
 * the backend's own pagination (TeacherSearchController's paginate()) drives
 * it, one page per request, instead of fetching everything up front.
 */
export function useTeachers(filters = {}) {
  return useQuery({
    queryKey: queryKeys.teachers.list(filters),
    queryFn: () => teacherService.getTeachers(filters),
    keepPreviousData: true,
    // الترتيب الافتراضي (بلا فلتر، أول صفحة) عشوائي من الباك اند في كل طلب —
    // staleTime الافتراضي بالتطبيق (دقيقة) كان بيخلي التنقل الداخلي (SPA) لنفس
    // الصفحة خلال تلك الدقيقة يعرض نفس النتيجة المخزَّنة بلا طلب جديد فعلي.
    staleTime: 0,
    // gcTime=0: لما المستخدم يطلع من الصفحة، نتيجتها تُمحى من الكاش فوراً —
    // هيك عند الرجوع ما في نتيجة قديمة تُعرض لحظياً قبل الجديدة (كان يظهر
    // "ومضة" ترتيب قديم ثم الجديد)، بل يظهر التحميل مباشرة لحد وصول النتيجة.
    gcTime: 0,
  });
}

export function useFeaturedTeachers() {
  return useQuery({
    queryKey: queryKeys.teachers.featured(),
    queryFn: () => teacherService.getFeatured(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useTeacher(id) {
  return useQuery({
    queryKey: queryKeys.teachers.detail(id),
    queryFn: () => teacherService.getTeacherById(id),
    enabled: !!id,
  });
}
