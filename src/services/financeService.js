import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** الصفحات المالية المشتركة بين الأدمن والمحاسب (BookingPolicy::viewAny/view تشمل المحاسب). */
export const financeService = {
  async getBookings({ status, dateFrom, dateTo } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0 };
    }
    const { data } = await client.get(endpoints.bookings.list, {
      params: { status: status || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined, per_page: 100 },
    });
    return { data: data.data ?? [], total: data.meta?.total ?? (data.data ?? []).length };
  },

  /** Excel لكل الحجوزات المطابقة لفلتر الحالة والتاريخ الحاليين (بلا ترقيم صفحات) */
  async exportBookings({ status, dateFrom, dateTo } = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.bookings.export, {
      params: { status: status || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined },
      responseType: 'blob',
    });
    return data;
  },

  // حذف إداري حصراً — الباك اند (BookingPolicy::delete) يرفضه لغير الأدمن، وكذلك أي حجز مدفوع بالفعل
  async deleteBooking(id, reason) {
    if (config.useMocks) {
      await mockDelay(400);
      return;
    }
    await client.delete(endpoints.bookings.delete(id), { data: { reason } });
  },
};
