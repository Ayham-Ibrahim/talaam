import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** الصفحات المالية المشتركة بين الأدمن والمحاسب (BookingPolicy::viewAny/view تشمل المحاسب). */
export const financeService = {
  /**
   * حجوزات الحصص + اشتراكات الدعم الأكاديمي (FinanceBookingController) بنفس الفلتر، مرتّبة معاً
   * بتاريخ الحجز ومُرقّمة من السيرفر — kind يميّز النوعين (الحذف للحجوزات فقط).
   */
  async getBookings({ status, dateFrom, dateTo, page = 1, perPage = 20 } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0, lastPage: 1 };
    }
    const { data: res } = await client.get(endpoints.bookings.finance, {
      params: { status: status || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined, page, per_page: perPage },
    });

    const data = (res.data ?? []).map((r) => ({
      kind: r.kind,
      id: r.id,
      reference: r.reference,
      studentName: r.student_name,
      providerName: r.provider_name,
      packageTitle: r.package_title,
      amountPaid: r.amount_paid,
      providerAmount: r.provider_amount,
      platformAmount: r.platform_amount,
      status: r.status,
      isManual: !!r.is_manual,
      // جلسات إضافية على اشتراك قائم — parentReference مرجع الحجز الأصلي
      isExtension: !!r.is_extension,
      parentReference: r.parent_reference ?? null,
      // true أول دفعة للطالب على المنصة، false دفع قبلها، null لم يُدفع بعد
      isFirstPayment: r.is_first_payment ?? null,
      createdAt: r.created_at,
      confirmedAt: r.confirmed_at,
    }));
    return { data, total: res.meta?.total ?? data.length, lastPage: res.meta?.last_page ?? 1 };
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
