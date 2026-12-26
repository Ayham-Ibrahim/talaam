import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/**
 * صفحة "لم يجدّدوا" للأدمن: الاشتراكات المنتهية وحالة متابعتها (SubscriptionRenewalService بالباك) —
 * "جدّد" تُضبط تلقائياً بأول حجز جديد للطالب، و"لا يرغب" توقف تذكيراته.
 */
export const adminSubscriptionRenewalsService = {
  async getRenewals(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0, currentPage: 1, lastPage: 1 };
    }
    const { data } = await client.get(endpoints.admin.subscriptionRenewals, { params: filters });
    return {
      data: data.data,
      total: data.meta?.total ?? data.data.length,
      currentPage: data.meta?.current_page ?? 1,
      lastPage: data.meta?.last_page ?? 1,
    };
  },

  async getStats(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { total: 0, renewed: 0, renewal_rate: 0, pending: 0, not_interested: 0, renewed_after: {} };
    }
    const { data } = await client.get(endpoints.admin.subscriptionRenewalsStats, { params: filters });
    return data.data;
  },

  /** نفس فلاتر القائمة (بلا ترقيم) — ملف Excel */
  async exportRenewals(filters = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.admin.subscriptionRenewalsExport, { params: filters, responseType: 'blob' });
    return data;
  },

  /** payload: follow_up_status و/أو note */
  async updateRenewal(id, payload) {
    const { data } = await client.patch(endpoints.admin.subscriptionRenewal(id), payload);
    return data.data;
  },
};
