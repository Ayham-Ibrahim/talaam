import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminSessionsService } from '@/services/adminSessionsService';

/** all: صفحة "كل الجلسات" — بدونه لا يُطلب شيء قبل توفّر teacherId/studentId */
export function useAdminSessions({ all = false, ...filters } = {}) {
  return useQuery({
    queryKey: queryKeys.admin.sessions(filters),
    queryFn: () => adminSessionsService.list(filters),
    placeholderData: keepPreviousData,
    enabled: all || Boolean(filters.teacherId || filters.studentId),
  });
}

/** تفاصيل الحضور من تقارير BBB لجلسة واحدة (نافذة "تفاصيل الحضور") */
export function useAdminSessionAttendanceReport(sessionId) {
  return useQuery({
    queryKey: queryKeys.admin.sessionAttendanceReport(sessionId),
    queryFn: () => adminSessionsService.attendanceReport(sessionId),
    enabled: Boolean(sessionId),
  });
}

export function useAdminRescheduleSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, scheduledAt, notes }) => adminSessionsService.reschedule(sessionId, { scheduledAt, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'sessions'] });
      // أي طلب تغيير موعد معلّق على الجلسة يُغلق تلقائياً في الباك اند
      queryClient.invalidateQueries({ queryKey: ['admin', 'reschedule-requests'] });
    },
  });
}

export function useAdminCreateMakeupSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, scheduledAt, notes }) => adminSessionsService.createMakeup(sessionId, { scheduledAt, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'sessions'] });
    },
  });
}

export function useAdminMarkAttendance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sessionId, role, studentId }) => adminSessionsService.markAttendance(sessionId, { role, studentId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'sessions'] });
    },
  });
}
