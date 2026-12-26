import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminSubscriptionRenewalsService } from '@/services/adminSubscriptionRenewalsService';

export function useAdminSubscriptionRenewals(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.subscriptionRenewals(filters),
    queryFn: () => adminSubscriptionRenewalsService.getRenewals(filters),
    keepPreviousData: true,
  });
}

export function useAdminSubscriptionRenewalsStats(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.subscriptionRenewalsStats(filters),
    queryFn: () => adminSubscriptionRenewalsService.getStats(filters),
  });
}

export function useExportSubscriptionRenewals() {
  return useMutation({
    mutationFn: (filters) => adminSubscriptionRenewalsService.exportRenewals(filters),
  });
}

/** تحديث حالة المتابعة أو الملاحظة — يعيد جلب القائمة والإحصائيات (كلاهما تحت نفس البادئة) */
export function useUpdateSubscriptionRenewal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, ...payload }) => adminSubscriptionRenewalsService.updateStudent(studentId, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'subscription-renewals'] }),
  });
}
