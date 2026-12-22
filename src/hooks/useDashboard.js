import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { dashboardService } from '@/services';

export function useStudentDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard.student(),
    queryFn: () => dashboardService.getStudentDashboard(),
  });
}

export function useTeacherDashboard() {
  return useQuery({
    queryKey: queryKeys.dashboard.teacher(),
    queryFn: () => dashboardService.getTeacherDashboard(),
  });
}

export function useTeacherPackagesList() {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherPackagesList(),
    queryFn: () => dashboardService.getTeacherPackagesList(),
  });
}

export function useCreateTeacherPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => dashboardService.createTeacherPackage(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() }),
  });
}

/** سقف الباقات الحرة للمعلم — يُعرض في نموذج الباقة ويعطّل خيار "باقة حرة" عند اكتماله */
export function useFlexiblePackageQuota(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherFlexibleQuota(),
    queryFn: () => dashboardService.getFlexibleQuota(),
    enabled,
  });
}

/** يجلب الباقة كاملة (منهج/مرحلة/جدول) — سطر القائمة لا يحمل هذه العلاقات */
export function useTeacherPackage(id) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherPackageDetail(id),
    queryFn: () => dashboardService.getTeacherPackage(id),
    enabled: !!id,
  });
}

/** الباك يرفض التعديل خارج المسودة والمرفوضة — تعديل المرفوضة يعيدها مسودة (PackageService::updateDraft) */
export function useUpdateTeacherPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => dashboardService.updateTeacherPackage(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackageDetail(id) });
    },
  });
}

/** ضبط كل الباقات الفردية على أوقات التوفّر — تُبطَل كل تفاصيل الباقات المخزّنة لأن أوقاتها تغيّرت */
export function useApplyAvailabilityToAllPackages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => dashboardService.applyAvailabilityToAllPackages(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'teacher-package-detail'] });
      queryClient.invalidateQueries({ queryKey: ['packages'] });
    },
  });
}

/** أوقات باقة فردية معتمدة — بلا باقي الحقول ولا إعادة مراجعة */
export function useUpdateTeacherPackageSchedules() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, schedules }) => dashboardService.updateTeacherPackageSchedules(id, schedules),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackageDetail(id) });
      queryClient.invalidateQueries({ queryKey: ['packages', id, 'available-slots'] });
    },
  });
}

/** تعديل باقة معتمدة — السعر الجديد ينتظر موافقة الإدارة، والباقي فوراً */
export function useUpdateApprovedTeacherPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => dashboardService.updateApprovedTeacherPackage(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackageDetail(id) });
    },
  });
}

/** draft → pending_approval — a separate, explicit action from creating the draft (mirrors POST /packages/{id}/submit) */
export function useSubmitTeacherPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => dashboardService.submitTeacherPackage(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() }),
  });
}

export function useDeleteTeacherPackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => dashboardService.deleteTeacherPackage(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherPackagesList() }),
  });
}

export function useTeacherCoursesList() {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherCoursesList(),
    queryFn: () => dashboardService.getTeacherCoursesList(),
  });
}

export function useCreateTeacherCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => dashboardService.createTeacherCourse(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherCoursesList() }),
  });
}

export function useSubmitTeacherCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => dashboardService.submitTeacherCourse(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherCoursesList() }),
  });
}

export function useTeacherCourse(id) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherCourseDetail(id),
    queryFn: () => dashboardService.getTeacherCourse(id),
    enabled: !!id,
  });
}

export function useTeacherCourseEnrollments(courseId) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherCourseEnrollments(courseId),
    queryFn: () => dashboardService.getTeacherCourseEnrollments(courseId),
    enabled: !!courseId,
  });
}

export function useDisableTeacherCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => dashboardService.disableTeacherCourse(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacherCoursesList() }),
  });
}

export function useTeacherSessions(params = {}) {
  return useQuery({
    // تحت نفس البادئة teacherSessions() — فكل invalidate قائم عليها يشمل كل الصفحات والفلاتر
    queryKey: [...queryKeys.dashboard.teacherSessions(), params],
    queryFn: () => dashboardService.getTeacherSessions(params),
    keepPreviousData: true,
  });
}

export function useTeacherSessionDetails(id) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherSessionDetails(id),
    queryFn: () => dashboardService.getTeacherSessionDetails(id),
    enabled: !!id,
  });
}

export function useTeacherStudents() {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherStudents(),
    queryFn: () => dashboardService.getTeacherStudents(),
  });
}

export function useTeacherStudentDetails(id) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherStudentDetails(id),
    queryFn: () => dashboardService.getTeacherStudentDetails(id),
    enabled: !!id,
  });
}

export function useCalendarSessions({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.dashboard.calendarSessions(),
    queryFn: () => dashboardService.getCalendarSessions(),
    enabled,
  });
}

export function useTeacherCalendarSessions({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacherCalendarSessions(),
    queryFn: () => dashboardService.getTeacherCalendarSessions(),
    enabled,
  });
}

export function useSessions(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.dashboard.sessions(params),
    queryFn: () => dashboardService.getSessions(params),
    keepPreviousData: true,
    ...options,
  });
}

export function useInvoices() {
  return useQuery({
    queryKey: queryKeys.dashboard.invoices(),
    queryFn: () => dashboardService.getInvoices(),
  });
}

export function usePackagesList() {
  return useQuery({
    queryKey: queryKeys.dashboard.packagesList(),
    queryFn: () => dashboardService.getPackagesList(),
  });
}

export function usePackageDetails(id) {
  return useQuery({
    queryKey: queryKeys.dashboard.packageDetails(id),
    queryFn: () => dashboardService.getPackageDetails(id),
    enabled: !!id,
  });
}
