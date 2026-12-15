import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/**
 * صفحة "تنبيهات" الأدمن: رسائل طلاب لم يقرأها المعلم/الداعم حتى مهلة تنبيه الإدارة
 * (ChatUnreadMonitorService بالباك) — المفتوحة أولاً، وتُغلق تلقائياً بقراءة المعلم.
 */
export const adminChatUnreadAlertsService = {
  async getAlerts(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0, currentPage: 1, lastPage: 1 };
    }
    const { data } = await client.get(endpoints.admin.chatUnreadAlerts, { params: filters });
    return {
      data: data.data,
      total: data.meta?.total ?? data.data.length,
      currentPage: data.meta?.current_page ?? 1,
      lastPage: data.meta?.last_page ?? 1,
    };
  },

  /** مع رسائل الطالب — كل طلب يُسجَّل اطلاعاً على المحادثة في سجل التدقيق بالباك */
  async getAlert(id) {
    const { data } = await client.get(endpoints.admin.chatUnreadAlert(id));
    return data.data;
  },
};
