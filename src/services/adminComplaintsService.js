import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import {
  filterMockComplaints,
  findMockComplaint,
  updateMockComplaint,
  filterMockRescheduleRequests,
  findMockRescheduleRequest,
  updateMockRescheduleRequest,
} from '@/mocks/adminComplaints.mock';

function mapRescheduleRequest(request) {
  const attendees = request.session?.attendees ?? [];
  const attendeeCount = attendees.length;
  const firstAttendeeName = attendees[0]?.student?.user?.name ?? null;
  const teacherName =
    request.teacherName ??
    request.teacher_name ??
    request.session?.teacher?.user?.name ??
    (request.requester_role === 'teacher' ? request.requester?.name : null) ??
    '';

  const studentName =
    request.studentName ??
    request.student_name ??
    (request.requester_role === 'student'
      ? request.requester?.name ?? request.booking?.student?.user?.name ?? firstAttendeeName
      : request.booking?.student?.user?.name ?? (attendeeCount > 1 ? `مجموعة (${attendeeCount} طلاب)` : firstAttendeeName)) ??
    '';

  const requesterRole = request.requesterRole ?? request.requester_role ?? null;

  return {
    ...request,
    teacherName,
    studentName,
    requesterRole,
    requesterName:
      request.requesterName ??
      request.requester_name ??
      request.requester?.name ??
      (requesterRole === 'teacher' ? teacherName : requesterRole === 'student' ? studentName : null),
    originalScheduledAt:
      request.originalScheduledAt ?? request.original_scheduled_at ?? request.currentScheduledAt ?? request.current_scheduled_at ?? null,
    proposedScheduledAt: request.proposedScheduledAt ?? request.proposed_scheduled_at ?? null,
    alternativeScheduledAt:
      request.alternativeScheduledAt ?? request.alternative_scheduled_at ?? request.adminAlternativeAt ?? request.admin_alternative_at ?? null,
    // الوقت هنا يعني جدول الطالب هو تحديداً (بصرف النظر عمّن أرسل الطلب فعلياً) —
    // يُستخدَم لعرض كل تواريخ هذا الطلب بتوقيت الطالب لا بتوقيت متصفح من يشاهد
    // الجدول (كان هذا الخطأ سابقاً: يظهر بتوقيت الأدمن المحلي).
    studentTimezone: request.studentTimezone ?? request.student_timezone ?? null,
    hoursBeforeSession: request.hoursBeforeSession ?? request.hours_before_session ?? null,
    createdAt: request.createdAt ?? request.created_at ?? null,
    rejectionReason: request.rejectionReason ?? request.rejection_reason ?? null,
    reviewedAt: request.reviewedAt ?? request.reviewed_at ?? null,
    slaDueAt: request.slaDueAt ?? request.sla_due_at ?? null,
  };
}

const COMPLAINT_CATEGORY_LABELS = {
  session_quality: 'جودة الجلسة',
  teacher_no_show: 'عدم حضور المعلم',
  technical_issue: 'مشكلة تقنية',
  payment_issue: 'مشكلة في الدفع',
  schedule_issue: 'مشكلة في الموعد/الجدول',
  other: 'أخرى',
  chat_report: 'إبلاغ من المحادثة',
  // فئات رسالة الزائر غير المسجَّل (ContactPage.jsx GuestComplaintForm)
  general_inquiry: 'استشارة',
  login_issue: 'مشكلة في تسجيل الدخول',
  registration_issue: 'مشكلة في إنشاء حساب',
  partnership: 'شراكة أو تعاون',
};

/**
 * نموذج "تواصل معنا" العام (ContactPage.jsx) لا يملك أعمدة name/email مستقلة
 * على Complaint، فيُدرجهما كترويسة ثابتة أعلى description قبل الرسالة الفعلية
 * (بالضبط: "الاسم الكامل: X\nالبريد الالكتروني: Y\n\n{الرسالة}"). عرض description
 * الخام في جدول مضغوط يُظهر هذه الترويسة قبل الرسالة الفعلية فيبتلعها القص —
 * هذا يفصلهما كي يظهر نص الشكوى الحقيقي مباشرة، مع إبقاء اسم/بريد المُرسِل
 * متاحَين في نافذة التفاصيل. شكاوى الطالب المباشرة (لا ترويسة) تمر دون تغيير.
 */
const CONTACT_FORM_PREFIX_PATTERN = /^الاسم الكامل:\s*([\s\S]*?)\nالبريد الالكتروني:\s*([\s\S]*?)\n\n([\s\S]*)$/;

function parseComplaintDescription(description) {
  if (!description) return { senderName: null, senderEmail: null, message: '' };

  const match = description.match(CONTACT_FORM_PREFIX_PATTERN);
  if (!match) return { senderName: null, senderEmail: null, message: description };

  const [, senderName, senderEmail, message] = match;
  return { senderName: senderName.trim(), senderEmail: senderEmail.trim(), message: message.trim() };
}

/**
 * الشكوى قد تُقدَّم من طالب أو معلم (مثلاً عبر نموذج "تواصل معنا" العام)، وقد
 * لا ترتبط بأي حجز/جلسة إطلاقاً (شكوى عامة بلا subject_id) — فكل حقل هنا له
 * سلسلة fallback بدل قيمة فارغة تكسر عرض الجدول.
 */
function mapComplaint(complaint) {
  const bookingPackage = complaint.booking?.package ?? complaint.session?.booking?.package;
  const { senderName, senderEmail, message } = parseComplaintDescription(complaint.description);

  return {
    ...complaint,
    // الداعم المستقل يبلّغ بلا student/teacher — اسمه من filer (filed_by_user_id)
    studentName: complaint.student?.user?.name ?? (complaint.teacher ? null : complaint.filer?.name ?? null),
    teacherName: complaint.teacher?.user?.name ?? complaint.booking?.teacher?.user?.name ?? complaint.session?.teacher?.user?.name ?? null,
    // زائر غير مسجَّل أرسل من "تواصل معنا" بلا أي حساب — هويته الوحيدة رقم هاتفه
    guestPhone: complaint.guest_phone ?? complaint.guestPhone ?? null,
    subjectName: bookingPackage?.subject?.name_ar ?? COMPLAINT_CATEGORY_LABELS[complaint.category] ?? complaint.category,
    categoryLabel: COMPLAINT_CATEGORY_LABELS[complaint.category] ?? complaint.category,
    message,
    senderName,
    senderEmail,
    createdAt: complaint.createdAt ?? complaint.created_at ?? null,
    resolutionType: complaint.resolutionType ?? complaint.resolution_type ?? null,
  };
}

/**
 * Admin service for the two SLA/decision queues: complaints (24h SLA,
 * resolution has no refund options per platform policy) and reschedule
 * requests (always require admin approval, never automatic).
 */
export const adminComplaintsService = {
  async getComplaints(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      const data = filterMockComplaints(filters);
      return { data, total: data.length };
    }
    const { data } = await client.get(endpoints.admin.complaints, { params: filters });
    return { data: data.data.map(mapComplaint), total: data.meta?.total ?? data.data.length };
  },

  async getComplaintDetail(id) {
    if (config.useMocks) {
      await mockDelay(250);
      return findMockComplaint(id);
    }
    const { data } = await client.get(endpoints.admin.complaintDetail(id));
    return data.data;
  },

  async resolveComplaint(id, resolutionType, note) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockComplaint(id, { status: 'resolved', resolutionType, resolutionNote: note });
    }
    const { data } = await client.post(endpoints.admin.resolveComplaint(id), {
      resolution_type: resolutionType,
      note,
    });
    return data.data;
  },

  async escalateComplaint(id, note) {
    if (config.useMocks) {
      await mockDelay(300);
      return updateMockComplaint(id, { status: 'escalated', resolutionNote: note });
    }
    const { data } = await client.post(endpoints.admin.escalateComplaint(id), { note });
    return data.data;
  },

  async getRescheduleRequests(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      const data = filterMockRescheduleRequests(filters).map(mapRescheduleRequest);
      return { data, total: data.length };
    }
    const { data } = await client.get(endpoints.admin.rescheduleRequests, { params: filters });
    return { data: data.data.map(mapRescheduleRequest), total: data.meta?.total ?? data.data.length };
  },

  async getRescheduleRequestDetails(id) {
    if (config.useMocks) {
      await mockDelay(300);
      const request = findMockRescheduleRequest(id);
      return request ? mapRescheduleRequest(request) : null;
    }
    const { data } = await client.get(endpoints.admin.rescheduleRequestDetail(id));
    return mapRescheduleRequest(data.data);
  },

  async approveReschedule(id, alternativeScheduledAt, notes) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockRescheduleRequest(id, {
        status: alternativeScheduledAt ? 'approved_with_alternative' : 'approved',
        alternativeScheduledAt: alternativeScheduledAt ?? null,
      });
    }
    const { data } = await client.post(endpoints.admin.approveReschedule(id), {
      alternative_scheduled_at: alternativeScheduledAt ?? undefined,
      notes: notes || undefined,
    });
    return data.data;
  },

  async rejectReschedule(id, reason) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockRescheduleRequest(id, { status: 'rejected', rejectionReason: reason });
    }
    const { data } = await client.post(endpoints.admin.rejectReschedule(id), { reason });
    return data.data;
  },
};
