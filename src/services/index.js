import { config } from "@/config/env";
import { client, mockDelay } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { formatDate } from "@/lib/formatters";
import { getBrowserTimezone } from "@/lib/timezone";
import { serverNow } from "@/lib/serverClock";
import { useAuthStore } from "@/store";
import { TEACHER_TYPE_LABELS } from "@/services/teacherService";
import {
  mockPackages,
  mockReviews,
  mockRatingSummary,
  mockFilters,
  mockStats,
} from "@/mocks/data.mock";
import {
  mockDashboardStats,
  mockUpcomingSessions,
  mockCurrentPackage,
  mockActivities,
  mockCalendarSessions,
  mockAllSessions,
  mockPackagesList,
  mockPackageSessions,
  mockInvoices,
} from "@/mocks/dashboard.mock";
import {
  mockTeacherStats,
  mockTeacherUpcomingSessions,
  mockTeacherActivePackages,
  mockTeacherPackageStats,
  mockTeacherPackagesList,
  createMockTeacherPackage,
  updateMockTeacherPackage,
  submitMockTeacherPackage,
  mockTeacherSessions,
  mockTeacherStudentStats,
  mockTeacherStudents,
} from "@/mocks/teacherDashboard.mock";
import {
  mockTeacherCoursesList,
  createMockTeacherCourse,
  submitMockTeacherCourse,
} from "@/mocks/teacherCourses.mock";
import { hasConfirmedRelation } from "@/lib/chatCache";

/** "H:i" or "H:i:s" pair → whole minutes. No fixed duration field exists anymore — every package's session length is derived from its own schedule. */
function minutesBetween(startTime, endTime) {
  if (!startTime || !endTime) return null;
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

/** GET /teachers/{id}/packages row → mirrors StudentPackageResource */
export function mapStudentPackage(raw) {
  const schedules = raw.schedules ?? [];
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    sessionFormat: raw.session_format,
    isTrial: !!raw.is_trial,
    // باقة حملة مخفضة — تصل لحسابات الحملة فقط (الباك يخفيها عن غيرهم)
    isCampaign: raw.audience === "campaign",
    capacity: raw.capacity,
    enrolledCount: raw.enrolled_count,
    sessionsCount: raw.sessions_count,
    // باقة حرة: الطالب يختار عدد جلساته من sessionsCount إلى maxSessions ويدفع sessionPrice × العدد،
    // وprice (student_price) سعر الحد الأدنى — "يبدأ من"
    isFlexible: !!raw.is_flexible,
    maxSessions: raw.max_sessions ?? null,
    sessionPrice: raw.session_price ?? null,
    // الفردية (حملة أو عادية) صفوفها أوقات متاحة لا مدة جلسة — المدة تُشتق من الجماعية وحدها
    durationPerSession:
      raw.session_format === "group"
        ? minutesBetween(schedules[0]?.start_time, schedules[0]?.end_time)
        : null,
    price: raw.student_price,
    currency: raw.currency,
    discountPercent: raw.discount_percent,
    // باقة الحملة: السعر قبل التخفيض — يُعرض مشطوباً
    originalPrice: raw.original_price ?? null,
    // وسم بصري بحت يضعه الأدمن على باقة معتمدة أصلاً — بلا أي أثر على السعر
    isFeatured: !!raw.is_featured,
    subject: raw.subject,
    curricula: (raw.curricula ?? []).map((c) => c.name_ar),
    // اسم خانة المادة (مثلاً "علوم متقدمة") بنفس ترتيب curricula أعلاه — عنصر
    // null يعني هالمنهج بالذات ما إله خانة/تصنيف مطابق لمادة وصفوف الباقة
    subjectSlotLabels: raw.subject_slot_labels ?? [],
    stages: (raw.stages ?? []).map((s) => s.name_ar),
    grades: raw.grades ?? [],
    schedules,
    // منطقة ساعات schedules — نوافذ باقة الحملة تُحوَّل منها لتوقيت المتصفح (BookingWidget)
    scheduleTimezone: raw.schedule_timezone ?? "UTC",
    // حجز الطالب القائم على الباقة (طلب/بانتظار الدفع/مشترك) — null للزائر أو بلا حجز قائم
    myBooking: raw.my_booking
      ? {
          id: raw.my_booking.id,
          status: raw.my_booking.status,
          holdExpiresAt: raw.my_booking.hold_expires_at,
          requestedAt: raw.my_booking.requested_at,
          sessionsRemaining: raw.my_booking.sessions_remaining,
        }
      : null,
    // حقوق "مرة واحدة" مستهلكة — الجلسة المجانية مع هذا المعلم / باقة الحملة
    trialUsed: !!raw.trial_used,
    campaignRightUsed: !!raw.campaign_right_used,
  };
}

export const packageService = {
  /** منتقي الباقات بويدجت "عرض خاص" بالهيرو (لوحة الأدمن) — باقات فعّالة فقط، قابلة للفلترة */
  async searchForHeroPicker({ subjectId, sortByCheapest } = {}) {
    if (config.useMocks) {
      await mockDelay(200);
      return [];
    }
    const { data } = await client.get(endpoints.packages.list, {
      params: {
        status: "active",
        // يستثني الباقات الجماعية المنتهية المواعيد — الفردية تبقى دوماً مشمولة
        bookable_only: true,
        subject_id: subjectId || undefined,
        sort: sortByCheapest ? "price_asc" : undefined,
        per_page: 100,
      },
    });
    return data.data;
  },

  async getByTeacher(teacherId) {
    if (config.useMocks) {
      await mockDelay();
      return mockPackages.filter((p) => p.teacherId === Number(teacherId));
    }
    // الـAPI مرقّمة صفحات — نلف على كل الصفحات مهما كان عددها، بلا أي سقف
    // ثابت، كي ما تختفي باقات معلم عنده أكتر من صفحة واحدة بصمت (كانت تقتصر
    // على أحدث 20 باقة بس قبل هالتعديل)
    let page = 1;
    let lastPage = 1;
    const items = [];
    do {
      const { data } = await client.get(endpoints.teachers.packages(teacherId), {
        params: { page, per_page: 100 },
      });
      items.push(...data.data);
      lastPage = data.meta?.last_page ?? 1;
      page += 1;
    } while (page <= lastPage);
    return items.map(mapStudentPackage);
  },

  /**
   * أوقات معلم هذه الباقة المشغولة فعلاً في يوم معيّن — عرض استشاري في واجهة
   * الحجز قبل الإرسال فقط (BookingWidget)، وليس الفحص الملزم (ذاك يبقى على
   * الباك اند وقت الحجز الفعلي عبر ScheduleConflictService، وقد يتغير الوضع
   * بين لحظة هذا الاستدعاء ولحظة الإرسال بسباق واقعي).
   */
  async getBusySlots(packageId, dateISO, studentId = null) {
    if (config.useMocks) {
      await mockDelay(200);
      return [];
    }
    // dateISO يوم بتقويم منطقة الحساب (BookingWidget يعمل بها) — نرسلها كي يجلب الباك نفس اليوم
    const timezone = accountTimeZone();
    // studentId: المعلم يمدّد لطالبه — يُضاف انشغال الطالب أيضاً (الباك يسمح به لمعلم الطالب فقط)
    const { data } = await client.get(endpoints.packages.busySlots(packageId), {
      params: {
        date: dateISO,
        timezone,
        ...(studentId ? { student_id: studentId } : {}),
      },
    });
    return data.data.map((slot) => ({
      start: new Date(slot.start),
      end: new Date(slot.end),
    }));
  },

  /**
   * أوقات البداية المتاحة للحجز الفوري بين تاريخين (شاملين، بتقويم منطقة الحساب) — الباك يستبعد
   * المشغول وإجازات المعلم ومهلة التحضير، فالواجهة تعرضها كما هي. الفحص الملزم يبقى عند الحجز.
   */
  async getAvailableSlots(packageId, fromISO, toISO) {
    if (config.useMocks) {
      await mockDelay(200);
      return { slots: [], minNoticeHours: 0, maxAdvanceDays: 90 };
    }
    const { data } = await client.get(
      endpoints.packages.availableSlots(packageId),
      {
        params: { from: fromISO, to: toISO, timezone: accountTimeZone() },
      },
    );
    return {
      // date/start_time بتوقيت حائط منطقة الحساب — تُعرض وتُرسل في slots كما هي
      slots: data.data.slots.map((slot) => ({
        startsAt: new Date(slot.starts_at),
        date: slot.date,
        startTime: slot.start_time,
      })),
      minNoticeHours: data.data.min_notice_hours,
      maxAdvanceDays: data.data.max_advance_days,
    };
  },
};

/** GET /teachers/{id}/courses row → mirrors StudentCourseResource */
function mapStudentCourse(raw) {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    level: raw.level,
    deliveryMode: raw.delivery_mode,
    location: raw.location,
    startDate: raw.start_date,
    endDate: raw.end_date,
    totalSessions: raw.total_sessions,
    sessionDurationMinutes: raw.session_duration_min,
    totalHours: raw.total_hours,
    maxSeats: raw.max_seats,
    enrolledCount: raw.enrolled_count,
    price: raw.student_price,
    currency: raw.currency,
    hasCertificate: raw.has_certificate,
    certificateType: raw.certificate_type,
    certificateIssuer: raw.certificate_issuer,
    certificateRequirements: raw.certificate_requirements,
    requiresLaptop: raw.requires_laptop,
    materialsIncluded: raw.materials_included,
    hasPracticalExercises: raw.has_practical_exercises,
    sessionsRecorded: raw.sessions_recorded,
    prerequisites: raw.prerequisites,
    cancellationPolicy: raw.cancellation_policy,
    schedules: raw.schedules ?? [],
    // جلسات بدأ موعدها — لا تُعوَّض لمن يسجّل الآن
    elapsedSessions: (raw.elapsed_sessions ?? []).map((s) => ({
      sequenceNo: s.sequence_no,
      scheduledAt: s.scheduled_at,
    })),
    // اشتراك الطالب الحالي — null للزائر أو لغير المشترك
    myEnrollment: raw.my_enrollment ?? null,
  };
}

export const courseService = {
  async getByTeacher(teacherId) {
    if (config.useMocks) {
      await mockDelay();
      return [];
    }
    const { data } = await client.get(endpoints.teachers.courses(teacherId));
    return data.data.map(mapStudentCourse);
  },
};

/** Teacher's own weekly available days (no hours) — the pool an individual package's days are picked from */
export const availabilityService = {
  async getByTeacher(teacherId) {
    if (config.useMocks) {
      await mockDelay();
      return [];
    }
    const { data } = await client.get(
      endpoints.teachers.availabilitySlots(teacherId),
    );
    return data.data.map((slot) => ({
      id: slot.id,
      dayOfWeek: slot.day_of_week,
    }));
  },

  async addDay(teacherId, dayOfWeek) {
    if (config.useMocks) {
      await mockDelay();
      return { id: Math.floor(Math.random() * 100000), dayOfWeek };
    }
    const { data } = await client.post(
      endpoints.teachers.availabilitySlots(teacherId),
      { day_of_week: dayOfWeek },
    );
    return { id: data.data.id, dayOfWeek: data.data.day_of_week };
  },

  async removeDay(teacherId, slotId) {
    if (config.useMocks) {
      await mockDelay();
      return true;
    }
    await client.delete(endpoints.teachers.availabilitySlot(teacherId, slotId));
    return true;
  },

  /** نوافذ ساعات اختيارية ليوم مفعَّل أعلاه — يوم بلا أي نافذة يبقى متاحاً طوال اليوم (الافتراضي) */
  async getTimesByTeacher(teacherId) {
    if (config.useMocks) {
      await mockDelay();
      return [];
    }
    const { data } = await client.get(
      endpoints.teachers.availabilityTimes(teacherId),
    );
    return data.data.map((time) => ({
      id: time.id,
      dayOfWeek: time.day_of_week,
      startTime: time.start_time.slice(0, 5),
      endTime: time.end_time.slice(0, 5),
    }));
  },

  async addTime(teacherId, { dayOfWeek, startTime, endTime }) {
    if (config.useMocks) {
      await mockDelay();
      return {
        id: Math.floor(Math.random() * 100000),
        dayOfWeek,
        startTime,
        endTime,
      };
    }
    const { data } = await client.post(
      endpoints.teachers.availabilityTimes(teacherId),
      {
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
      },
    );
    return {
      id: data.data.id,
      dayOfWeek: data.data.day_of_week,
      startTime: data.data.start_time.slice(0, 5),
      endTime: data.data.end_time.slice(0, 5),
    };
  },

  async removeTime(teacherId, timeId) {
    if (config.useMocks) {
      await mockDelay();
      return true;
    }
    await client.delete(endpoints.teachers.availabilityTime(teacherId, timeId));
    return true;
  },
};

export const reviewService = {
  async getByTeacher(teacherId, { realOnly = false } = {}) {
    if (config.useMocks) {
      await mockDelay();
      return mockReviews.filter((r) => r.teacherId === Number(teacherId));
    }
    const { data } = await client.get(endpoints.teachers.reviews(teacherId), {
      params: realOnly ? { real_only: 1 } : undefined,
    });
    return data.data.map((review) => ({
      id: review.id,
      // تقييمات مُستورَدة يدوياً من الأدمن (is_seeded) بلا طالب حقيقي —
      // student فارغة، والاسم المعروض reviewer_name المُدخَل وقت الاستيراد
      studentName: review.student?.user?.name ?? review.reviewer_name,
      studentAvatar: review.student?.user?.avatar_path,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.created_at,
    }));
  },

  /**
   * Exact rating summary — average, total, and per-star distribution (%),
   * computed server-side from ALL of the teacher's visible reviews
   * (GET /teachers/{id}/rating-summary → ReviewController::ratingSummaryForTeacher).
   * Recomputed on every rate/edit/hide via ReviewObserver.
   */
  async getRatingSummary(teacherId) {
    if (config.useMocks) {
      await mockDelay(250);
      return mockRatingSummary;
    }
    const { data } = await client.get(
      endpoints.teachers.ratingSummary(teacherId),
    );
    return {
      average: data.data.average ?? 0,
      total: data.data.total ?? 0,
      distribution: data.data.distribution ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    };
  },

  /** تقييمات الطالب الحالي لنفسه — MyReviewResource (ReviewController::myReviews) */
  async getMine() {
    if (config.useMocks) {
      await mockDelay();
      return [];
    }
    const { data } = await client.get(endpoints.reviews.mine, {
      params: { per_page: 100 },
    });
    return data.data.map((review) => ({
      id: review.id,
      classSessionId: review.class_session_id,
      sessionNumber: review.session_number ?? null,
      packageTitle: review.package_title ?? null,
      teacherId: review.teacher_id,
      teacherName: review.teacher_name,
      teacherAvatar: review.teacher_avatar,
      rating: review.rating,
      comment: review.comment,
      response: review.response,
      respondedAt: review.responded_at,
      canEdit: review.can_edit,
      createdAt: review.created_at,
    }));
  },

  async create(sessionId, { rating, comment }) {
    if (config.useMocks) {
      await mockDelay();
      return { id: Date.now(), rating, comment };
    }
    const { data } = await client.post(endpoints.reviews.create(sessionId), {
      rating,
      comment: comment || null,
    });
    return data.data;
  },

  /** تقييم حر لمعلم بصرف النظر عن وجود جلسة — upsert من الباك اند (نفس الطالب/المعلم يحدّث تقييمه القائم بدل تكراره) */
  async createForTeacher(teacherId, { rating, comment }) {
    if (config.useMocks) {
      await mockDelay();
      return { id: Date.now(), rating, comment };
    }
    const { data } = await client.post(
      endpoints.reviews.createForTeacher(teacherId),
      { rating, comment: comment || null },
    );
    return data.data;
  },

  async update(reviewId, { rating, comment }) {
    if (config.useMocks) {
      await mockDelay();
      return { id: reviewId, rating, comment };
    }
    const { data } = await client.put(endpoints.reviews.update(reviewId), {
      rating,
      comment: comment || null,
    });
    return data.data;
  },
};

export const bookingService = {
  /**
   * Individual package — student picks an INDEPENDENT date (must match one of
   * the package's available weekdays) + free time for EACH session of the
   * package (slots.length must equal the package's sessions_count exactly),
   * and submits a REQUEST. No payment yet — status comes back
   * pending_teacher_confirmation; the teacher must approve before checkout()
   * can be called. `slots`: [{ date: 'YYYY-MM-DD', start_time: 'HH:mm' }, ...]
   */
  async requestIndividualBooking(packageId, slots, couponCode) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        id: Math.floor(Math.random() * 100000),
        status: "pending_teacher_confirmation",
      };
    }
    const { data } = await client.post(
      endpoints.bookings.createIndividual(packageId),
      {
        slots,
        coupon_code: couponCode || undefined,
        // slots بتوقيت حائط منطقة الحساب (BookingWidget وavailable-slots يعملان بها)
        timezone: accountTimeZone(),
      },
    );
    return data.data;
  },

  /**
   * جلسات إضافية على اشتراك فردي مدفوع — حجز تمديد بانتظار موافقة المعلم، ثم يكمل مسار
   * الطلب الفردي (موافقة ثم دفع). `slots` بنفس شكل requestIndividualBooking.
   */
  async requestBookingExtension(bookingId, slots) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        id: Math.floor(Math.random() * 100000),
        status: "pending_teacher_confirmation",
        parent_booking_id: bookingId,
      };
    }
    const { data } = await client.post(endpoints.bookings.extend(bookingId), {
      slots,
    });
    return data.data;
  },

  /** المعلم يمدّد اشتراك طالبه — الجلسات تُنشأ فوراً والتمديد بانتظار دفع الطالب (pending_payment) */
  async createExtensionForStudent(bookingId, slots) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        id: Math.floor(Math.random() * 100000),
        status: "pending_payment",
        parent_booking_id: bookingId,
      };
    }
    const { data } = await client.post(
      endpoints.bookings.extendForStudent(bookingId),
      { slots },
    );
    return data.data;
  },

  /** Teacher approves a pending individual booking request — generates sessions + pending payment */
  async approveBookingRequest(bookingId) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: bookingId, status: "pending_payment" };
    }
    const { data } = await client.post(endpoints.bookings.approve(bookingId));
    return data.data;
  },

  /** Teacher rejects a pending individual booking request — nothing to refund, nothing was charged */
  async rejectBookingRequest(bookingId, reason) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: bookingId, status: "cancelled" };
    }
    const { data } = await client.post(endpoints.bookings.reject(bookingId), {
      reason,
    });
    return data.data;
  },

  /** الطالب يطبّق كود خصم على حجزه المعلَّق قبل الدفع — يُعيد الحجز بمبالغه الجديدة */
  async applyBookingCoupon(bookingId, couponCode) {
    if (config.useMocks) {
      await mockDelay(400);
      return null;
    }
    const { data } = await client.post(
      endpoints.bookings.applyCoupon(bookingId),
      { coupon_code: couponCode },
    );
    return data.data;
  },

  /** Student fetches the Stripe checkout link once the teacher has approved */
  async checkoutBooking(bookingId) {
    if (config.useMocks) {
      await mockDelay(500);
      return { checkout_url: null };
    }
    const { data } = await client.post(endpoints.bookings.checkout(bookingId));
    return data.data;
  },

  /** Teacher's own pending individual-booking requests awaiting approve/reject */
  async getPendingRequests() {
    if (config.useMocks) {
      await mockDelay(300);
      return [];
    }
    const { data } = await client.get(endpoints.bookings.list, {
      params: { status: "pending_teacher_confirmation", per_page: 50 },
    });
    return data.data.map((booking) => ({
      id: booking.id,
      studentName: booking.student?.user?.name ?? null,
      studentAvatar: booking.student?.user?.avatar_path ?? null,
      packageTitle: booking.package?.title ?? null,
      subject: subjectName(booking.package),
      // موعد مستقل لكل جلسة — requested_slots هو مصدر الحقيقة؛ الحجوزات القديمة
      // (قبل دعم عدة مواعيد) ليس لها إلا موعداً واحداً محفوظاً في العمودين القديمين.
      requestedSlots: withSlotInstants(
        booking.requested_slots?.length
          ? booking.requested_slots
          : [
              {
                date: booking.requested_date,
                start_time: booking.requested_start_time,
              },
            ],
        booking.requested_starts_at,
      ),
      createdAt: booking.created_at,
      // طلب جلسات إضافية على اشتراك قائم لا اشتراك جديد
      isExtension: booking.parent_booking_id != null,
    }));
  },

  /** Group package — joins the package's existing fixed schedule, no body */
  async createGroupBooking(packageId, couponCode) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        booking: {
          id: Math.floor(Math.random() * 100000),
          status: "pending_payment",
        },
        checkout_url: null,
      };
    }
    const { data } = await client.post(
      endpoints.bookings.createGroup(packageId),
      {
        coupon_code: couponCode || undefined,
      },
    );
    return data.data;
  },

  /** Admin-only — mirrors CreateManualBookingRequest (student_id, reason required) */
  async createManualBooking(packageId, payload) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        id: Math.floor(Math.random() * 100000),
        status: "confirmed",
        is_manual: true,
        ...payload,
      };
    }
    const { data } = await client.post(
      endpoints.bookings.createManual(packageId),
      payload,
    );
    return data.data;
  },

  /** PDF invoice for a paid booking — backend rejects with 422 while pending_payment */
  async downloadInvoice(bookingId) {
    if (config.useMocks) {
      await mockDelay(400);
      return new Blob(["Demo mode — no real invoice available."], {
        type: "application/pdf",
      });
    }
    const { data } = await client.get(endpoints.bookings.invoice(bookingId), {
      responseType: "blob",
    });
    return data;
  },
};

export const enrollmentService = {
  /** Student self-serve — joins the course's own fixed schedule, optional coupon → { enrollment, checkout_url } */
  async createEnrollment(courseId, couponCode) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        enrollment: {
          id: Math.floor(Math.random() * 100000),
          status: "pending_payment",
        },
        checkout_url: null,
      };
    }
    const { data } = await client.post(endpoints.enrollments.create(courseId), {
      coupon_code: couponCode || undefined,
    });
    return data.data;
  },

  /** Admin-only — mirrors CreateManualEnrollmentRequest (student_id, reason required) */
  async createManualEnrollment(courseId, payload) {
    if (config.useMocks) {
      await mockDelay(500);
      return {
        id: Math.floor(Math.random() * 100000),
        status: "confirmed",
        is_manual: true,
        ...payload,
      };
    }
    const { data } = await client.post(
      endpoints.enrollments.createManual(courseId),
      payload,
    );
    return data.data;
  },

  /** إعادة محاولة الدفع لتسجيل ما زال pending_payment (أغلق الطالب نافذة Stripe الأولى بلا إكمال الدفع) */
  async applyEnrollmentCoupon(enrollmentId, couponCode) {
    if (config.useMocks) {
      await mockDelay(400);
      return null;
    }
    const { data } = await client.post(
      endpoints.enrollments.applyCoupon(enrollmentId),
      { coupon_code: couponCode },
    );
    return data.data;
  },

  async checkoutEnrollment(enrollmentId) {
    if (config.useMocks) {
      await mockDelay(500);
      return { checkout_url: null };
    }
    const { data } = await client.post(
      endpoints.enrollments.checkout(enrollmentId),
    );
    return data.data;
  },

  /** PDF invoice for a paid enrollment — backend rejects with 422 while pending_payment */
  async downloadInvoice(enrollmentId) {
    if (config.useMocks) {
      await mockDelay(400);
      return new Blob(["Demo mode — no real invoice available."], {
        type: "application/pdf",
      });
    }
    const { data } = await client.get(
      endpoints.enrollments.invoice(enrollmentId),
      { responseType: "blob" },
    );
    return data;
  },
};

export const classSessionService = {
  /**
   * Was previously: open session.join_url_{teacher,student} directly via
   * window.open(). That URL is BigBlueButton's raw `join` API endpoint —
   * when the meeting isn't actually running there yet (not started, already
   * ended, or the room was never created), BBB responds with an unstyled
   * XML error body instead of redirecting, and since navigation already
   * happened, the app has no chance to catch or reformat it. This endpoint
   * checks first and returns either the real join URL or a clean message.
   */
  async join(sessionId) {
    if (config.useMocks) {
      await mockDelay(300);
      return { url: null };
    }
    const { data } = await client.get(endpoints.classSessions.join(sessionId));
    return data.data;
  },
};

export const rescheduleService = {
  /**
   * Student or teacher requests a new time for an existing session. With a proposed
   * time it goes to the other party first (accept = applied immediately, decline or no
   * reply = escalated to the admin); an absence report without a time goes to the admin.
   * `reason` is required by the backend only when the proposed change is less than
   * reschedule_free_window_hours before the session; sending it always is simplest.
   * Returns { request, message } — the message says which path the request took.
   */
  async createRequest(sessionId, { proposedScheduledAt, reason }) {
    if (config.useMocks) {
      await mockDelay(400);
      return {
        request: { id: Math.floor(Math.random() * 100000), status: "pending" },
        message: null,
      };
    }
    const { data } = await client.post(
      endpoints.classSessions.rescheduleRequests(sessionId),
      {
        proposed_scheduled_at: proposedScheduledAt,
        reason: reason || null,
      },
    );
    return { request: data.data, message: data.message };
  },

  /** Limits on the proposed time, from admin settings: { min_hours_ahead }. */
  async policy() {
    if (config.useMocks) {
      return { min_hours_ahead: 2 };
    }
    const { data } = await client.get(endpoints.reschedulePolicy);
    return data.data;
  },

  /**
   * Proposes a time for the makeup session of a missed session (teacher absent). Same
   * path as a reschedule: the other party accepts (makeup created) or the admin decides.
   */
  async createMakeupRequest(sessionId, { proposedScheduledAt, reason }) {
    const { data } = await client.post(
      endpoints.classSessions.makeupRequests(sessionId),
      {
        proposed_scheduled_at: proposedScheduledAt,
        reason: reason || null,
      },
    );
    return { request: data.data, message: data.message };
  },

  /**
   * Everything awaiting the current student/teacher: { count, awaiting_response, makeup_eligible, awaiting_payment,
   * awaiting_confirmation }. awaiting_payment (students) → PendingPaymentRow shape; awaiting_confirmation
   * (teachers' booking requests) → BookingRequestRow shape.
   */
  async pendingActions() {
    if (config.useMocks) {
      await mockDelay(200);
      return {
        count: 0,
        awaiting_response: [],
        makeup_eligible: [],
        awaiting_payment: [],
      };
    }
    const { data } = await client.get(endpoints.myPendingActions);
    return {
      ...data.data,
      awaiting_payment: (data.data.awaiting_payment ?? []).map(
        mapAwaitingPayment,
      ),
      awaiting_confirmation: (data.data.awaiting_confirmation ?? []).map(
        mapAwaitingConfirmation,
      ),
    };
  },

  /** Requests the current user sent ("طلباتي") — the backend limits non-admins to their own. */
  async myRequests() {
    if (config.useMocks) {
      await mockDelay(200);
      return [];
    }
    const { data } = await client.get(endpoints.rescheduleRequests.mine, {
      params: { per_page: 50 },
    });
    return data.data;
  },

  /** The other party of the session answers a proposed time. */
  async respond(requestId, accept) {
    const url = accept
      ? endpoints.rescheduleRequests.accept(requestId)
      : endpoints.rescheduleRequests.decline(requestId);
    const { data } = await client.post(url);
    return { request: data.data, message: data.message };
  },
};

export const complaintService = {
  /**
   * Student or teacher files a complaint/support request (e.g. from the
   * "تواصل معنا" contact form) — always lands in the admin's Complaints
   * queue and notifies every active admin (ComplaintService::file).
   */
  async create({ category, description }) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: Math.floor(Math.random() * 100000), status: "open" };
    }
    const { data } = await client.post(endpoints.complaints.create, {
      category,
      description,
    });
    return data.data;
  },

  /**
   * Anonymous visitor (no account) files a message from the same "تواصل معنا"
   * form — identified only by phone number (ComplaintService::fileGuest).
   */
  async createGuest({ phone, category, description }) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: Math.floor(Math.random() * 100000), status: "open" };
    }
    const { data } = await client.post(endpoints.complaints.createGuest, {
      phone,
      category,
      description,
    });
    return data.data;
  },
};

/**
 * GET /favorites row → mirrors FavoriteResource's unified {type, teacher|course} shape.
 * `kind` is the outer teacher-vs-course discriminator; for teacher rows, `type` is
 * deliberately the teacher's OWN type (school/university/training_center) so the
 * shape matches what FavoriteTeacherRow (built against the mock teacher shape) expects.
 */
function mapFavorite(raw) {
  if (raw.type === "teacher" && raw.teacher) {
    return {
      favoriteId: raw.id,
      kind: "teacher",
      id: raw.teacher.id,
      slug: raw.teacher.slug ?? null,
      name: raw.teacher.name,
      avatar: raw.teacher.avatar,
      type: raw.teacher.teacherType,
      typeLabel:
        TEACHER_TYPE_LABELS[raw.teacher.teacherType] ?? raw.teacher.teacherType,
      city: raw.teacher.city,
      rating: Number(raw.teacher.rating ?? 0),
      reviewsCount: raw.teacher.reviewsCount ?? 0,
      studentsCount: raw.teacher.studentsCount ?? 0,
      subjects: raw.teacher.subjects ?? [],
    };
  }
  if (raw.type === "course" && raw.course) {
    return {
      favoriteId: raw.id,
      kind: "course",
      id: raw.course.id,
      // الدورة لا تملك صفحة تفصيل مستقلة — تُعرض ضمن ملف المركز، لذا نحتاج هذا للربط بـ /teacher/:teacherId
      teacherId: raw.course.teacherId,
      teacherSlug: raw.course.teacherSlug ?? null,
      title: raw.course.title,
      providerName: raw.course.providerName,
      providerAvatar: raw.course.providerAvatar,
      subject: raw.course.subject,
      price: raw.course.price,
      currency: raw.course.currency,
    };
  }
  // العنصر المفضَّل حُذف من الباك — نُعيد صفاً فارغاً بدل تعطّل الصفحة، ويُستبعد عند العرض
  return { favoriteId: raw.id, kind: null };
}

export const favoriteService = {
  async getFavorites() {
    if (config.useMocks) {
      await mockDelay();
      return [];
    }
    const { data } = await client.get(endpoints.favorites.list, {
      params: { per_page: 100 },
    });
    return data.data.map(mapFavorite).filter((f) => f.kind !== null);
  },

  /** Toggles on/off — the backend only ever returns {favorited: bool}, so callers should refetch the list */
  async toggleTeacher(teacherId) {
    if (config.useMocks) {
      await mockDelay();
      return { favorited: true };
    }
    const { data } = await client.post(
      endpoints.favorites.toggleTeacher(teacherId),
    );
    return data.data;
  },

  async toggleCourse(courseId) {
    if (config.useMocks) {
      await mockDelay();
      return { favorited: true };
    }
    const { data } = await client.post(
      endpoints.favorites.toggleCourse(courseId),
    );
    return data.data;
  },
};

export const metaService = {
  /**
   * `educationType` (school|university|training) قصر المواد/المراحل/الصفوف على
   * نوع تعليم واحد — تستخدمه صفحات /teaching/:type. بدونه: كل القوائم كالسابق.
   */
  async getFilters(educationType) {
    if (config.useMocks) {
      await mockDelay(200);
      return mockFilters;
    }
    const { data } = await client.get(endpoints.meta.filters, {
      params: { education_type: educationType || undefined },
    });
    return data.data;
  },

  async getStats() {
    if (config.useMocks) {
      await mockDelay(200);
      return mockStats;
    }
    const { data } = await client.get(endpoints.meta.stats);
    return data.data;
  },

  /** مصدرها إعدادات الأدمن (contact_email/contact_address) — لا قيم ثابتة بالكود */
  async getContactInfo() {
    if (config.useMocks) {
      await mockDelay(200);
      return {
        email: "taalam@t3allem.com",
        address:
          "SPC Free Zone, E311, Sheikh Mohammed Bin Zayed Rd, Al Zahia, Sharjah, U.A.E",
      };
    }
    const { data } = await client.get(endpoints.meta.contactInfo);
    return data.data;
  },

  /** مدة تبديل صور قسم الهيرو — مصدرها إعداد hero_slide_interval_seconds (لوحة الأدمن، إعدادات) */
  async getHeroSettings() {
    if (config.useMocks) {
      await mockDelay(150);
      return { slideIntervalSeconds: 8 };
    }
    const { data } = await client.get(endpoints.meta.heroSettings);
    return { slideIntervalSeconds: data.data.slideIntervalSeconds };
  },

  /** مهلة التحضير الدنيا وأقصى مدى للحجز — booking_min_notice_hours / booking_max_advance_days */
  async getBookingRules() {
    if (config.useMocks) {
      await mockDelay(150);
      return { minNoticeHours: 0, maxAdvanceDays: 90 };
    }
    const { data } = await client.get(endpoints.meta.bookingRules);
    return {
      minNoticeHours: data.data.min_notice_hours,
      maxAdvanceDays: data.data.max_advance_days,
    };
  },

  /** المواد الأكثر طلباً فعلياً (عدد الطلاب الفريدين المشتركين باقاتها) — ويدجت "اختيار سريع للمواد" بالهيرو */
  async getTopSubjects(limit = 4) {
    if (config.useMocks) {
      await mockDelay(150);
      return [];
    }
    const { data } = await client.get(endpoints.meta.topSubjects, {
      params: { limit },
    });
    return data.data;
  },

  /** اقتراحات صندوق بحث الهيرو — q فاضي يرجّع الأكثر شيوعاً، وإلا مطابقات فورية */
  async getSearchSuggestions(q, limit = 5) {
    if (config.useMocks) {
      await mockDelay(120);
      return [];
    }
    const { data } = await client.get(endpoints.meta.searchSuggestions, {
      params: { q: q || undefined, limit },
    });
    return data.data;
  },
};

const SESSION_TYPE_LABELS = {
  individual: "جلسة فردية",
  group: "جلسة جماعية",
  training: "دورة تدريبية",
};

function getSessionTiming(scheduledAt, durationMinutes = 0) {
  if (!scheduledAt)
    return { startsAtMs: NaN, endsAtMs: NaN, nowMs: serverNow() };

  const startsAtMs = new Date(scheduledAt).getTime();
  const safeDurationMinutes = Number.isFinite(Number(durationMinutes))
    ? Number(durationMinutes)
    : 0;
  const endsAtMs = startsAtMs + safeDurationMinutes * 60 * 1000;

  return { startsAtMs, endsAtMs, nowMs: serverNow() };
}

/** ClassSession.status → the 3-state vocabulary the student dashboard UI understands */
function mapSessionStatus(status, scheduledAt = null, durationMinutes = 0) {
  if (status === "completed") return "attended";
  if (["cancelled", "no_show_student", "no_show_teacher"].includes(status))
    return "cancelled";
  if (scheduledAt) {
    const { endsAtMs, nowMs } = getSessionTiming(scheduledAt, durationMinutes);
    if (Number.isFinite(endsAtMs) && nowMs > endsAtMs) {
      return "attended";
    }
  }
  return "upcoming"; // scheduled, reschedule_pending, rescheduled, active, suspended
}

/**
 * الجلسات تُنشأ فور موافقة المعلم/انضمام الطالب بصرف النظر عن اكتمال الدفع —
 * فحجز بحالة pending_payment له جلسات "قادمة" حقيقية بالفعل رغم أنه غير مؤهل
 * لأي طلب تعديل عليها بعد (الباك اند يرفضها 422 على أي حال، هذا فقط يُخفي
 * الزر مسبقاً بدل إظهاره ثم رفضه). لا مكافئ لها لجلسات الدورات (course) هنا —
 * خارج نطاق هذا الفحص.
 */
function isSessionPaid(session) {
  return session.booking?.status !== "pending_payment";
}

/**
 * الحجز المرتبط بالجلسة انتهت صلاحيته (expired) أو أُلغي (cancelled) — الجلسة لم
 * تعد صالحة إطلاقاً: تُعرَض كـ"ملغاة" في السجل بلا أي إجراء (انضمام/تغيير موعد/
 * إلغاء). مرآة لفلتر ClassSession::scopeVisibleTo في الباك اند الذي يُخفيها من
 * قائمة "الجلسات"؛ هذا الفحص يغطّي المسارات التي تجلب جلسات الحجز مباشرةً
 * (تفاصيل الباقة عبر GET /bookings/{id}) فلا تمرّ بذلك الفلتر.
 */
function isSessionBookingInactive(session) {
  return ["expired", "cancelled"].includes(session.booking?.status);
}

/**
 * "باقاتي" تعرض الاشتراكات القائمة فقط. حجز انتهت مهلة دفعه دون إكمالها (expired)
 * أو أُلغي (cancelled) — كل جلساته باطلة ولم يعد اشتراكاً قائماً، فلا كارت له هنا؛
 * يبقى ظاهراً في "الفواتير/سجل الحجوزات". ومثله التسجيل الملغى/المنسحب منه.
 */
function isLiveSubscriptionRecord(kind, record) {
  return kind === "booking"
    ? !["expired", "cancelled"].includes(record.status)
    : !["cancelled", "withdrawn"].includes(record.status);
}

/**
 * موعد جلسة الباقة الجماعية مشترك بين عدة طلاب دفعوا عليه معاً — تغييره بطلب
 * طرف واحد يكسر جدول البقية بلا تنسيق، فالباك اند يرفضه 422 دوماً؛ هذا فقط
 * يُخفي الزر مسبقاً بدل إظهاره ثم رفضه (نفس نمط isSessionPaid أعلاه). لا مكافئ
 * لها لجلسات الدورات (course) هنا — خارج نطاق هذا الفحص.
 */
function isIndividualPackageSession(session) {
  // جلسة الدورة بلا booking — بدون فحص course_id كانت تُعامَل كجلسة فردية
  return (
    !session.course_id && session.booking?.package?.session_format !== "group"
  );
}

/**
 * تغيير الموعد مسموح فقط قبل بدء الجلسة فعلياً — لا أثناء عملها ولا بعد انتهائها.
 * mapSessionStatus يبقى يُرجع 'upcoming' لجلسة بدأت ولم تنتهِ بعد (يفحص نهايتها
 * لا بدايتها)، فلا يكفي isUpcoming وحده لإخفاء زر "تعديل الموعد". الباك اند يرفض
 * الطلب 422 على أي حال؛ هذا يُخفي الزر مسبقاً.
 */
/**
 * طلب تغيير الموعد متاح حتى نهاية الجلسة — أثناءها أيضاً (اتفق الطرفان على التأجيل من داخلها).
 * مرآة لما يرفضه RescheduleService::request بالباك اند بـ 422 بعد نهاية الجلسة.
 */
function isBeforeSessionEnd(session) {
  const { endsAtMs, nowMs } = getSessionTiming(
    session.scheduled_at,
    session.duration_min,
  );
  return Number.isFinite(endsAtMs) && nowMs < endsAtMs;
}

/** يطابق SessionService::EARLY_JOIN_MINUTES بالباك اند تماماً — يُسمح بالانضمام قبل الموعد بخمس دقائق */
const EARLY_JOIN_MINUTES = 5;

/** nowMs: مرّر قيمة useNow() من المكوّن ليُعاد الحساب تلقائياً مع مرور الوقت بلا تحديث الصفحة */
export function canJoinSession(session, joinUrl, nowMs = serverNow()) {
  if (!joinUrl) return false;
  if (
    ["completed", "cancelled", "no_show_student", "no_show_teacher"].includes(
      session.status,
    )
  ) {
    return false;
  }

  const { startsAtMs, endsAtMs } = getSessionTiming(
    session.scheduled_at,
    session.duration_min,
  );
  if (!Number.isFinite(startsAtMs) || !Number.isFinite(endsAtMs)) return false;

  return (
    nowMs >= startsAtMs - EARLY_JOIN_MINUTES * 60 * 1000 && nowMs <= endsAtMs
  );
}

/**
 * الصفوف المحوَّلة (الجلسات القادمة/الرزنامة) تُبنى مرة واحدة عند الجلب، فلا يصح حسم
 * ظهور زر الانضمام فيها وقتها — تحمل الرابط الخام مع joinWindow ويُحسم القرار وقت الرسم.
 * صف بلا joinWindow (بيانات الـ mock) يبقى على السلوك القديم: الرابط موجود ← الزر ظاهر.
 */
function joinWindow(session) {
  return {
    status: session.status,
    scheduled_at: session.scheduled_at,
    duration_min: session.duration_min,
  };
}

export function isSessionRowJoinable(row, nowMs = serverNow()) {
  if (!row.joinWindow) return Boolean(row.joinUrl);
  return canJoinSession(row.joinWindow, row.joinUrl, nowMs);
}

/**
 * زر "طلب تأجيل" في جدول جلسات المعلم — الجلسة هنا صف ClassSessionResource خام
 * (لا تمر بـ mapSessionListRow)، فتُفحص نفس شروط canReschedule لدى الطالب مباشرة،
 * وهي مرآة لما يرفضه RescheduleService::request بالباك اند بـ 422.
 */
export function canRequestTeacherReschedule(session) {
  return (
    session.status === "scheduled" &&
    !isSessionBookingInactive(session) &&
    isBeforeSessionEnd(session) &&
    !hasPendingRescheduleRequest(session) &&
    isSessionPaid(session) &&
    isIndividualPackageSession(session)
  );
}

const TEACHER_MISSED_STATUS = {
  teacher_absent: "missed_teacher",
  student_no_show: "missed_student",
  no_paid_attendee: "missed_unpaid",
};

/**
 * شارة الصف في جدول المعلم (مفتاح TEACHER_DISPLAY_STATUS_STYLES) — من display_status الذي يُفلتر
 * به السيرفر، مع ما يخص المعلم: هل طلب تغيير الموعد بانتظار رده هو، هل دفع الطالب، ولماذا لم تُعقد.
 */
export function teacherSessionDisplayStatus(session) {
  const status = session.display_status ?? "upcoming";
  if (status === "upcoming" && !isSessionPaid(session))
    return "awaiting_payment";
  if (status === "reschedule_pending") {
    return session.pending_reschedule_request?.awaiting_my_response
      ? "reschedule_awaiting_you"
      : "reschedule_pending";
  }
  if (status === "missed")
    return TEACHER_MISSED_STATUS[session.missed_reason] ?? "missed";
  return status;
}

function hasPendingRescheduleRequest(session) {
  if (session.has_pending_reschedule_request != null) {
    return Boolean(session.has_pending_reschedule_request);
  }

  const requests =
    session.reschedule_requests ?? session.rescheduleRequests ?? [];
  return requests.some((request) => request.status === "pending");
}

function pendingRescheduleRequestCreatedAt(session) {
  if (session.pending_reschedule_request_created_at) {
    return session.pending_reschedule_request_created_at;
  }

  const requests =
    session.reschedule_requests ?? session.rescheduleRequests ?? [];
  return (
    requests.find((request) => request.status === "pending")?.created_at ?? null
  );
}

/** my-pending-actions awaiting_payment item → PendingPaymentRow shape (same as mapBookingToPackageCard) */
function mapAwaitingPayment(item) {
  return {
    id: `${item.kind}-${item.id}`,
    teacherName: item.teacher_name,
    teacherAvatar: item.teacher_avatar,
    subject: item.subject,
    packageTitle: item.title,
    price: Number(item.amount ?? 0),
    discountAmount: Number(item.discount_amount ?? 0),
    hasCoupon: Boolean(item.has_coupon),
    isCampaign: Boolean(item.is_campaign),
    isExtension: Boolean(item.is_extension),
    extension: item.extension
      ? {
          parentId: item.extension.parent_id,
          reference: item.extension.reference ?? null,
          createdAt: item.extension.created_at ?? null,
          sessionsCount: item.extension.sessions_count,
          pricePerSession: Number(item.extension.price_per_session ?? 0),
          createdByTeacher: Boolean(item.extension.created_by_teacher),
          sessions: (item.extension.sessions ?? []).map((s) => ({
            scheduledAt: s.scheduled_at,
            durationMin: s.duration_min,
          })),
        }
      : null,
    holdExpiresAt: item.hold_expires_at,
  };
}

/** my-pending-actions awaiting_confirmation item → BookingRequestRow shape (same as bookingService.getPendingRequests) */
function mapAwaitingConfirmation(item) {
  return {
    id: item.id,
    studentName: item.student_name,
    studentAvatar: item.student_avatar,
    packageTitle: item.title,
    subject: item.subject,
    requestedSlots: withSlotInstants(
      item.requested_slots ?? [],
      item.requested_starts_at,
    ),
    createdAt: item.created_at,
    deadline: item.deadline,
    isExtension: Boolean(item.is_extension),
  };
}

/** Booking/Enrollment.status → the 3-state vocabulary the invoices UI understands */
function mapPaymentStatus(status) {
  if (["confirmed", "in_progress", "completed"].includes(status)) return "paid";
  if (status === "pending_payment") return "pending";
  return "cancelled"; // cancelled, withdrawn
}

/** course_id present → training course; otherwise the owning package's own format */
function sessionCategory(session) {
  if (session.course_id) return "training";
  return session.booking?.package?.session_format ?? "individual";
}

function sessionTeacherName(session) {
  return session.teacher?.user?.name ?? null;
}

function sessionTeacherAvatar(session) {
  return session.teacher?.user?.avatar_path ?? null;
}

/**
 * الاسم المعروض لمادة باقة أو دورة — مجرّد نقطة مشتركة لسحب subject.name_ar
 * بدل ما يتكرر نفس السطر بعشرات الأماكن (كروت الباقات، الفواتير، التقارير...)؛
 * لو احتجنا لاحقاً تمييزاً إضافياً (مثلاً حسب منهج/صف) بيصير تعديل هون فقط.
 */
function subjectName(entity) {
  return entity?.subject?.name_ar ?? null;
}

/** الدورة تُصنَّف بمجالها أولاً لا بمادتها (المادة اختيارية ونادراً ما تُحدَّد) */
function courseSubjectLabel(course) {
  return course?.course_field?.name_ar ?? subjectName(course);
}

function sessionSubject(session) {
  return (
    subjectName(session.booking?.package) ??
    subjectName(session.course) ??
    session.course?.course_field?.name_ar ??
    null
  );
}

function sessionPackageTitle(session) {
  return session.booking?.package?.title ?? session.course?.title ?? null;
}

/**
 * scheduled_at يُخزَّن ويُرسَل UTC دائماً. عرضه يجب أن يكون بالمنطقة الزمنية
 * المضبوطة في حساب المستخدم (user.timezone) لا بتوقيت جهازه إن اختلفا — طالب
 * ضبط حسابه على Asia/Tokyo يجب أن يرى وقت جلسته بتوقيت طوكيو حتى لو كان متصفحه
 * على منطقة أخرى، ومعلمٌ على Asia/Riyadh يرى نفس الجلسة بتوقيت الرياض. نرجع
 * لتوقيت المتصفح فقط إن لم تُضبط منطقة الحساب بعد.
 */
function accountTimeZone() {
  return useAuthStore.getState().user?.timezone || getBrowserTimezone();
}

function zonedParts(scheduledAt, timeZone) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  })
    .formatToParts(new Date(scheduledAt))
    .reduce(
      (acc, { type, value }) =>
        type === "literal" ? acc : { ...acc, [type]: value },
      {},
    );
}

/** "H:MM"/"م" pair from an ISO datetime, in the account timezone, matching the Arabic 12-hour display used across the dashboard */
function formatSessionTime(scheduledAt, timeZone = accountTimeZone()) {
  if (!scheduledAt) return { time: null, period: null };
  const { hour, minute } = zonedParts(scheduledAt, timeZone);
  const hours24 = Number(hour);
  const period = hours24 < 12 ? "ص" : "م";
  const hours12 = ((hours24 + 11) % 12) + 1;
  const time = `${String(hours12).padStart(2, "0")}:${minute}`;
  return { time, period };
}

function formatSessionDay(scheduledAt, timeZone = accountTimeZone()) {
  if (!scheduledAt) return null;
  return new Intl.DateTimeFormat("ar", { weekday: "long", timeZone }).format(
    new Date(scheduledAt),
  );
}

function formatSessionDate(scheduledAt, timeZone = accountTimeZone()) {
  if (!scheduledAt) return null;
  return new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "long",
    timeZone,
  }).format(new Date(scheduledAt));
}

/** null once the moment has passed — countdown widgets only make sense for the future */
function computeCountdown(scheduledAt) {
  if (!scheduledAt) return null;
  const diffMs = new Date(scheduledAt) - serverNow();
  if (diffMs <= 0) return null;
  const totalMinutes = Math.floor(diffMs / 60000);
  return {
    days: Math.floor(totalMinutes / (60 * 24)),
    hours: Math.floor((totalMinutes % (60 * 24)) / 60),
    minutes: totalMinutes % 60,
  };
}

/** GET /class-sessions row → "دورتي/جلساتي" list row (dashboard widget + PackageSessionsList) */
function mapSessionListRow(session) {
  const category = sessionCategory(session);
  const { time, period } = formatSessionTime(session.scheduled_at);
  const hasPendingReschedule = hasPendingRescheduleRequest(session);
  const bookingInactive = isSessionBookingInactive(session);
  // display_status: حالة العرض من الباك اند (upcoming/reschedule_pending/attended/missed) — نفس اشتقاق
  // فلتر "جلساتي" فتطابق الشارة الفلتر دائماً؛ البقية احتياط لمسار لا يمر بـ ClassSessionResource
  const displayStatus = bookingInactive
    ? "cancelled"
    : (session.display_status ??
      (hasPendingReschedule
        ? "reschedule_pending"
        : mapSessionStatus(
            session.status,
            session.scheduled_at,
            session.duration_min,
          )));
  const isUpcoming = displayStatus === "upcoming";
  // جلسة قادمة لحجز لم يُدفع بعد — تُنشأ فور موافقة المعلم وتُحذف من القائمة إن انقضت مهلة الدفع،
  // فتظهر "بانتظار الدفع" مع موعد انتهاء المهلة بدل "قادمة" كأنها مؤكدة
  const awaitingPayment = isUpcoming && !isSessionPaid(session);
  const status = awaitingPayment ? "pending_payment" : displayStatus;
  const holdExpiresAt = awaitingPayment
    ? session.booking?.hold_expires_at
    : null;
  const holdTime = holdExpiresAt ? formatSessionTime(holdExpiresAt) : null;
  const canJoin =
    !bookingInactive &&
    canJoinSession(session, session.join_url_student ?? null);
  return {
    id: session.id,
    scheduledAt: session.scheduled_at,
    category,
    status,
    // Backend's own status enum (unmapped) — needed where "was this really
    // completed" matters, e.g. gating the student review action.
    rawStatus: session.status,
    sessionType: SESSION_TYPE_LABELS[category],
    // لازم لربط الجلسة بمعلمها عند عرض "قيّم هذا المعلم" من صفحة بروفايله العامة
    teacherId: session.teacher?.id ?? null,
    teacherName: sessionTeacherName(session),
    teacherAvatar: sessionTeacherAvatar(session),
    subject: sessionSubject(session),
    packageTitle: sessionPackageTitle(session),
    sequenceNo: session.sequence_no ?? null,
    qualityRatingPath: session.quality_rating_path ?? null,
    qualityRatedByMe: Boolean(session.quality_rated_by_me),
    day: formatSessionDay(session.scheduled_at),
    date: formatSessionDate(session.scheduled_at),
    time,
    period,
    durationMinutes: session.duration_min,
    // جلسة من تمديد الاشتراك (booking تمديد مربوط بالأصلي) — شارة في جدول جلسات الاشتراك
    isExtension: session.booking?.parent_booking_id != null,
    countdown: isUpcoming ? computeCountdown(session.scheduled_at) : null,
    // "ادفع قبل ..." — بتوقيت الحساب كموعد الجلسة نفسه
    paymentDeadline: holdTime
      ? `${formatSessionDate(holdExpiresAt)} ${holdTime.time} ${holdTime.period}`
      : null,
    joinUrl: session.join_url_student ?? null,
    joinRedirectUrl: session.join_redirect_url ?? null,
    // canJoin لقطة لحظة الجلب فقط — الزر يُحسم وقت الرسم من joinWindow بالساعة الحيّة
    // (isSessionRowJoinable) كي يظهر عند فتح نافذة الانضمام ويختفي بنهايتها بلا تحديث للصفحة.
    joinWindow: bookingInactive ? null : joinWindow(session),
    canJoin,
    canReschedule:
      !bookingInactive &&
      isUpcoming &&
      isBeforeSessionEnd(session) &&
      !hasPendingReschedule &&
      isSessionPaid(session) &&
      isIndividualPackageSession(session),
    // جلسات الدورة مشتركة بين كل المسجّلين — لا إلغاء فردي لها
    canCancel: !session.course_id && !bookingInactive && isUpcoming,
    recordingUrl: session.recording_url ?? null,
    // زر "الملفات" يظهر لكل جلسة صالحة؛ الرفع للاشتراك المدفوع فقط (نفس شرط الباك اند)
    canViewAttachments: !bookingInactive,
    canUploadAttachments: !bookingInactive && isSessionPaid(session),
    // المعلم اقترح موعداً جديداً وينتظر رد الطالب (المسار التلقائي) — زر "الرد على الطلب"
    pendingRescheduleRequest: session.pending_reschedule_request ?? null,
    awaitingMyResponse:
      !bookingInactive &&
      Boolean(session.pending_reschedule_request?.awaiting_my_response),
    // جلسة فائتة غاب عنها المعلم — زر "اقتراح موعد تعويضي" (السياسة: تعويض مجاني لغياب المعلم)
    canRequestMakeup: !bookingInactive && Boolean(session.can_request_makeup),
    hasPendingRescheduleRequest: hasPendingReschedule,
    pendingRescheduleRequestCreatedAt:
      pendingRescheduleRequestCreatedAt(session),
  };
}

/** GET /class-sessions row → dashboard "upcoming sessions" widget row */
function mapUpcomingSessionRow(session) {
  const { time, period } = formatSessionTime(session.scheduled_at);
  return {
    id: session.id,
    teacherName: sessionTeacherName(session),
    teacherAvatar: sessionTeacherAvatar(session),
    subject: sessionSubject(session),
    sessionType: SESSION_TYPE_LABELS[sessionCategory(session)],
    date: formatSessionDate(session.scheduled_at),
    day: formatSessionDay(session.scheduled_at),
    time,
    period,
    durationMinutes: session.duration_min,
    countdown: computeCountdown(session.scheduled_at),
    joinUrl: session.join_url_student ?? null,
    joinRedirectUrl: session.join_redirect_url ?? null,
    joinWindow: joinWindow(session),
  };
}

/** GET /class-sessions row → teacher dashboard "upcoming sessions" widget row (join_url_teacher, not _student) */
function mapTeacherUpcomingSessionRow(session) {
  const { time, period } = formatSessionTime(session.scheduled_at);
  return {
    id: session.id,
    subject: sessionSubject(session),
    sessionType: SESSION_TYPE_LABELS[sessionCategory(session)],
    date: formatSessionDate(session.scheduled_at),
    day: formatSessionDay(session.scheduled_at),
    time,
    period,
    durationMinutes: session.duration_min,
    countdown: computeCountdown(session.scheduled_at),
    joinUrl: session.join_url_teacher ?? null,
    joinRedirectUrl: session.join_redirect_url ?? null,
    joinWindow: joinWindow(session),
  };
}

/** GET /class-sessions row → calendar day-cell row */
function mapCalendarSessionRow(session) {
  const hasPendingReschedule = hasPendingRescheduleRequest(session);
  const status = hasPendingReschedule
    ? "reschedule_pending"
    : mapSessionStatus(
        session.status,
        session.scheduled_at,
        session.duration_min,
      );
  const { time, period } = formatSessionTime(session.scheduled_at);
  return {
    id: session.id,
    date: session.scheduled_at ? session.scheduled_at.slice(0, 10) : null,
    // Raw ISO instant (as opposed to `date`/`time`/`period` above, which are
    // already localized for display) — needed to compute real overlap
    // ranges for cross-package/course conflict checks (scheduleConflict.js).
    scheduledAt: session.scheduled_at,
    courseId: session.course_id ?? null,
    type: sessionCategory(session),
    packageTitle: sessionPackageTitle(session),
    status,
    teacherName: sessionTeacherName(session),
    teacherAvatar: sessionTeacherAvatar(session),
    subject: sessionSubject(session),
    time,
    period,
    durationMinutes: session.duration_min,
    countdown:
      status === "upcoming" ? computeCountdown(session.scheduled_at) : null,
    canReschedule:
      status === "upcoming" &&
      isBeforeSessionEnd(session) &&
      !hasPendingReschedule &&
      isSessionPaid(session) &&
      isIndividualPackageSession(session),
    joinUrl: session.join_url_student ?? null,
    joinRedirectUrl: session.join_redirect_url ?? null,
    joinWindow: joinWindow(session),
    hasPendingRescheduleRequest: hasPendingReschedule,
    pendingRescheduleRequestCreatedAt:
      pendingRescheduleRequestCreatedAt(session),
  };
}

/** Same as mapCalendarSessionRow but for the teacher's own calendar (join_url_teacher, no teacherName/Avatar — it's their own session) */
function mapTeacherCalendarSessionRow(session) {
  const hasPendingReschedule = hasPendingRescheduleRequest(session);
  const status = hasPendingReschedule
    ? "reschedule_pending"
    : mapSessionStatus(
        session.status,
        session.scheduled_at,
        session.duration_min,
      );
  const { time, period } = formatSessionTime(session.scheduled_at);
  return {
    id: session.id,
    date: session.scheduled_at ? session.scheduled_at.slice(0, 10) : null,
    scheduledAt: session.scheduled_at,
    type: sessionCategory(session),
    packageTitle: sessionPackageTitle(session),
    status,
    subject: sessionSubject(session),
    time,
    period,
    durationMinutes: session.duration_min,
    countdown:
      status === "upcoming" ? computeCountdown(session.scheduled_at) : null,
    canReschedule:
      status === "upcoming" &&
      isBeforeSessionEnd(session) &&
      !hasPendingReschedule &&
      isSessionPaid(session) &&
      isIndividualPackageSession(session),
    joinUrl: session.join_url_teacher ?? null,
    joinRedirectUrl: session.join_redirect_url ?? null,
    joinWindow: joinWindow(session),
    hasPendingRescheduleRequest: hasPendingReschedule,
    pendingRescheduleRequestCreatedAt:
      pendingRescheduleRequestCreatedAt(session),
  };
}

function joinCurricula(curricula) {
  const names = (curricula ?? []).map((c) => c.name_ar).filter(Boolean);
  return names.length ? names.join("-") : null;
}

/** GET /bookings row → "باقاتي" card/details shape (individual/group packages) */
function mapBookingToPackageCard(booking) {
  const pkg = booking.package;
  const schedules = pkg?.schedules ?? [];
  // تفاصيل الحجز (GET /bookings/{id}) ترجع تمديداته — المدفوعة منها تُضاف لرصيد الاشتراك
  const extensions = (booking.extensions ?? []).map(mapBookingExtension);
  const paidExtensions = extensions.filter((e) =>
    PAID_BOOKING_STATUSES.includes(e.status),
  );
  const total =
    (booking.sessions_total ?? 0) +
    paidExtensions.reduce((sum, e) => sum + e.sessionsTotal, 0);
  const used =
    (booking.sessions_used ?? 0) +
    paidExtensions.reduce((sum, e) => sum + e.sessionsUsed, 0);
  const remaining =
    (booking.sessions_remaining ??
      Math.max(
        (booking.sessions_total ?? 0) - (booking.sessions_used ?? 0),
        0,
      )) + paidExtensions.reduce((sum, e) => sum + e.sessionsRemaining, 0);
  const ownTotal = booking.sessions_total ?? 0;
  const isExtension = booking.parent_booking_id != null;
  // مهلة التمديد (booking_extension_window_days بعد آخر جلسة) — null = بلا مهلة بعد
  const extendableUntil = booking.extendable_until ?? null;
  // نفس شروط BookingService::assertExtendable (عدا المهلة) — الباك اند يبقى الفاحص الملزم
  const isExtendableKind =
    !isExtension &&
    pkg?.session_format === "individual" &&
    pkg?.audience !== "campaign" &&
    !pkg?.is_trial &&
    PAID_BOOKING_STATUSES.includes(booking.status) &&
    Number(booking.amount_paid ?? 0) > 0 &&
    ownTotal > 0;
  const extensionWindowExpired =
    isExtendableKind &&
    !!extendableUntil &&
    new Date(extendableUntil) < new Date();
  const hasPendingExtension = extensions.some(
    (e) =>
      e.status === "pending_teacher_confirmation" ||
      (e.status === "pending_payment" &&
        (!e.holdExpiresAt || new Date(e.holdExpiresAt) > new Date())),
  );
  return {
    id: `booking-${booking.id}`,
    bookingId: booking.id,
    packageId: pkg?.id ?? booking.package_id ?? null,
    isExtension,
    parentId: isExtension ? `booking-${booking.parent_booking_id}` : null,
    // نفس شكل تفاصيل التمديد في "مطلوب منك" — بلا مواعيد ومُنشئ (لا يرجعهما GET /bookings)
    extension: isExtension
      ? {
          parentId: booking.parent_booking_id,
          sessionsCount: ownTotal,
          pricePerSession:
            ownTotal > 0 ? Number(booking.amount_paid ?? 0) / ownTotal : 0,
          createdByTeacher: null,
          sessions: [],
        }
      : null,
    extensions,
    hasPendingExtension,
    extendableUntil,
    extensionWindowExpired,
    // سعر الجلسة الذي دُفع فعلاً (بعد الكوبون) — نفس حساب الباك اند لسعر جلسات التمديد
    pricePerSession:
      ownTotal > 0 ? Number(booking.amount_paid ?? 0) / ownTotal : 0,
    // أيام الباقة الفردية (day_of_week) لاختيار مواعيد التمديد
    schedules,
    // مدة الجلسة الفعلية (class_sessions.duration_min) — أدق من فرق أوقات الجدول لفحص أوقات التمديد
    sessionDurationMinutes:
      booking.attended_sessions?.[0]?.duration_min ?? null,
    // ساعات عمل المعلم بمنطقته — نفس شكل teacherService (fitsTeacherAvailabilityHours)، يوم بلا نوافذ = متاح طوال اليوم
    teacherAvailabilityTimes: groupAvailabilityTimes(
      booking.teacher?.availability_times,
    ),
    teacherTimezone: booking.teacher?.user?.timezone ?? "UTC",
    canExtend: isExtendableKind && !extensionWindowExpired,
    status: booking.status,
    type: pkg?.session_format ?? "individual",
    teacherName: booking.teacher?.user?.name ?? null,
    teacherAvatar: booking.teacher?.user?.avatar_path ?? null,
    teacherUserId: booking.teacher?.user?.id ?? null,
    subject: subjectName(pkg),
    packageTitle: pkg?.title ?? null,
    description: pkg?.description ?? null,
    curriculum: joinCurricula(pkg?.curricula),
    // مدة الجلسة الفعلية أولاً — جدول الباقة صار نوافذ أوقات (أو ساعة بلا نهاية) لا مدة جلسة
    durationMinutes:
      booking.attended_sessions?.[0]?.duration_min ??
      minutesBetween(schedules[0]?.start_time, schedules[0]?.end_time) ??
      60,
    totalSessions: total,
    usedSessions: used,
    remainingSessions: remaining,
    usagePercent: total > 0 ? Math.round((used / total) * 100) : 0,
    purchaseDate: formatDate(booking.created_at),
    expiryDate: booking.expires_at ? formatDate(booking.expires_at) : null,
    price: Number(booking.amount_paid ?? 0),
    discountAmount: Number(booking.discount_amount ?? 0),
    hasCoupon: booking.coupon_id != null,
    // باقة حملة مخفضة: لا كوبونات عليها (الباك يرفضها)، ولا موافقة معلم قبل الدفع
    isCampaign: pkg?.audience === "campaign",
    cancellationReason: booking.cancellation_reason ?? null,
  };
}

/** صفوف TeacherAvailabilityTime الخام → [{ dayOfWeek, slots: [{ start, end }] }] */
function groupAvailabilityTimes(rows) {
  const byDay = new Map();
  for (const row of rows ?? []) {
    if (!byDay.has(row.day_of_week)) byDay.set(row.day_of_week, []);
    byDay
      .get(row.day_of_week)
      .push({
        start: row.start_time?.slice(0, 5),
        end: row.end_time?.slice(0, 5),
      });
  }
  return [...byDay].map(([dayOfWeek, slots]) => ({ dayOfWeek, slots }));
}

/**
 * requested_slots وقت حائط بتوقيت الطالب وقت الطلب — startsAt (من requested_starts_at بنفس الترتيب)
 * هو اللحظة الفعلية، فيعرضها كل طرف بتوقيت حسابه هو (المعلم بتوقيته لا بتوقيت الطالب).
 */
function withSlotInstants(slots, startsAt) {
  return slots.map((slot, i) => ({ ...slot, startsAt: startsAt?.[i] ?? null }));
}

/**
 * حالة جلسة في صفحة الطالب عند المعلم: upcoming / live / pending_payment / reschedule_pending /
 * attended (انتهت) / missed / cancelled — نفس اشتقاق جدول الجلسات (mapSessionStatus + display_status).
 */
function teacherStudentSessionStatus(session) {
  if (["expired", "cancelled"].includes(session.booking?.status))
    return "cancelled";
  if (session.display_status === "missed") return "missed";
  if (session.display_status === "reschedule_pending")
    return "reschedule_pending";
  const status = mapSessionStatus(
    session.status,
    session.scheduled_at,
    session.duration_min,
  );
  if (status !== "upcoming") return status;
  if (!isSessionPaid(session)) return "pending_payment";
  const startMs = new Date(session.scheduled_at).getTime();
  return Number.isFinite(startMs) && startMs <= Date.now()
    ? "live"
    : "upcoming";
}

/** القادمة أولاً (الأقرب فالأبعد)، ثم الماضية (الأحدث فالأقدم) */
function sortTeacherStudentSessions(sessions) {
  const now = Date.now();
  const time = (s) => new Date(s.scheduled_at).getTime();
  const upcoming = sessions
    .filter((s) => time(s) >= now)
    .sort((a, b) => time(a) - time(b));
  const past = sessions
    .filter((s) => time(s) < now)
    .sort((a, b) => time(b) - time(a));
  return [...upcoming, ...past];
}

/** "بعد 3 أيام" / "بعد ساعتين" / "بعد 20 دقيقة" */
function relativeFromNow(date) {
  const diffMinutes = Math.round((date.getTime() - Date.now()) / 60000);
  const rtf = new Intl.RelativeTimeFormat("ar", { numeric: "auto" });
  if (diffMinutes < 60) return rtf.format(diffMinutes, "minute");
  if (diffMinutes < 24 * 60)
    return rtf.format(Math.round(diffMinutes / 60), "hour");
  return rtf.format(Math.round(diffMinutes / (24 * 60)), "day");
}

/** حالات الحجز المدفوع — نفس EXTENDABLE_STATUSES في BookingService */
const PAID_BOOKING_STATUSES = ["confirmed", "active", "completed"];

/** تمديد ضمن تفاصيل الحجز الأصلي (booking.extensions) */
function mapBookingExtension(extension) {
  return {
    id: `booking-${extension.id}`,
    status: extension.status,
    sessionsTotal: extension.sessions_total ?? 0,
    sessionsUsed: extension.sessions_used ?? 0,
    sessionsRemaining: extension.sessions_remaining ?? 0,
    price: Number(extension.amount_paid ?? 0),
    holdExpiresAt: extension.hold_expires_at ?? null,
    createdAt: extension.created_at,
    reference: extension.reference,
    cancellationReason: extension.cancellation_reason ?? null,
    // المواعيد المطلوبة (وقت حائط بتوقيت الطالب) — تُعرض قبل أن تُنشأ الجلسات بموافقة المعلم
    requestedSlots: withSlotInstants(
      extension.requested_slots?.length
        ? extension.requested_slots
        : extension.requested_date
          ? [
              {
                date: extension.requested_date,
                start_time: extension.requested_start_time,
              },
            ]
          : [],
      extension.requested_starts_at,
    ),
    // مواعيد جلسات هذا التمديد (تُنشأ بموافقة المعلم أو بإنشائه) — للعرض في سجل التمديدات
    sessions: (extension.attended_sessions ?? [])
      .map((s) => ({
        scheduledAt: s.scheduled_at,
        durationMin: s.duration_min,
      }))
      .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)),
  };
}

/**
 * GET /enrollments row → "باقاتي" card/details shape (training courses). Unlike
 * bookings, enrollments carry no sessions_used counter of their own — usage is
 * derived from the caller-supplied list of this course's own class sessions.
 */
function mapEnrollmentToPackageCard(enrollment, courseSessions = []) {
  const course = enrollment.course;
  const total = course?.total_sessions ?? 0;
  const used = courseSessions.filter((s) => s.status === "completed").length;
  return {
    id: `enrollment-${enrollment.id}`,
    status: enrollment.status,
    type: "course",
    teacherName: enrollment.teacher?.user?.name ?? null,
    teacherAvatar: enrollment.teacher?.user?.avatar_path ?? null,
    teacherUserId: enrollment.teacher?.user?.id ?? null,
    subject: courseSubjectLabel(course),
    packageTitle: course?.title ?? null,
    description: course?.description ?? null,
    curriculum: joinCurricula(course?.curricula),
    durationMinutes: course?.session_duration_min ?? null,
    totalSessions: total,
    usedSessions: used,
    remainingSessions: Math.max(total - used, 0),
    usagePercent: total > 0 ? Math.round((used / total) * 100) : 0,
    // بنفس منطق حالة الجلسة في القائمة: جلسة مرّ وقتها تُعدّ منتهية حتى لو لم تُغلق رسمياً
    endedSessions: courseSessions.filter(
      (s) =>
        mapSessionStatus(s.status, s.scheduled_at, s.duration_min) ===
        "attended",
    ).length,
    upcomingSessions: courseSessions.filter(
      (s) =>
        mapSessionStatus(s.status, s.scheduled_at, s.duration_min) ===
        "upcoming",
    ).length,
    purchaseDate: formatDate(enrollment.created_at),
    courseStartDate: course?.start_date ? formatDate(course.start_date) : null,
    courseEndDate: course?.end_date ? formatDate(course.end_date) : null,
    expiryDate: course?.end_date ? formatDate(course.end_date) : null,
    price: Number(enrollment.amount_paid ?? 0),
    discountAmount: Number(enrollment.discount_amount ?? 0),
    hasCoupon: enrollment.coupon_id != null,
  };
}

function mapBookingToInvoice(booking) {
  const pkg = booking.package;
  return {
    id: booking.reference ?? booking.id,
    recordId: booking.id,
    kind: "booking",
    issueDate: formatDate(booking.created_at),
    teacherName: booking.teacher?.user?.name ?? null,
    teacherAvatar: booking.teacher?.user?.avatar_path ?? null,
    teacherUserId: booking.teacher?.user?.id ?? null,
    subject: subjectName(pkg),
    paymentMethod: booking.is_manual ? "يدوي" : "Stripe",
    amount: Number(booking.amount_paid ?? 0),
    price: Number(booking.amount_paid ?? 0),
    packageTitle: pkg?.title ?? null,
    // التمديد فاتورة مستقلة — شارة تميّزه عن الاشتراك الأصلي بنفس الباقة
    isExtension: booking.parent_booking_id != null,
    packageType: pkg?.session_format ?? "individual",
    sessionsCount: booking.sessions_total ?? null,
    paymentStatus: mapPaymentStatus(booking.status),
  };
}

function mapEnrollmentToInvoice(enrollment) {
  const course = enrollment.course;
  return {
    id: enrollment.reference ?? enrollment.id,
    recordId: enrollment.id,
    kind: "enrollment",
    issueDate: formatDate(enrollment.created_at),
    teacherName: enrollment.teacher?.user?.name ?? null,
    teacherAvatar: enrollment.teacher?.user?.avatar_path ?? null,
    teacherUserId: enrollment.teacher?.user?.id ?? null,
    subject: subjectName(course),
    paymentMethod: enrollment.is_manual ? "يدوي" : "Stripe",
    amount: Number(enrollment.amount_paid ?? 0),
    price: Number(enrollment.amount_paid ?? 0),
    packageTitle: course?.title ?? null,
    packageType: "course",
    sessionsCount: course?.total_sessions ?? null,
    paymentStatus: mapPaymentStatus(enrollment.status),
  };
}

/** باقة الدعم لا reference لها بالباك — نفس صيغة InvoicePdfService::supportPackagePurchaseReference */
function mapSupportPurchaseToInvoice(purchase) {
  const pkg = purchase.support_package;
  return {
    id: `SP-${String(purchase.id).padStart(6, "0")}`,
    recordId: purchase.id,
    kind: "support",
    issueDate: formatDate(purchase.created_at),
    teacherName: purchase.academic_supporter?.user?.name ?? null,
    teacherAvatar: null,
    subject: pkg?.subjects?.map((s) => s.name_ar).join("، ") || null,
    paymentMethod: "Stripe",
    amount: Number(purchase.amount ?? 0),
    price: Number(purchase.amount ?? 0),
    packageTitle: pkg?.title ?? null,
    packageType: "support",
    sessionsCount: null,
    paymentStatus: mapPaymentStatus(purchase.status),
  };
}

/** Dashboard "current package" widget row — record is a raw booking or enrollment */
function mapCurrentPackage(record, sessions) {
  const isCourse = "course_id" in record;
  if (isCourse) {
    const course = record.course;
    const total = course?.total_sessions ?? 0;
    // الدورة لا رصيد جلسات يُستهلك — نسبة "تقدّم الدورة" = جلساتها المنتهية من إجماليها
    const ended = sessions.filter(
      (s) =>
        s.course_id === record.course_id &&
        mapSessionStatus(s.status, s.scheduled_at, s.duration_min) ===
          "attended",
    ).length;
    return {
      id: `enrollment-${record.id}`,
      isCourse: true,
      teacherName: record.teacher?.user?.name ?? null,
      teacherAvatar: record.teacher?.user?.avatar_path ?? null,
      subject: courseSubjectLabel(course),
      packageTitle: course?.title ?? null,
      durationMinutes: course?.session_duration_min ?? null,
      usagePercent:
        total > 0 ? Math.min(100, Math.round((ended / total) * 100)) : 0,
    };
  }
  const pkg = record.package;
  const total = record.sessions_total ?? 0;
  const used = record.sessions_used ?? 0;
  const ownSession = sessions.find((s) => s.booking_id === record.id);
  return {
    id: `booking-${record.id}`,
    teacherName: record.teacher?.user?.name ?? null,
    teacherAvatar: record.teacher?.user?.avatar_path ?? null,
    subject: subjectName(pkg),
    packageTitle: pkg?.title ?? null,
    durationMinutes: ownSession?.duration_min ?? null,
    usagePercent: total > 0 ? Math.round((used / total) * 100) : 0,
  };
}

export const dashboardService = {
  /**
   * No dedicated "student dashboard" endpoint exists on the backend (by design —
   * أ-3: no invented /dashboard/* aggregate routes) — composed client-side from
   * the student's own bookings/enrollments/class-sessions, mirroring the same
   * treatment already done for the teacher dashboard. No student-visible
   * activity-log endpoint exists, so `activities` is left empty rather than faked.
   */
  async getStudentDashboard() {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        stats: mockDashboardStats,
        upcomingSessions: mockUpcomingSessions,
        currentPackages: [mockCurrentPackage],
        pendingPayments: [],
        activities: mockActivities,
      };
    }
    const [sessionsRes, bookingsRes, enrollmentsRes] = await Promise.all([
      client.get(endpoints.classSessions.list, { params: { per_page: 200 } }),
      client.get(endpoints.bookings.list, { params: { per_page: 100 } }),
      client.get(endpoints.enrollments.list, { params: { per_page: 100 } }),
    ]);
    const sessions = sessionsRes.data.data;
    const bookings = bookingsRes.data.data;
    const enrollments = enrollmentsRes.data.data;

    const upcoming = sessions
      .filter(
        (s) =>
          mapSessionStatus(s.status, s.scheduled_at, s.duration_min) ===
          "upcoming",
      )
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at));
    // ساعات التعلّم = مجموع مدد الجلسات التي انعقدت فعلاً. لا شيء في الباك اند
    // يضبط class_sessions.status='completed'، فالاعتماد عليه وحده يُبقيها صفراً
    // أبداً — نستخدم نفس اشتقاق mapSessionStatus ('attended' = status=completed
    // أو انقضى وقت الجلسة كاملاً دون إلغاء/غياب)، وهو نفس ما يعتمده تبويب
    // "الجلسات المنتهية" في صفحة الجلسات. فتُحدَّث الساعات تلقائياً بعد كل جلسة.
    const completedMinutes = sessions
      .filter(
        (s) =>
          mapSessionStatus(s.status, s.scheduled_at, s.duration_min) ===
          "attended",
      )
      .reduce((sum, s) => sum + (s.duration_min ?? 0), 0);

    const records = [...bookings, ...enrollments];
    const paidCount = records.filter(
      (r) => mapPaymentStatus(r.status) === "paid",
    ).length;
    // التمديد يُعرض تحت اشتراكه الأصلي لا كباقة مستقلة (يبقى في "بانتظار الدفع" أدناه)
    const subscriptions = records.filter((r) => r.parent_booking_id == null);
    // كل اشتراك مدفوع لم يكتمل بعد (حجز confirmed/active، دورة confirmed/in_progress) — الأحدث أولاً،
    // يتنقل الطالب بينها في بطاقة "الباقات". الحجز يصير completed باستهلاك كل جلساته (syncBookingUsage)
    const current = subscriptions
      .filter((r) => ["confirmed", "active", "in_progress"].includes(r.status))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return {
      stats: {
        totalPaid: paidCount,
        totalPackages: subscriptions.length,
        learningHours: Math.round((completedMinutes / 60) * 10) / 10,
        upcomingSessionsCount: upcoming.length,
      },
      upcomingSessions: upcoming.slice(0, 5).map(mapUpcomingSessionRow),
      currentPackages: current.map((record) =>
        mapCurrentPackage(record, sessions),
      ),
      // طلبات وافق عليها المعلم (أو تسجيلات دورات) ولم تُدفع بعد — تُعرض بارزة أعلى اللوحة كي لا ينساها الطالب
      pendingPayments: [
        ...bookings
          .filter((b) => b.status === "pending_payment")
          .map(mapBookingToPackageCard),
        ...enrollments
          .filter((e) => e.status === "pending_payment")
          .map((e) => mapEnrollmentToPackageCard(e)),
      ],
      activities: [],
    };
  },

  /**
   * No dedicated "teacher dashboard" endpoint exists on the backend (by design —
   * see أ-3: no invented /dashboard/teacher/* routes). Composed client-side from
   * the real resources, plus GET /teachers/{id} which now returns a computed
   * `stats` block (rating_avg, reviews_count, teaching_hours, total_students).
   */
  async getTeacherDashboard() {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        stats: mockTeacherStats,
        upcomingSessions: mockTeacherUpcomingSessions,
        activePackages: mockTeacherActivePackages,
      };
    }
    const teacherId = useAuthStore.getState().user?.teacher?.id;
    const [sessionsRes, packagesRes, teacherRes] = await Promise.all([
      client.get(endpoints.classSessions.list, {
        params: { status: "scheduled", per_page: 5 },
      }),
      client.get(endpoints.packages.list),
      teacherId
        ? client.get(endpoints.teachers.detail(teacherId))
        : Promise.resolve(null),
    ]);
    const packages = packagesRes.data.data;
    const activePackages = packages.filter((p) => p.status === "active");
    const teacherStats = teacherRes?.data.data.stats;

    return {
      stats: {
        averageRating: teacherStats?.rating_avg ?? null,
        teachingHours: teacherStats?.teaching_hours ?? null,
        activePackagesCount: activePackages.length,
        totalStudents: teacherStats?.total_students ?? null,
      },
      upcomingSessions: sessionsRes.data.data.map(mapTeacherUpcomingSessionRow),
      activePackages: activePackages.map((p) => ({
        id: p.id,
        packageTitle: p.title,
        sessionType: p.session_format,
        subject: p.subject,
        curriculum:
          (p.curricula ?? []).map((c) => c.name_ar).join("، ") || null,
        sessionsCount: p.sessions_count,
      })),
    };
  },

  async getTeacherPackagesList() {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        stats: mockTeacherPackageStats,
        packages: mockTeacherPackagesList,
      };
    }
    const { data } = await client.get(endpoints.packages.list);
    const packages = data.data;

    return {
      stats: {
        sessionsCount: null,
        pendingReview: packages.filter((p) => p.status === "pending_approval")
          .length,
        activePackagesCount: packages.filter((p) => p.status === "active")
          .length,
        totalPackages: packages.length,
      },
      packages,
    };
  },

  async createTeacherPackage(payload) {
    if (config.useMocks) {
      await mockDelay(500);
      return createMockTeacherPackage(payload);
    }
    const { data } = await client.post(endpoints.packages.create, payload);
    return data;
  },

  /** سقف الباقات الحرة للمعلم وما استهلكه — { limit, used, remaining } (PackageService::flexibleQuota) */
  async getFlexibleQuota() {
    if (config.useMocks) {
      await mockDelay(200);
      return { limit: 1, used: 0, remaining: 1 };
    }
    const { data } = await client.get(endpoints.packages.flexibleQuota);
    return data.data;
  },

  /** جلب باقة واحدة كاملة (بما فيها curricula/stages/schedules) — للتعديل أو العرض التفصيلي */
  async getTeacherPackage(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return mockTeacherPackagesList.find((p) => p.id === Number(id)) ?? null;
    }
    const { data } = await client.get(endpoints.packages.detail(id));
    return data.data;
  },

  async updateTeacherPackage(id, payload) {
    if (config.useMocks) {
      await mockDelay(500);
      return updateMockTeacherPackage(id, payload);
    }
    const { data } = await client.put(endpoints.packages.update(id), payload);
    return data;
  },

  /** يضبط كل الباقات الفردية على أوقات توفّر الملف الشخصي دفعة واحدة — يُرجع { updated, message } */
  async applyAvailabilityToAllPackages() {
    if (config.useMocks) {
      await mockDelay(500);
      return { updated: 0, message: "" };
    }
    const { data } = await client.post(endpoints.packages.applyAvailability);
    return { updated: data.data.updated, message: data.message };
  },

  /** أوقات باقة فردية معتمدة فقط (PUT /packages/{id}/schedules) — الحجوزات السابقة لا تتأثر */
  async updateTeacherPackageSchedules(id, schedules) {
    if (config.useMocks) {
      await mockDelay(500);
      return updateMockTeacherPackage(id, { schedules });
    }
    const { data } = await client.put(endpoints.packages.updateSchedules(id), {
      schedules,
    });
    return data;
  },

  /**
   * باقة معتمدة (PUT /packages/{id}/details): العنوان/الوصف/عدد الجلسات فوراً، والسعر الجديد
   * يُحفظ كـ pending_teacher_price بانتظار موافقة الإدارة — يُرجع { data, message }
   */
  async updateApprovedTeacherPackage(id, payload) {
    if (config.useMocks) {
      await mockDelay(500);
      return updateMockTeacherPackage(id, payload);
    }
    const { data } = await client.put(
      endpoints.packages.updateDetails(id),
      payload,
    );
    return data;
  },

  /** حذف ناعم — الباك يرفضه لباقة عليها أي حجز (can_delete=false) */
  async deleteTeacherPackage(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return null;
    }
    const { data } = await client.delete(endpoints.packages.delete(id));
    return data;
  },

  /** draft → pending_approval — a deliberate separate call from creation (see ب-4) */
  async submitTeacherPackage(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return submitMockTeacherPackage(id);
    }
    const { data } = await client.post(endpoints.packages.submit(id));
    return data;
  },

  async getTeacherCoursesList() {
    if (config.useMocks) {
      await mockDelay(300);
      return mockTeacherCoursesList;
    }
    const { data } = await client.get(endpoints.courses.list);
    return data.data;
  },

  async createTeacherCourse(payload) {
    if (config.useMocks) {
      await mockDelay(500);
      return createMockTeacherCourse(payload);
    }
    const { data } = await client.post(endpoints.courses.create, payload);
    return data;
  },

  async submitTeacherCourse(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return submitMockTeacherCourse(id);
    }
    const { data } = await client.post(endpoints.courses.submit(id));
    return data;
  },

  /** GET /courses/{id} للمركز — TeacherCourseResource مع الجدول والمناهج ومجال الدورة */
  async getTeacherCourse(id) {
    const { data } = await client.get(endpoints.courses.detail(id));
    return data.data;
  },

  /** مشتركو دورة بعينها لدى المركز — GET /enrollments?course_id */
  async getTeacherCourseEnrollments(courseId) {
    const { data } = await client.get(endpoints.enrollments.list, {
      params: { course_id: courseId, per_page: 100 },
    });
    return data.data;
  },

  /** المركز يوقف دورته — الباك اند يرفض (422) إن وُجد طالب مشترك أو بانتظار الدفع */
  async disableTeacherCourse(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return null;
    }
    const { data } = await client.post(endpoints.courses.disable(id));
    return data;
  },

  /**
   * جدول "الجلسات" لدى المعلم — الفلترة (حالة العرض، اليوم، البحث بالعنوان) والترقيم على السيرفر،
   * بدل جلب أول 300 جلسة وفلترتها محلياً (كانت الأقدم منها تضيع بصمت). { data, meta }
   */
  async getTeacherSessions({
    page = 1,
    perPage = 10,
    status,
    sort = "asc",
    date,
    search,
  } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        data: mockTeacherSessions,
        meta: {
          current_page: 1,
          last_page: 1,
          total: mockTeacherSessions.length,
        },
      };
    }
    // اليوم المختار بتوقيت المتصفح (نفس توقيت عرض المواعيد في الجدول)
    const dayRange = date
      ? {
          from: new Date(`${date}T00:00:00`).toISOString(),
          to: new Date(`${date}T23:59:59`).toISOString(),
        }
      : {};
    const { data } = await client.get(endpoints.classSessions.list, {
      params: {
        page,
        per_page: perPage,
        sort,
        ...(status ? { status } : {}),
        ...(search ? { search } : {}),
        ...dayRange,
      },
    });
    return { data: data.data, meta: data.meta };
  },

  async getTeacherSessionDetails(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return mockTeacherSessions.find((s) => s.id === Number(id)) ?? null;
    }
    const { data } = await client.get(endpoints.classSessions.detail(id));
    return data.data;
  },

  /**
   * No dedicated "my students" endpoint exists (by design — أ-3). Derived
   * client-side as the distinct set of students across the teacher's own
   * bookings (individual/group packages) and enrollments (courses).
   */
  async getTeacherStudents() {
    if (config.useMocks) {
      await mockDelay(300);
      return { stats: mockTeacherStudentStats, students: mockTeacherStudents };
    }
    const [bookingsRes, enrollmentsRes, sessionsRes] = await Promise.all([
      client.get(endpoints.bookings.list, { params: { per_page: 100 } }),
      client.get(endpoints.enrollments.list, { params: { per_page: 100 } }),
      // أقرب جلسة قادمة لكل طالب — sort=asc يجعل أول ظهور لهذا الطالب عبر كل
      // الجلسات هو الأقرب زمنياً دائماً، فتُستخدَم كـ "next session" لسطره.
      client.get(endpoints.classSessions.list, {
        params: { status: "scheduled", sort: "asc", per_page: 100 },
      }),
    ]);
    const bookingRecords = bookingsRes.data.data;
    const enrollmentRecords = enrollmentsRes.data.data;
    const sessions = sessionsRes.data.data;

    const nextSessionByStudentId = new Map();
    sessions.forEach((session) => {
      (session.attendees ?? []).forEach((attendee) => {
        if (!nextSessionByStudentId.has(attendee.student_id)) {
          nextSessionByStudentId.set(attendee.student_id, session);
        }
      });
    });

    const byStudentId = new Map();
    const registerRecord = (record, isCourse) => {
      // زر "مراسلة" فقط لمن له علاقة مؤكدة (المحادثة تُفتح عند التأكيد) — أي سجل مؤكد للطالب يكفي
      const confirmedUserId = hasConfirmedRelation(record.status)
        ? (record.student?.user?.id ?? null)
        : null;
      if (byStudentId.has(record.student_id)) {
        const existing = byStudentId.get(record.student_id);
        if (!existing.userId && confirmedUserId)
          existing.userId = confirmedUserId;
        return;
      }
      const nextSession = nextSessionByStudentId.get(record.student_id);
      const nextScheduled = nextSession?.scheduled_at
        ? new Date(nextSession.scheduled_at)
        : null;
      byStudentId.set(record.student_id, {
        id: record.student_id,
        studentName: record.student?.user?.name ?? null,
        userId: confirmedUserId,
        packageTitle: isCourse
          ? (record.course?.title ?? null)
          : (record.package?.title ?? null),
        subject: subjectName(isCourse ? record.course : record.package),
        type: isCourse ? "training" : (record.package?.session_format ?? null),
        nextSessionDay: nextScheduled
          ? new Intl.DateTimeFormat("ar", { weekday: "long" }).format(
              nextScheduled,
            )
          : null,
        nextSessionDate: nextScheduled
          ? new Intl.DateTimeFormat("ar", {
              day: "numeric",
              month: "long",
            }).format(nextScheduled)
          : null,
        time: nextScheduled
          ? new Intl.DateTimeFormat("ar", {
              hour: "numeric",
              minute: "2-digit",
            }).format(nextScheduled)
          : null,
      });
    };
    bookingRecords.forEach((record) => registerRecord(record, false));
    enrollmentRecords.forEach((record) => registerRecord(record, true));

    const students = [...byStudentId.values()];
    return {
      stats: {
        total: students.length,
        individual: students.filter((s) => s.type === "individual").length,
        group: students.filter((s) => s.type === "group").length,
        training: students.filter((s) => s.type === "training").length,
      },
      students,
    };
  },

  /**
   * Composed from GET /students/{id} (profile) + the teacher's own bookings/
   * enrollments/class-sessions filtered by ?student_id= (all scoped to the
   * teacher via visibleTo already — the filter just narrows to this student).
   * A student can have several packages/courses with the same teacher; this
   * picks the most recent booking/enrollment as "the" package shown in the
   * header, matching the single-package-per-row shape the details page
   * expects. No true subject taxonomy is available on booking/enrollment
   * records, so the package/course title stands in for it.
   */
  async getTeacherStudentDetails(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return mockTeacherStudents.find((s) => s.id === Number(id)) ?? null;
    }
    const [studentRes, bookingsRes, enrollmentsRes, sessionsRes] =
      await Promise.all([
        client.get(endpoints.students.detail(id)),
        // بلا per_page كانت تُجلب أول 20 فقط — طالب كثير الحجوزات تضيع اشتراكاته القديمة
        client.get(endpoints.bookings.list, {
          params: { student_id: id, per_page: 100 },
        }),
        client.get(endpoints.enrollments.list, {
          params: { student_id: id, per_page: 100 },
        }),
        client.get(endpoints.classSessions.list, {
          params: { student_id: id, per_page: 100 },
        }),
      ]);

    const student = studentRes.data.data;
    const bookings = bookingsRes.data.data;
    const enrollments = enrollmentsRes.data.data;
    const sessions = sessionsRes.data.data;

    // الاشتراكات الفعلية فقط: مدفوعة، والتمديد ليس اشتراكاً جديداً (رصيده يُحسب أدناه). بلا أي
    // مدفوع (طالب لم يدفع بعد) نعرض آخر طلباته كي لا تبقى الصفحة فارغة
    const isPaidEnrollment = (e) =>
      ["confirmed", "in_progress", "completed"].includes(e.status);
    const byNewest = (a, b) =>
      new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0);
    const paidRecords = [
      ...bookings.filter(
        (b) =>
          b.parent_booking_id == null &&
          PAID_BOOKING_STATUSES.includes(b.status),
      ),
      ...enrollments.filter(isPaidEnrollment),
    ].sort(byNewest);
    const records = paidRecords.length
      ? paidRecords
      : [
          ...bookings.filter((b) => b.parent_booking_id == null),
          ...enrollments,
        ].sort(byNewest);
    const latest = records[0] ?? null;
    const earliest = records[records.length - 1] ?? null;
    const isCourse = latest != null && "course_id" in latest;
    const recordTitle = (r) => r.package?.title ?? r.course?.title ?? null;

    // منتهية بوقتها كباقي المنصة (mapSessionStatus 'attended') — status=completed وحدها لا تُضبط إلا بإغلاق يدوي
    const completedSessions = sessions.filter(
      (s) =>
        mapSessionStatus(s.status, s.scheduled_at, s.duration_min) ===
        "attended",
    ).length;
    // رصيد الاشتراكات المدفوعة وتمديداتها المدفوعة فقط — لا المنتهي/الملغى/بانتظار الدفع
    const remainingSessions = bookings
      .filter((b) => PAID_BOOKING_STATUSES.includes(b.status))
      .reduce((sum, b) => sum + (b.sessions_remaining ?? 0), 0);

    // اشتراكات فردية مدفوعة يستطيع المعلم تمديدها لطالبه — نفس شروط BookingService::assertExtendable
    // (المهلة يفحصها الباك اند). التمديد المعلَّق (بانتظار المعلم/الدفع) يمنع تمديداً جديداً.
    const paidExtensions = (list) =>
      list.filter((e) => PAID_BOOKING_STATUSES.includes(e.status));
    const isPendingExtension = (b) =>
      b.status === "pending_teacher_confirmation" ||
      (b.status === "pending_payment" &&
        (!b.hold_expires_at || new Date(b.hold_expires_at) > new Date()));
    const extendableSubscriptions = bookings
      .filter(
        (b) =>
          b.parent_booking_id == null &&
          b.package?.session_format === "individual" &&
          b.package?.audience !== "campaign" &&
          !b.package?.is_trial &&
          PAID_BOOKING_STATUSES.includes(b.status) &&
          Number(b.amount_paid ?? 0) > 0 &&
          (b.sessions_total ?? 0) > 0,
      )
      .map((b) => {
        const extensions = bookings.filter((e) => e.parent_booking_id === b.id);
        return {
          bookingId: b.id,
          studentId: b.student_id,
          // لتنبيه المعلم: يختار المواعيد بتوقيته، والطالب يراها بتوقيته هو
          studentTimezone: student.timezone ?? null,
          packageId: b.package_id,
          packageTitle: b.package?.title ?? null,
          sessionsTotal: b.sessions_total,
          // جلسات الاشتراك مع تمديداته المدفوعة — "جلسة واحدة · تمديد واحد" كانت تُفهم جلسة واحدة فقط
          totalSessions:
            b.sessions_total +
            paidExtensions(extensions).reduce(
              (sum, e) => sum + (e.sessions_total ?? 0),
              0,
            ),
          pricePerSession: Number(b.amount_paid ?? 0) / b.sessions_total,
          extensionsCount: paidExtensions(extensions).length,
          pendingExtension: extensions.find(isPendingExtension) ?? null,
        };
      });

    return {
      id: student.id,
      studentName: student.name,
      // المادة نفسها لا اسم الباقة — اسم الباقة احتياط فقط
      subject:
        subjectName(latest?.package) ??
        subjectName(latest?.course) ??
        latest?.course?.course_field?.name_ar ??
        (latest ? recordTitle(latest) : null),
      type: isCourse ? "training" : (latest?.package?.session_format ?? null),
      level: student.stage ?? null,
      // رموز خام (bachelor/beginner) — تُترجم في الصفحة
      academicLevel: student.academic_level ?? null,
      trainingLevel: student.level ?? null,
      // أول اشتراك مدفوع مع هذا المعلم (تاريخ الدفع إن وُجد)
      joinDate: earliest
        ? formatDate(earliest.confirmed_at ?? earliest.created_at)
        : null,
      // كل اشتراكات الطالب لا أحدثها فقط
      packageTitle:
        [...new Set(records.map(recordTitle).filter(Boolean))].join("، ") ||
        null,
      packagesCount: new Set(records.map(recordTitle).filter(Boolean)).size,
      completedSessions,
      remainingSessions,
      extendableSubscriptions,
      sessions: sortTeacherStudentSessions(sessions).map((session) => {
        const scheduled = session.scheduled_at
          ? new Date(session.scheduled_at)
          : null;
        // بتوقيت حساب المعلم كباقي جداول المنصة (لا توقيت الجهاز)
        const timeZone = accountTimeZone();
        return {
          id: session.id,
          studentName: student.name,
          studentAvatar: student.avatar_path,
          subject:
            session.booking?.package?.title ?? session.course?.title ?? null,
          time: scheduled
            ? new Intl.DateTimeFormat("ar", {
                hour: "numeric",
                minute: "2-digit",
                timeZone,
              }).format(scheduled)
            : null,
          duration: session.duration_min,
          day: scheduled
            ? new Intl.DateTimeFormat("ar", {
                weekday: "long",
                timeZone,
              }).format(scheduled)
            : null,
          date: scheduled
            ? new Intl.DateTimeFormat("ar", {
                day: "numeric",
                month: "long",
                timeZone,
              }).format(scheduled)
            : null,
          status: teacherStudentSessionStatus(session),
          // "بعد 3 أيام" / "بعد ساعتين" — للقادمة فقط
          startsIn:
            scheduled && scheduled > new Date()
              ? relativeFromNow(scheduled)
              : null,
          isExtension: session.booking?.parent_booking_id != null,
        };
      }),
    };
  },

  /** Every class session the student attends, mapped into calendar day-cell rows */
  async getCalendarSessions() {
    if (config.useMocks) {
      await mockDelay(300);
      return mockCalendarSessions;
    }
    const { data } = await client.get(endpoints.classSessions.list, {
      params: { per_page: 300 },
    });
    return data.data.map(mapCalendarSessionRow);
  },

  /**
   * Same shape as getCalendarSessions, from the teacher's own side — GET /class-sessions
   * is already scoped server-side to teacher_id (ClassSession::scopeVisibleTo), only the
   * join link differs (join_url_teacher, not _student).
   */
  async getTeacherCalendarSessions() {
    if (config.useMocks) {
      await mockDelay(300);
      return mockCalendarSessions;
    }
    const { data } = await client.get(endpoints.classSessions.list, {
      params: { per_page: 300 },
    });
    return data.data.map(mapTeacherCalendarSessionRow);
  },

  /** Every class session the student attends, mapped into the flat "الجلسات" list */
  async getSessions(params = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      const page = Number(params.page ?? 1);
      const perPage = Number(params.per_page ?? 10);
      const sorted = [...mockAllSessions];
      const startIndex = (page - 1) * perPage;
      return {
        data: sorted.slice(startIndex, startIndex + perPage),
        meta: {
          current_page: page,
          per_page: perPage,
          total: sorted.length,
          last_page: Math.max(1, Math.ceil(sorted.length / perPage)),
        },
      };
    }
    const { data } = await client.get(endpoints.classSessions.list, {
      params: {
        page: params.page ?? 1,
        per_page: params.per_page ?? 10,
        // الأقرب موعداً أولاً — الافتراضي في الـ API نفسه عكسي (الأحدث تاريخاً
        // أولاً) لأنه المسار العام المشترك مع نقاط استدعاء أخرى، فيُطلَب هنا صراحة.
        sort: params.sort ?? "asc",
        ...(params.status ? { status: params.status } : {}),
        ...(params.category ? { category: params.category } : {}),
      },
    });
    return {
      data: data.data.map(mapSessionListRow),
      meta: data.meta,
    };
  },

  /**
   * No dedicated Payment-listing endpoint exists — every booking/enrollment
   * already snapshots its own amount_paid/status/is_manual, which is everything
   * an "invoice" row needs, so this composes from those two resources instead.
   */
  async getInvoices() {
    if (config.useMocks) {
      await mockDelay(300);
      return mockInvoices;
    }
    const [bookingsRes, enrollmentsRes, supportRes] = await Promise.all([
      client.get(endpoints.bookings.list, { params: { per_page: 100 } }),
      client.get(endpoints.enrollments.list, { params: { per_page: 100 } }),
      client.get(endpoints.supportPackagePurchases.list, {
        params: { per_page: 100 },
      }),
    ]);
    const mappers = {
      booking: mapBookingToInvoice,
      enrollment: mapEnrollmentToInvoice,
      support: mapSupportPurchaseToInvoice,
    };
    const records = [
      ...bookingsRes.data.data.map((r) => ({ kind: "booking", record: r })),
      ...enrollmentsRes.data.data.map((r) => ({
        kind: "enrollment",
        record: r,
      })),
      ...supportRes.data.data.map((r) => ({ kind: "support", record: r })),
    ].sort(
      (a, b) => new Date(b.record.created_at) - new Date(a.record.created_at),
    );

    return records.map(({ kind, record }) => mappers[kind](record));
  },

  /**
   * "باقاتي" — the student's individual/group package bookings plus course
   * enrollments, unified into one list. Course usage is derived from the
   * student's own class-sessions (fetched once, grouped by course_id) rather
   * than one request per enrollment.
   */
  async getPackagesList() {
    if (config.useMocks) {
      await mockDelay(300);
      return mockPackagesList;
    }
    const [bookingsRes, enrollmentsRes, sessionsRes] = await Promise.all([
      client.get(endpoints.bookings.list, { params: { per_page: 100 } }),
      client.get(endpoints.enrollments.list, { params: { per_page: 100 } }),
      client.get(endpoints.classSessions.list, { params: { per_page: 300 } }),
    ]);
    const sessions = sessionsRes.data.data;
    const records = [
      ...bookingsRes.data.data.map((r) => ({ kind: "booking", record: r })),
      ...enrollmentsRes.data.data.map((r) => ({
        kind: "enrollment",
        record: r,
      })),
    ]
      .filter(({ kind, record }) => isLiveSubscriptionRecord(kind, record))
      // التمديد يُعرض داخل صفحة اشتراكه الأصلي
      .filter(({ record }) => record.parent_booking_id == null)
      .sort(
        (a, b) => new Date(b.record.created_at) - new Date(a.record.created_at),
      );

    return records.map(({ kind, record }) =>
      kind === "booking"
        ? mapBookingToPackageCard(record)
        : mapEnrollmentToPackageCard(
            record,
            sessions.filter((s) => s.course_id === record.course_id),
          ),
    );
  },

  /** `id` is "booking-{id}" or "enrollment-{id}" — see mapBookingToPackageCard/mapEnrollmentToPackageCard */
  async getPackageDetails(id) {
    if (config.useMocks) {
      await mockDelay(300);
      const pkg = mockPackagesList.find((p) => p.id === Number(id));
      return {
        package: pkg ?? null,
        sessions: mockPackageSessions[Number(id)] ?? [],
      };
    }
    const [kind, rawId] = String(id).split("-");

    if (kind === "booking") {
      const { data } = await client.get(endpoints.bookings.detail(rawId));
      const booking = data.data;
      // GET /bookings/{id} لا يُحمّل علاقة booking على كل جلسة ضمن attended_sessions
      // (كل هذه الجلسات تخص هذا الحجز نفسه أصلاً، فلا داعٍ لتكرارها من الباك اند) —
      // لكن mapSessionListRow يعتمد على session.booking.status لتحديد isSessionPaid()
      // (تُخفي زر "طلب تغيير الموعد" لحجز pending_payment). بلا هذا الإسناد يكون
      // session.booking undefined دائماً هنا، فتُعامَل كل جلسة كأنها مدفوعة زوراً
      // بصرف النظر عن حالة الحجز الفعلية.
      const sessions = (booking.attended_sessions ?? []).map((session) => ({
        ...session,
        booking: session.booking ?? booking,
      }));
      // جلسات التمديدات القائمة تُعرض مع جلسات الاشتراك الأصلي — كل جلسة بحالة حجز تمديدها
      (booking.extensions ?? [])
        .filter(
          (extension) => !["expired", "cancelled"].includes(extension.status),
        )
        .forEach((extension) => {
          (extension.attended_sessions ?? []).forEach((session) => {
            sessions.push({
              ...session,
              booking: { ...extension, package: booking.package },
            });
          });
        });
      sessions.sort(
        (a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at),
      );
      return {
        package: mapBookingToPackageCard(booking),
        sessions: sessions.map(mapSessionListRow),
      };
    }

    if (kind === "enrollment") {
      const { data } = await client.get(endpoints.enrollments.detail(rawId));
      const enrollment = data.data;
      const sessionsRes = await client.get(endpoints.classSessions.list, {
        params: { course_id: enrollment.course_id, per_page: 300 },
      });
      const courseSessions = sessionsRes.data.data;
      return {
        package: mapEnrollmentToPackageCard(enrollment, courseSessions),
        sessions: courseSessions.map(mapSessionListRow),
      };
    }

    return { package: null, sessions: [] };
  },
};
