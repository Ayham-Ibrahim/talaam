import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { visitorAnalyticsService } from '@/services/visitorAnalyticsService';

export function useAdminVisitorAnalytics(days = 30) {
  return useQuery({
    queryKey: queryKeys.admin.visitorAnalytics(days),
    queryFn: () => visitorAnalyticsService.getOverview(days),
  });
}
