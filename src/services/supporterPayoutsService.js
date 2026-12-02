import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/**
 * كشوف مستحقات الداعمين الأكاديميين (SupporterPayoutController) — بند لكل اشتراك باقة دعم مؤكَّد،
 * ويُستحق مبلغ الداعم بمجرد تأكيد دفع الطالب. والتوليد الموحّد للمعلمين والداعمين والرواتب.
 */
export const supporterPayoutsService = {
  async getPayouts(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0 };
    }
    const { data } = await client.get(endpoints.admin.supporterPayouts, { params: filters });
    return { data: data.data, total: data.meta?.total ?? data.data.length, lastPage: data.meta?.last_page ?? 1 };
  },

  async getPayoutDetails(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return null;
    }
    const { data } = await client.get(endpoints.admin.supporterPayoutDetails(id));
    return data.data;
  },

  async markPaid(id) {
    const { data } = await client.post(endpoints.admin.markSupporterPayoutPaid(id));
    return data.data;
  },

  async downloadInvoice(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return new Blob(['Demo mode — no real invoice available.'], { type: 'application/pdf' });
    }
    const { data } = await client.get(endpoints.admin.supporterPayoutInvoice(id), { responseType: 'blob' });
    return data;
  },

  async exportPayouts(filters = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.admin.exportSupporterPayouts, { params: filters, responseType: 'blob' });
    return data;
  },

  /** التصدير الشامل: ملف بثلاث أوراق (المعلمون، الداعمون، الرواتب) بفلاتر الصفحة — FinancePayoutController::export */
  async exportAll(filters = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.admin.exportAllPayouts, { params: filters, responseType: 'blob' });
    return data;
  },

  /** زر "توليد المستحقات" الموحّد — يُرجع { teachers, supporters, employees, month } */
  async generateAll(month, rates) {
    if (config.useMocks) {
      await mockDelay(400);
      return { teachers: 0, supporters: 0, employees: 0, month };
    }
    const { data } = await client.post(endpoints.admin.generateAllPayouts, { month, rates });
    return data.data;
  },

  /**
   * "تحديد الكل كمدفوع" — scope: all أو teachers أو supporters أو employees، بفلتر شهر الصفحة.
   * يُرجع { data: { teachers, supporters, employees }, message } — FinancePayoutController::markAllPaid
   */
  async markAllPaid(scope, month) {
    if (config.useMocks) {
      await mockDelay(400);
      return { data: { teachers: 0, supporters: 0, employees: 0 }, message: 'Demo mode' };
    }
    const { data } = await client.post(endpoints.admin.markAllPayoutsPaid, { scope, month });
    return data;
  },
};
