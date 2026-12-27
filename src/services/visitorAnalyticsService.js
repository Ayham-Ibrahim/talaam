import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** إحصائيات زوار المنصة (GA4 Data API عبر الباك) — عدد الزوار، مصادرهم، أكثر الصفحات، الأجهزة. */
export const visitorAnalyticsService = {
  async getOverview(days = 30) {
    if (config.useMocks) {
      await mockDelay(300);
      return { summary: { today: 0, last7Days: 0, totalPeriod: 0 }, trend: [], trafficSources: [], topPages: [], devices: [] };
    }
    const { data } = await client.get(endpoints.admin.visitorAnalytics, { params: { days } });
    return data.data;
  },
};
