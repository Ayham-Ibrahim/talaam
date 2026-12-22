import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { calculateStudentPrice } from '@/lib/pricing';
import { filterMockListings, findMockListing, updateMockListing } from '@/mocks/adminListings.mock';

/**
 * Packages and courses are two separate backend resources with their own
 * routes/policies (see أ-3/ب-3) — there is no unified "listings" endpoint.
 * This service composes both into the single review-queue shape the admin UI
 * expects, tagging each item with `kind` so later actions (approve/reject/
 * disable/detail) know which resource to call. `kind` must be threaded
 * through explicitly by the caller — it can't be re-derived from an id alone
 * since package ids and course ids are independent sequences.
 */
function mapListing(raw, kind) {
  const teacherPrice = kind === 'course' ? raw.provider_price : raw.teacher_price;
  // دورة بتسعير بالساعة: provider_price سعر الساعة فقط — الإجمالي = سعر الساعة × total_hours
  // (نفس units في CourseApprovalService). الباقات وتسعير الدورة الإجمالي: الإجمالي = السعر نفسه.
  const pricingMode = kind === 'course' ? (raw.pricing_mode ?? 'total') : null;
  const totalHours = pricingMode === 'hourly' ? Number(raw.total_hours) || 0 : null;
  const providerTotal =
    pricingMode === 'hourly' ? Math.round(Number(teacherPrice) * totalHours * 100) / 100 : teacherPrice;

  return {
    id: raw.id,
    kind,
    title: raw.title,
    description: raw.description,
    status: raw.status,
    // وسم بصري بحت، للباقات المعتمدة فقط — لا وجود له على الدورات
    isFeatured: kind === 'package' && !!raw.is_featured,
    providerName: raw.teacher?.name ?? null,
    providerType: raw.teacher?.teacher_type ?? null,
    subjectName: kind === 'course' ? (raw.course_field ?? null) : (raw.subject ?? null),
    sessionsCount: kind === 'course' ? raw.total_sessions : raw.sessions_count,
    sessionFormat: raw.session_format ?? null,
    isTrial: kind === 'package' && !!raw.is_trial,
    // فردية فقط تحتاجها فعلياً — لتغذية اختيار مواعيد الحجز اليدوي (ManualBookingModal/AdminSlotPicker)
    schedules: kind === 'course' ? [] : (raw.schedules ?? []),
    capacity: kind === 'course' ? raw.max_seats : raw.capacity,
    submittedAt: raw.submitted_at,
    teacherPrice,
    pricingMode,
    totalHours,
    providerTotal,
    marginPercent: raw.platform_margin_percent,
    studentPrice: raw.student_price,
    rejectionReason: raw.rejection_reason,
    // طلب تغيير سعر ساعة باقة معتمدة — الباقة تبقى بسعرها الحالي حتى يبتّ فيه الأدمن
    pendingTeacherPrice: kind === 'package' && raw.pending_teacher_price != null ? Number(raw.pending_teacher_price) : null,
    priceChangeRequestedAt: kind === 'package' ? (raw.price_change_requested_at ?? null) : null,
    priceChangeRejectionReason: kind === 'package' ? (raw.price_change_rejection_reason ?? null) : null,
    // الباك يحسبها: باقة بلا أي حجز (PackageService::delete) — الدورات لا حذف لها
    canDelete: kind === 'package' && raw.can_delete === true,
    // حذفها المعلم وعليها حجوزات — معطّلة ومخفية من قائمته، ولا تُعاد للتفعيل
    teacherDeletedAt: kind === 'package' ? (raw.teacher_deleted_at ?? null) : null,
    // No disabled_reason column exists on packages/courses — left null rather than fabricated.
    disabledReason: null,
  };
}

function pageResult(items, metas) {
  return {
    data: items,
    total: metas.reduce((sum, meta) => sum + (meta?.total ?? 0), 0),
    lastPage: Math.max(1, ...metas.map((meta) => meta?.last_page ?? 1)),
  };
}

export const adminListingsService = {
  /**
   * البحث والتقسيم على الباك (q/page) — لا على دفعة محمّلة مسبقاً، وإلا ضاعت
   * كل باقة أقدم من أول دفعة (لا تظهر ولا يجدها البحث). عرض "الكل" يطلب نفس
   * رقم الصفحة من الباقات والدورات معاً، وآخر صفحة = الأكبر بينهما.
   */
  async getListings(filters = {}, page = 1, perPage = 10) {
    if (config.useMocks) {
      await mockDelay(300);
      const all = filterMockListings(filters);
      return {
        data: all.slice((page - 1) * perPage, page * perPage),
        total: all.length,
        lastPage: Math.max(1, Math.ceil(all.length / perPage)),
      };
    }

    const params = {
      status: filters.status || undefined,
      q: filters.q?.trim() || undefined,
      page,
      per_page: perPage,
    };

    // طلبات تغيير السعر للباقات وحدها — لا نظير لها في الدورات
    if (filters.pendingPriceChange) {
      const { data } = await client.get(endpoints.admin.packages, { params: { ...params, pending_price_change: 1 } });
      return pageResult(data.data.map((raw) => mapListing(raw, 'package')), [data.meta]);
    }

    if (filters.kind === 'package' || filters.kind === 'course') {
      const endpoint = filters.kind === 'course' ? endpoints.admin.courses : endpoints.admin.packages;
      const { data } = await client.get(endpoint, { params });
      return pageResult(data.data.map((raw) => mapListing(raw, filters.kind)), [data.meta]);
    }

    const [packagesRes, coursesRes] = await Promise.all([
      client.get(endpoints.admin.packages, { params }),
      client.get(endpoints.admin.courses, { params }),
    ]);
    return pageResult(
      [
        ...packagesRes.data.data.map((raw) => mapListing(raw, 'package')),
        ...coursesRes.data.data.map((raw) => mapListing(raw, 'course')),
      ],
      [packagesRes.data.meta, coursesRes.data.meta]
    );
  },

  async getListingDetail(id, kind) {
    if (config.useMocks) {
      await mockDelay(300);
      return findMockListing(id);
    }
    const url = kind === 'course' ? endpoints.admin.courseDetail(id) : endpoints.admin.packageDetail(id);
    const { data } = await client.get(url);
    return mapListing(data.data, kind);
  },

  async approveListing(id, marginPercent, kind) {
    if (config.useMocks) {
      await mockDelay(400);
      const listing = findMockListing(id);
      const { studentPrice, platformRevenue } = calculateStudentPrice(listing.providerTotal ?? listing.teacherPrice, marginPercent);
      return updateMockListing(id, {
        status: 'active',
        marginPercent,
        studentPrice,
        platformRevenue,
        rejectionReason: null,
        disabledReason: null,
      });
    }
    const url = kind === 'course' ? endpoints.admin.approveCourse(id) : endpoints.admin.approvePackage(id);
    const { data } = await client.post(url, { platform_margin_percent: marginPercent });
    return mapListing(data.data, kind);
  },

  async rejectListing(id, reason, kind) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockListing(id, { status: 'rejected', rejectionReason: reason });
    }
    const url = kind === 'course' ? endpoints.admin.rejectCourse(id) : endpoints.admin.rejectPackage(id);
    const { data } = await client.post(url, { reason });
    return mapListing(data.data, kind);
  },

  /** بلا نسبة تبقى نسبة المنصة الحالية للباقة (PackageApprovalService::approvePriceChange) */
  async approvePackagePriceChange(id, marginPercent) {
    const { data } = await client.post(endpoints.admin.approvePackagePriceChange(id), {
      platform_margin_percent: marginPercent ?? undefined,
    });
    return mapListing(data.data, 'package');
  },

  async rejectPackagePriceChange(id, reason) {
    const { data } = await client.post(endpoints.admin.rejectPackagePriceChange(id), { reason });
    return mapListing(data.data, 'package');
  },

  async disableListing(id, reason, kind) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockListing(id, { status: 'disabled', disabledReason: reason });
    }
    const url = kind === 'course' ? endpoints.admin.disableCourse(id) : endpoints.admin.disablePackage(id);
    const { data } = await client.post(url, { reason });
    return mapListing(data.data, kind);
  },

  /** الباقات الحرة العامة لمعلم (لا الحملة) — بكل حالاتها */
  async getTeacherFlexiblePackages(teacherId) {
    if (config.useMocks) {
      await mockDelay(300);
      return [];
    }
    const { data } = await client.get(endpoints.admin.packages, {
      params: { owner: teacherId, audience: 'public', per_page: 100 },
    });
    return data.data.filter((p) => p.is_flexible);
  },

  /** باقة حرة يضيفها الأدمن باسم المعلم — معتمدة فوراً، وأيامها أيام توفّره (PackageService::createFlexibleForTeacher) */
  async createTeacherFlexiblePackage(teacherId, payload) {
    const { data } = await client.post(endpoints.admin.teacherFlexiblePackages(teacherId), payload);
    return data.data;
  },

  /** حذف ناعم لباقة بلا حجوزات (DELETE /packages/{id}) — الباك يرفضه إن وُجد حجز */
  async deletePackage(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return null;
    }
    await client.delete(endpoints.admin.packageDetail(id));
    return null;
  },

  async enableListing(id, kind) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockListing(id, { status: 'active', disabledReason: null });
    }
    const url = kind === 'course' ? endpoints.admin.enableCourse(id) : endpoints.admin.enablePackage(id);
    const { data } = await client.post(url);
    return mapListing(data.data, kind);
  },

  /** وسم "مميزة" بصري بحت — باقات فقط (لا دورات) */
  async toggleFeaturedPackage(id) {
    if (config.useMocks) {
      await mockDelay(300);
      const listing = findMockListing(id);
      return updateMockListing(id, { isFeatured: !listing.isFeatured });
    }
    const { data } = await client.post(endpoints.admin.toggleFeaturedPackage(id));
    return mapListing(data.data, 'package');
  },
};
