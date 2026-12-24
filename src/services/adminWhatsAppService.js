import { client } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/**
 * رسائل واتساب من لوحة الأدمن — قالب معتمد في WhatsApp Manager يُرسل لمستخدمين تحددهم الفلاتر
 * (WhatsAppBroadcastService بالباك). الإرسال نفسه في الطابور، ونتيجة كل مستلم في سجل الحملة.
 */
export const adminWhatsAppService = {
  async getTemplates() {
    const { data } = await client.get(endpoints.admin.whatsappBroadcastTemplates);
    return data.data;
  },

  /** كل الباقات والدورات (مع معلم كل منها) لفلتريهما */
  async getOptions() {
    const { data } = await client.get(endpoints.admin.whatsappBroadcastOptions);
    return data.data;
  },

  async searchUsers({ search, role }) {
    const { data } = await client.get(endpoints.admin.whatsappBroadcastUsers, {
      params: { search: search || undefined, role: role || undefined },
    });
    return data.data;
  },

  async preview(filters) {
    const { data } = await client.post(endpoints.admin.whatsappBroadcastPreview, filters);
    return data.data;
  },

  async send(payload) {
    const { data } = await client.post(endpoints.admin.whatsappBroadcasts, payload);
    return data;
  },

  async getBroadcasts(page = 1) {
    const { data } = await client.get(endpoints.admin.whatsappBroadcasts, { params: { page } });
    return { data: data.data, totalPages: data.meta?.last_page ?? 1 };
  },

  async getLogs(id, { page = 1, status } = {}) {
    const { data } = await client.get(endpoints.admin.whatsappBroadcastLogs(id), {
      params: { page, status: status || undefined },
    });
    return { data: data.data, totalPages: data.meta?.last_page ?? 1, total: data.meta?.total ?? data.data.length };
  },
};
