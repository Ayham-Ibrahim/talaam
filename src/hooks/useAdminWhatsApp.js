import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminWhatsAppService } from '@/services/adminWhatsAppService';

export function useWhatsAppTemplates() {
  return useQuery({
    queryKey: queryKeys.admin.whatsappTemplates(),
    queryFn: () => adminWhatsAppService.getTemplates(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useWhatsAppOptions() {
  return useQuery({
    queryKey: queryKeys.admin.whatsappOptions(),
    queryFn: () => adminWhatsAppService.getOptions(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useWhatsAppUserSearch(search, role) {
  return useQuery({
    queryKey: queryKeys.admin.whatsappUsers(search, role),
    queryFn: () => adminWhatsAppService.searchUsers({ search, role }),
    placeholderData: (prev) => prev,
  });
}

export function useWhatsAppPreview() {
  return useMutation({ mutationFn: (filters) => adminWhatsAppService.preview(filters) });
}

export function useSendWhatsAppBroadcast() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminWhatsAppService.send(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'whatsapp-broadcasts'] }),
  });
}

/** الحملات تُعالَج في الطابور — تحديث دوري كي تظهر أعداد الإرسال دون إعادة تحميل الصفحة */
export function useWhatsAppBroadcasts(page) {
  return useQuery({
    queryKey: queryKeys.admin.whatsappBroadcasts(page),
    queryFn: () => adminWhatsAppService.getBroadcasts(page),
    placeholderData: (prev) => prev,
    refetchInterval: 15000,
  });
}

export function useWhatsAppBroadcastLogs(id, filters) {
  return useQuery({
    queryKey: queryKeys.admin.whatsappBroadcastLogs(id, filters),
    queryFn: () => adminWhatsAppService.getLogs(id, filters),
    enabled: !!id,
    placeholderData: (prev) => prev,
  });
}
