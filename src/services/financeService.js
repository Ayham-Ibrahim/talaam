import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** الصفحات المالية المشتركة بين الأدمن والمحاسب (BookingPolicy::viewAny/view تشمل المحاسب). */
export const financeService = {
  /**
   * حجوزات الحصص + اشتراكات الدعم الأكاديمي (SupportPackagePurchaseController::finance) بنفس الفلتر،
   * موحّدة الشكل ومرتّبة معاً بتاريخ الحجز — kind يميّز النوعين (الحذف للحجوزات فقط).
   */
  async getBookings({ status, dateFrom, dateTo } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0 };
    }
    const params = { status: status || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined, per_page: 100 };
    const [bookingsRes, supportRes] = await Promise.all([
      client.get(endpoints.bookings.list, { params }),
      client.get(endpoints.supportPackagePurchases.finance, { params }),
    ]);

    const bookings = (bookingsRes.data.data ?? []).map((b) => ({
      kind: 'booking',
      id: b.id,
      reference: b.reference,
      studentName: b.student?.user?.name,
      providerName: b.teacher?.user?.name,
      packageTitle: b.package?.title,
      amountPaid: b.amount_paid,
      providerAmount: b.teacher_amount,
      platformAmount: b.platform_amount,
      status: b.status,
      createdAt: b.created_at,
      confirmedAt: b.confirmed_at,
    }));
    const supportPurchases = (supportRes.data.data ?? []).map((p) => ({
      kind: 'support',
      id: p.id,
      reference: p.reference,
      studentName: p.student_name,
      providerName: p.supporter_name,
      packageTitle: p.package_title,
      amountPaid: p.amount_paid,
      providerAmount: p.supporter_amount,
      platformAmount: p.platform_amount,
      status: p.status,
      createdAt: p.created_at,
      confirmedAt: p.confirmed_at,
    }));

    const data = [...bookings, ...supportPurchases].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = (bookingsRes.data.meta?.total ?? bookings.length) + (supportRes.data.meta?.total ?? supportPurchases.length);
    return { data, total };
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
