import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { reportsService } from '@/services/reportsService';

export function useTeacherSessionsReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.teacherSessionsReport(filters),
    queryFn: () => reportsService.getTeacherSessionsReport(filters),
    keepPreviousData: true,
  });
}

export function useExportTeacherSessionsReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportTeacherSessionsReport(filters),
  });
}

export function useAcademicSupportFinanceReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.academicSupportFinanceReport(filters),
    queryFn: () => reportsService.getAcademicSupportFinanceReport(filters),
    keepPreviousData: true,
  });
}

export function useExportAcademicSupportFinanceReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportAcademicSupportFinanceReport(filters),
  });
}

export function usePlatformNetProfitReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.platformNetProfitReport(filters),
    queryFn: () => reportsService.getPlatformNetProfitReport(filters),
    keepPreviousData: true,
  });
}

export function useExportPlatformNetProfitReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportPlatformNetProfitReport(filters),
  });
}

export function useGrowthReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.growthReport(filters),
    queryFn: () => reportsService.getGrowthReport(filters),
    // v5: يبقي أرقام الفترة السابقة ظاهرة أثناء تحميل الجديدة بدل هيكل التحميل
    placeholderData: keepPreviousData,
  });
}

export function useGrowthMonths(filters) {
  return useQuery({
    queryKey: queryKeys.admin.growthMonths(filters),
    queryFn: () => reportsService.getGrowthMonths(filters),
    enabled: Boolean(filters.first && filters.second),
    placeholderData: keepPreviousData,
  });
}

export function useExportGrowthReport() {
  return useMutation({
    mutationFn: ({ mode, params }) => reportsService.exportGrowthReport(mode, params),
  });
}

export function useGrowthReportStudents(filters = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.growthStudents(filters),
    queryFn: () => reportsService.getGrowthStudents(filters),
    keepPreviousData: true,
    ...options,
  });
}

/** زر "تحديث": يجلب بتجاوز كاش الباك ويضع النتيجة مكان المخزّنة لنفس الفلاتر */
export function useRefreshGrowthReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (filters) => reportsService.getGrowthReport(filters, { fresh: true }),
    onSuccess: (data, filters) => queryClient.setQueryData(queryKeys.admin.growthReport(filters), data),
  });
}

export function useStudentsReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.studentsReport(filters),
    queryFn: () => reportsService.getStudentsReport(filters),
    keepPreviousData: true,
  });
}

export function useExportStudentsReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportStudentsReport(filters),
  });
}

export function useTeacherStudentsReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.teacherStudentsReport(filters),
    queryFn: () => reportsService.getTeacherStudentsReport(filters),
    placeholderData: keepPreviousData,
  });
}

export function useExportTeacherStudentsReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportTeacherStudentsReport(filters),
  });
}

export function useStudentsLocationReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.studentsLocationReport(filters),
    queryFn: () => reportsService.getStudentsLocationReport(filters),
    keepPreviousData: true,
  });
}

export function useStudentsLocationStudents(filters = {}, page = 1, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.studentsLocationStudents(filters, page),
    queryFn: () => reportsService.getStudentsLocationStudents(filters, page),
    keepPreviousData: true,
    enabled,
  });
}

export function useExportStudentsLocationReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportStudentsLocationReport(filters),
  });
}

export function useTeachersLocationReport(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.teachersLocationReport(filters),
    queryFn: () => reportsService.getTeachersLocationReport(filters),
    keepPreviousData: true,
  });
}

export function useTeachersLocationTeachers(filters = {}, page = 1, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.teachersLocationTeachers(filters, page),
    queryFn: () => reportsService.getTeachersLocationTeachers(filters, page),
    keepPreviousData: true,
    enabled,
  });
}

export function useExportTeachersLocationReport() {
  return useMutation({
    mutationFn: (filters) => reportsService.exportTeachersLocationReport(filters),
  });
}
