import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminStudentsService } from '@/services/adminStudentsService';

export function useAdminStudentSearch(query) {
  return useQuery({
    queryKey: ['admin', 'students-search', query],
    queryFn: () => adminStudentsService.search(query),
    enabled: query.trim().length > 1,
  });
}

export function useAdminStudentsList(filters = {}) {
  return useQuery({
    queryKey: ['admin', 'students-list', filters],
    queryFn: () => adminStudentsService.list(filters),
    keepPreviousData: true,
  });
}

export function useStudentsExportColumns(enabled) {
  return useQuery({
    queryKey: ['admin', 'students-export-columns'],
    queryFn: () => adminStudentsService.getExportColumns(),
    enabled,
    staleTime: Infinity,
  });
}

export function useExportAdminStudents() {
  return useMutation({
    mutationFn: (filters) => adminStudentsService.exportList(filters),
  });
}

export function useAdminResetStudentPassword() {
  return useMutation({
    mutationFn: ({ studentId, password }) => adminStudentsService.resetPassword(studentId, password),
  });
}

export function useAdminStudentDetail(id) {
  return useQuery({
    queryKey: ['admin', 'student-detail', id],
    queryFn: () => adminStudentsService.getDetail(id),
    enabled: !!id,
  });
}

/** يبطل كلاً من كاش صفحة التفاصيل وقائمة الطلاب — نفس نمط useInvalidateTeacher في useAdmin.js */
function useInvalidateStudent(id) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'students-list'] });
    if (id) queryClient.invalidateQueries({ queryKey: ['admin', 'student-detail', id] });
  };
}

export function useAdminStudentSiblings(id) {
  return useQuery({
    queryKey: ['admin', 'student-siblings', id],
    queryFn: () => adminStudentsService.getSiblings(id),
    enabled: !!id,
  });
}

/** الأخ الجديد حساب طالب جديد — تُبطَل قائمة الطلاب مع العائلة */
export function useAdminAddSibling(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminStudentsService.addSibling(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'student-siblings'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'students-list'] });
    },
  });
}

export function useAdminUpdateStudentAccount(id) {
  const invalidate = useInvalidateStudent(id);
  return useMutation({
    mutationFn: (payload) => adminStudentsService.updateAccount(id, payload),
    onSuccess: invalidate,
  });
}

export function useAdminUpdateStudentProfile(id) {
  const invalidate = useInvalidateStudent(id);
  return useMutation({
    mutationFn: (payload) => adminStudentsService.updateProfile(id, payload),
    onSuccess: invalidate,
  });
}

export function useAdminUploadStudentAvatar(id) {
  const invalidate = useInvalidateStudent(id);
  return useMutation({
    mutationFn: (file) => adminStudentsService.uploadAvatar(id, file),
    onSuccess: invalidate,
  });
}

export function useAdminDeleteStudentAvatar(id) {
  const invalidate = useInvalidateStudent(id);
  return useMutation({
    mutationFn: () => adminStudentsService.deleteAvatar(id),
    onSuccess: invalidate,
  });
}
