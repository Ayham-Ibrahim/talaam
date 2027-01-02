import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { expensesService } from '@/services/expensesService';

export function useExpenses(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.expenses(filters),
    queryFn: () => expensesService.getExpenses(filters),
    keepPreviousData: true,
  });
}

/** أي تعديل على المصاريف يُحدّث قائمتها وتقرير صافي الأرباح معاً */
function useExpenseMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'expenses'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'platform-net-profit-report'] });
    },
  });
}

export function useSaveExpense() {
  return useExpenseMutation(({ id, form }) =>
    id ? expensesService.updateExpense(id, form) : expensesService.createExpense(form),
  );
}

export function useDeleteExpense() {
  return useExpenseMutation((id) => expensesService.deleteExpense(id));
}
