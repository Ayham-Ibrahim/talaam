import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { assertFileWithinLimits } from '@/lib/fileValidation';
import {
  mockAdminTeachers,
  filterMockAdminTeachers,
  getAdminOverviewStats,
  getPendingVerificationTeachers,
  getTeacherDocuments,
  getTeacherBadgeAwards,
  findMockAdminTeacher,
  updateMockTeacher,
  updateMockDocument,
  addMockBadgeAward,
  removeMockBadgeAward,
  BADGE_CATALOG,
} from '@/mocks/admin.mock';
import { getPendingListingsCount } from '@/mocks/adminListings.mock';
import { getOpenComplaintsCount } from '@/mocks/adminComplaints.mock';

/**
 * Admin service — teacher verification, approval and badge management.
 * Same mock/real switch as every other service. The real branch calls the
 * exact routes the backend exposes (see AuthController/TeacherController/
 * VerificationDocumentController/BadgeController).
 */
export const adminService = {
  async getOverview() {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        stats: getAdminOverviewStats(getPendingListingsCount(), getOpenComplaintsCount()),
        pendingVerifications: getPendingVerificationTeachers(),
      };
    }
    const { data } = await client.get(endpoints.dashboard.admin);
    return data.data;
  },

  /**
   * ترقيم الصفحات حقيقي من الباك اند (page/per_page) — لا يُجلب كل المعلمين
   * دفعة واحدة ثم يُقصّ محلياً؛ كان هذا يحصر القائمة فعلياً بأول صفحة واحدة
   * فقط (افتراضياً 20 صفاً) بصرف النظر عن العدد الحقيقي لكل نوع معلم،
   * فتظهر أعداد أقل بكثير من الواقع (RULE، انظر AdminTeachersPage).
   */
  async getTeachers(filters = {}) {
    const { page = 1, per_page: perPage = 20, ...rest } = filters;

    if (config.useMocks) {
      await mockDelay(300);
      const all = filterMockAdminTeachers(mockAdminTeachers, rest);
      const start = (page - 1) * perPage;
      return {
        data: all.slice(start, start + perPage),
        total: all.length,
        currentPage: page,
        lastPage: Math.max(1, Math.ceil(all.length / perPage)),
      };
    }
    // الباك اند يتوقع teacher_type/search — لا type/q (اسما الحقلين الداخليان في
    // هذه الصفحة وفلترة المحاكاة) — راجع TeacherController::index. تحويل الاسم
    // هنا فقط بدل تغييره في كل مكان آخر يستخدم filters.type/filters.q محلياً.
    const { type, q, ...restParams } = rest;
    const params = {
      ...restParams,
      page,
      per_page: perPage,
      ...(type ? { teacher_type: type } : {}),
      ...(q ? { search: q } : {}),
    };
    const { data } = await client.get(endpoints.admin.teachers, { params });
    return {
      data: data.data,
      total: data.meta?.total ?? data.data.length,
      currentPage: data.meta?.current_page ?? page,
      lastPage: data.meta?.last_page ?? 1,
    };
  },

  /** الأعمدة المتاحة لتصدير المعلمين: [{key, label}] — TeacherController::exportColumns */
  async getTeachersExportColumns() {
    if (config.useMocks) {
      await mockDelay(200);
      return [
        { key: 'name', label: 'المعلم' },
        { key: 'email', label: 'البريد' },
        { key: 'phone', label: 'الهاتف' },
      ];
    }
    const { data } = await client.get(endpoints.admin.exportTeachersColumns);
    return data.data;
  },

  /** نفس فلاتر getTeachers (status/type/q/has_sessions/subject_id/joined_from/joined_to/sessions_from/sessions_to/curriculum_id/grade) كملف Excel كامل — TeacherController::export؛ columns بلا قيمة = كل الأعمدة */
  async exportTeachers({
    status,
    type,
    q,
    has_sessions: hasSessions,
    subject_id: subjectId,
    joined_from: joinedFrom,
    joined_to: joinedTo,
    sessions_from: sessionsFrom,
    sessions_to: sessionsTo,
    curriculum_id: curriculumId,
    grade,
    columns,
  } = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.admin.exportTeachers, {
      params: {
        status: status || undefined,
        teacher_type: type || undefined,
        search: q || undefined,
        has_sessions: hasSessions || undefined,
        subject_id: subjectId || undefined,
        joined_from: joinedFrom || undefined,
        joined_to: joinedTo || undefined,
        sessions_from: sessionsFrom || undefined,
        curriculum_id: curriculumId || undefined,
        grade: grade || undefined,
        sessions_to: sessionsTo || undefined,
        columns,
      },
      responseType: 'blob',
    });
    return data;
  },

  /** الأدمن يضع كلمة مرور مباشرة — لا رابط دعوة، الحساب فعّال فوراً (انظر TeacherService::createByAdmin) */
  async createTeacherAccount(payload) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: Date.now(), ...payload };
    }
    const { data } = await client.post(endpoints.admin.createTeacherAccount, payload);
    return data.data;
  },

  async createStudentAccount(payload) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: Date.now(), ...payload };
    }
    const { data } = await client.post(endpoints.admin.createStudentAccount, payload);
    return data.data;
  },

  async getTeacherDetail(id) {
    if (config.useMocks) {
      await mockDelay(300);
      const teacher = findMockAdminTeacher(id);
      if (!teacher) return null;
      return {
        teacher,
        documents: getTeacherDocuments(id),
        badgeAwards: getTeacherBadgeAwards(id),
        badgeCatalog: BADGE_CATALOG,
      };
    }
    const { data } = await client.get(endpoints.admin.teacherDetail(id));
    return data.data;
  },

  async approveTeacher(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockTeacher(id, {
        status: 'verified',
        verifiedAt: new Date().toISOString().slice(0, 10),
        rejectionReason: null,
        suspensionReason: null,
      });
    }
    const { data } = await client.post(endpoints.admin.approveTeacher(id));
    return data.data;
  },

  async rejectTeacher(id, reason) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockTeacher(id, { status: 'rejected', rejectionReason: reason });
    }
    const { data } = await client.post(endpoints.admin.rejectTeacher(id), { reason });
    return data.data;
  },

  async suspendTeacher(id, reason) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockTeacher(id, { status: 'suspended', suspensionReason: reason });
    }
    const { data } = await client.post(endpoints.admin.suspendTeacher(id), { reason });
    return data.data;
  },

  async reactivateTeacher(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockTeacher(id, { status: 'verified', suspensionReason: null });
    }
    // كانت تستدعي approveTeacher خطأً — endpoint التوثيق يشترط status='pending_verification'
    // تحديداً في الباك اند، فيُرفض دائماً لمعلم suspended فعلياً (RULE، انظر
    // TeacherService::reactivate). مسار reactivate مخصَّص فعلياً لهذا الانتقال.
    const { data } = await client.post(endpoints.admin.reactivateTeacher(id));
    return data.data;
  },

  /** متاح فقط لمعلم status='rejected' (يتحقق منه الباك اند) — حذف حقيقي نهائي لكل بياناته ووثائقه */
  async deleteTeacher(id) {
    if (config.useMocks) {
      await mockDelay(400);
      return null;
    }
    const { data } = await client.delete(endpoints.admin.deleteTeacher(id));
    return data.data;
  },

  /** الأدمن يضع كلمة مرور جديدة مباشرة — بلا حاجة لمعرفة القديمة، تُرسَل للمعلم بالبريد (TeacherService::resetPasswordByAdmin) */
  async resetTeacherPassword(teacherId, password) {
    if (config.useMocks) {
      await mockDelay(400);
      return { message: 'تم تغيير كلمة مرور المعلم بنجاح' };
    }
    const { data } = await client.put(endpoints.teachers.resetPassword(teacherId), { password });
    return { message: data.message };
  },

  /** رابط موقَّع صالح 15 دقيقة (VerificationDocumentController::downloadUrl) — لا مقابل مباشر في وضع المحاكاة */
  async getDocumentDownloadUrl(documentId) {
    if (config.useMocks) {
      await mockDelay(200);
      return null;
    }
    const { data } = await client.post(endpoints.admin.documentDownloadUrl(documentId));
    return data.data.url;
  },

  async approveDocument(documentId) {
    if (config.useMocks) {
      await mockDelay(300);
      return updateMockDocument(documentId, { status: 'approved', rejectionReason: null });
    }
    const { data } = await client.post(endpoints.admin.approveDocument(documentId));
    return data.data;
  },

  async rejectDocument(documentId, reason) {
    if (config.useMocks) {
      await mockDelay(300);
      return updateMockDocument(documentId, { status: 'rejected', rejectionReason: reason });
    }
    const { data } = await client.post(endpoints.admin.rejectDocument(documentId), { reason });
    return data.data;
  },

  async grantBadge(teacherId, badgeId) {
    if (config.useMocks) {
      await mockDelay(300);
      return addMockBadgeAward(teacherId, badgeId);
    }
    const { data } = await client.post(endpoints.admin.grantBadge(teacherId), { badge_id: badgeId });
    return data.data;
  },

  async revokeBadge(awardId) {
    if (config.useMocks) {
      await mockDelay(300);
      removeMockBadgeAward(awardId);
      return true;
    }
    const { data } = await client.post(endpoints.admin.revokeBadge(awardId));
    return data.data;
  },

  /**
   * الأدمن يكمل ملف المعلم نيابة عنه (نفس مسار TeacherController::update
   * الذي يستخدمه المعلم لنفسه — TeacherPolicy::update مفتوحة للأدمن أصلاً)،
   * لحالة معلم دُعي أو استُورد ولم يُكمل ملفه بنفسه بعد.
   */
  async updateTeacherProfile(id, payload) {
    if (config.useMocks) {
      await mockDelay(300);
      return updateMockTeacher(id, payload);
    }
    const { data } = await client.put(endpoints.teachers.update(id), payload);
    return data.data;
  },

  /** نفس تحقق الحجم/الصيغة المطبَّق في رفع المعلم لوثيقته بنفسه (teacherAccountService) */
  async uploadTeacherDocument(id, type, file) {
    if (config.useMocks) {
      await mockDelay(400);
      return { id: Date.now(), type, status: 'pending' };
    }
    assertFileWithinLimits(file, {
      maxBytes: 15 * 1024 * 1024,
      mimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      field: 'file',
      sizeMessage: 'حجم الملف أكبر من الحد المسموح (15 ميغابايت كحد أقصى)',
      typeMessage: 'صيغة الملف غير مدعومة — يُسمح فقط بصورة (JPG/PNG) أو PDF',
    });
    const form = new FormData();
    form.append('type', type);
    form.append('file', file);
    const { data } = await client.post(endpoints.teachers.uploadDocument(id), form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  /** ينقل status من active_unverified إلى pending_verification — التوسيع في VerificationDocumentPolicy/TeacherPolicy يسمح للأدمن بنفس المسار */
  async submitTeacherForVerification(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return updateMockTeacher(id, { status: 'pending_verification' });
    }
    const { data } = await client.post(endpoints.teachers.submitForVerification(id));
    return data.data;
  },

  /** الأدمن يرفع صورة معلم نيابة عنه — مسار مستقل عن /me/avatar (ذاك مقيَّد بالمستخدم الحالي دوماً) */
  async uploadTeacherAvatar(id, file) {
    if (config.useMocks) {
      await mockDelay(400);
      return updateMockTeacher(id, {});
    }
    assertFileWithinLimits(file, {
      maxBytes: 15 * 1024 * 1024,
      mimeTypes: ['image/jpeg', 'image/png'],
      field: 'avatar',
      sizeMessage: 'حجم الصورة أكبر من الحد المسموح (15 ميغابايت كحد أقصى)',
      typeMessage: 'صيغة الصورة غير مدعومة — يُسمح فقط بصورة JPG أو PNG',
    });
    const form = new FormData();
    form.append('avatar', file);
    const { data } = await client.post(endpoints.teachers.avatar(id), form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  async deleteTeacherAvatar(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return updateMockTeacher(id, {});
    }
    const { data } = await client.delete(endpoints.teachers.avatar(id));
    return data.data;
  },

  async addTeacherVideo(id, { youtubeId, title }) {
    if (config.useMocks) {
      await mockDelay(300);
      return { id: Date.now(), youtube_id: youtubeId, title };
    }
    const { data } = await client.post(endpoints.teachers.videos(id), { youtube_id: youtubeId, title: title || null });
    return data.data;
  },

  async removeTeacherVideo(videoId) {
    if (config.useMocks) {
      await mockDelay(300);
      return true;
    }
    const { data } = await client.delete(endpoints.teachers.video(videoId));
    return data.data;
  },

  async addTeacherFaq(id, { question, answer }) {
    if (config.useMocks) {
      await mockDelay(300);
      return { id: Date.now(), question, answer };
    }
    const { data } = await client.post(endpoints.teachers.faqs(id), { question, answer });
    return data.data;
  },

  async removeTeacherFaq(faqId) {
    if (config.useMocks) {
      await mockDelay(300);
      return true;
    }
    const { data } = await client.delete(endpoints.teachers.faq(faqId));
    return data.data;
  },

  async addTeacherExperience(id, { kind, title, company, period, location, description }) {
    if (config.useMocks) {
      await mockDelay(300);
      return { id: Date.now(), title, company, period, location, description };
    }
    const { data } = await client.post(endpoints.teachers.experiences(id), { kind, title, company, period, location, description });
    return data.data;
  },

  async updateTeacherExperience(experienceId, { title, company, period, location, description }) {
    if (config.useMocks) {
      await mockDelay(300);
      return { id: experienceId, title, company, period, location, description };
    }
    const { data } = await client.put(endpoints.teachers.experience(experienceId), { title, company, period, location, description });
    return data.data;
  },

  async removeTeacherExperience(experienceId) {
    if (config.useMocks) {
      await mockDelay(300);
      return true;
    }
    const { data } = await client.delete(endpoints.teachers.experience(experienceId));
    return data.data;
  },
};
