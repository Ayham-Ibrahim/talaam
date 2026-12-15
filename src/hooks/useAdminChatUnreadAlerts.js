import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminChatUnreadAlertsService } from '@/services/adminChatUnreadAlertsService';

export function useAdminChatUnreadAlerts(filters = {}) {
  return useQuery({
    queryKey: queryKeys.admin.chatUnreadAlerts(filters),
    queryFn: () => adminChatUnreadAlertsService.getAlerts(filters),
    keepPreviousData: true,
  });
}

/** staleTime 0: حالة قراءة الرسائل لحظة فتح النافذة */
export function useAdminChatUnreadAlert(id) {
  return useQuery({
    queryKey: queryKeys.admin.chatUnreadAlert(id),
    queryFn: () => adminChatUnreadAlertsService.getAlert(id),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
