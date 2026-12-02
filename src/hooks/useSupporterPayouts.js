import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { supporterPayoutsService } from '@/services/supporterPayoutsService';

export function useSupporterPayouts(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.supporterPayouts(filters),
    queryFn: () => supporterPayoutsService.getPayouts(filters),
    keepPreviousData: true,
  });
}

export function useSupporterPayoutDetails(id) {
  return useQuery({
    queryKey: queryKeys.admin.supporterPayoutDetails(id),
    queryFn: () => supporterPayoutsService.getPayoutDetails(id),
    enabled: id != null,
  });
}

export function useMarkSupporterPayoutPaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => supporterPayoutsService.markPaid(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'supporter-payouts'] }),
  });
}

export function useDownloadSupporterPayoutInvoice() {
  return useMutation({
    mutationFn: (id) => supporterPayoutsService.downloadInvoice(id),
  });
}

export function useExportSupporterPayouts() {
  return useMutation({
    mutationFn: (filters) => supporterPayoutsService.exportPayouts(filters),
  });
}

export function useExportAllPayouts() {
  return useMutation({
    mutationFn: (filters) => supporterPayoutsService.exportAll(filters),
  });
}

/** "تحديد الكل كمدفوع" لتبويب واحد أو الثلاثة — يُحدّث التبويبات الثلاثة كالتوليد */
export function useMarkAllPayoutsPaid() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ scope, month }) => supporterPayoutsService.markAllPaid(scope, month),
    onSuccess: () =>
      Promise.all(
        [['admin', 'payouts'], ['admin', 'supporter-payouts'], ['admin', 'payroll']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

/** التوليد الموحّد يمس التبويبات الثلاثة — يُحدّثها كلها */
export function useGenerateAllPayouts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ month, rates }) => supporterPayoutsService.generateAll(month, rates),
    onSuccess: () =>
      Promise.all(
        [['admin', 'payouts'], ['admin', 'supporter-payouts'], ['admin', 'payroll']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
