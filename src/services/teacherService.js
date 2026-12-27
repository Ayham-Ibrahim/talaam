import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { mockTeachers, filterMockTeachers } from '@/mocks/teachers.mock';

export const TEACHER_TYPE_LABELS = {
  school: 'مدرسي',
  university: 'مدرس جامعي',
  training_center: 'مركز تدريبي',
};

export const EXPERIENCE_LABELS = {
  under_1: 'أقل من سنة خبرة',
  '1_3': '1 - 3 سنوات خبرة',
  '3_5': '3 - 5 سنوات خبرة',
  over_5: 'أكثر من 5 سنوات خبرة',
};

/** Compact form for the profile-header stats strip (no wrap) */
export const EXPERIENCE_LABELS_SHORT = {
  under_1: 'أقل من سنة',
  '1_3': '1 - 3 سنوات',
  '3_5': '3 - 5 سنوات',
  over_5: '+5 سنوات',
};

/** الترتيب هنا هو الترتيب الهرمي المعروض دائماً (راجع Teacher::QUALIFICATION_ORDER بالباك اند) */
export const QUALIFICATION_LABELS = {
  diploma: 'دبلوم',
  bachelor: 'بكالوريوس',
  master: 'ماجستير',
  phd: 'دكتوراه',
  professional_cert: 'شهادة مهنية',
};

/** بلا قيمة محفوظة بقاعدة البيانات = اونلاين افتراضياً (راجع مكان الاستخدام أدناه) */
export const TEACHING_MODE_LABELS = {
  online: 'اونلاين',
  onsite: 'حضوري',
  both: 'اونلاين وحضوري معاً',
};
export const DEFAULT_TEACHING_MODE = 'online';

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** GET /teachers/search row → mirrors TeacherSearchController's slim, safe field set */
function mapSearchResult(raw) {
  return {
    id: raw.id,
    slug: raw.slug ?? null,
    name: raw.user?.name,
    avatar: raw.user?.avatar_path,
    // نسخة مصغَّرة (160px) — تُستخدَم بالكاردات الصغيرة (TeacherCard) بدل تحميل
    // الصورة الكاملة (640px)؛ فاضية لمستخدمين لم يُعيدوا رفع صورتهم بعد هذه الميزة
    avatarThumb: raw.user?.avatar_thumb_path ?? null,
    isVerified: true, // endpoint only ever returns status=verified
    type: raw.teacher_type,
    typeLabel: TEACHER_TYPE_LABELS[raw.teacher_type] ?? raw.teacher_type,
    country: raw.country?.name_ar ?? null,
    countryCode: raw.country?.code ?? null,
    rating: Number(raw.rating_avg ?? 0),
    reviewsCount: raw.reviews_count ?? 0,
    qualifications: (raw.qualifications ?? []).map((q) => QUALIFICATION_LABELS[q] ?? q),
    experienceShort: raw.experience_years ? (EXPERIENCE_LABELS_SHORT[raw.experience_years] ?? raw.experience_years) : null,
    experienceYearsRaw: raw.experience_years ?? null,
    stages: raw.stages ?? [],
    completedSessions: raw.completed_sessions ?? null,
    subjects: (raw.subjects ?? []).map((s) => s.name_ar),
    curricula: (raw.curricula ?? []).map((c) => c.name_ar),
    languages: (raw.languages ?? []).map((l) => l.name_ar),
    totalStudents: raw.total_students ?? null,
    minPrice: raw.min_price != null ? Number(raw.min_price) : null,
    maxPrice: raw.max_price != null ? Number(raw.max_price) : null,
    availableToday: Boolean(raw.available_today),
  };
}

/** GET /teachers/{id} public branch → mirrors PublicTeacherResource */
function mapPublicProfile(raw) {
  return {
    id: raw.id,
    slug: raw.slug ?? null,
    name: raw.user?.name,
    avatar: raw.user?.avatar_path,
    timezone: raw.user?.timezone,
    isVerified: raw.status === 'verified',
    type: raw.teacher_type,
    typeLabel: TEACHER_TYPE_LABELS[raw.teacher_type] ?? raw.teacher_type,
    bio: raw.bio,
    teachingPhilosophyQuote: raw.teaching_philosophy_quote,
    teachingPhilosophyText: raw.teaching_philosophy_text,
    thankYouMessage: raw.thank_you_message,
    country: raw.country?.name_ar ?? null,
    countryCode: raw.country?.code ?? null,
    // لا مؤهل علمي للمركز التدريبي — حتى لو بقيت قيم قديمة محفوظة
    qualifications: raw.teacher_type !== 'training_center' ? (raw.qualifications ?? []).map((q) => QUALIFICATION_LABELS[q] ?? q) : [],
    experiences: (raw.experiences ?? []).map((e) => ({
      id: e.id,
      kind: e.kind ?? 'experience',
      title: e.title,
      company: e.company,
      period: e.period,
      location: e.location,
      description: e.description,
    })),
    experienceLabel: raw.experience_years ? (EXPERIENCE_LABELS[raw.experience_years] ?? raw.experience_years) : null,
    experienceShort: raw.experience_years ? (EXPERIENCE_LABELS_SHORT[raw.experience_years] ?? raw.experience_years) : null,
    subjects: (raw.subjects ?? []).map((s) => s.name_ar),
    curricula: (raw.curricula ?? []).map((c) => c.name_ar),
    languages: (raw.languages ?? []).map((l) => ({ code: l.code, label: l.name_ar })),
    // مُشتقّة من باقاته الفعلية القابلة للحجز (PublicTeacherResource) — ليست حقلاً في ملفه الشخصي مباشرة
    stages: (raw.stages ?? []).map((s) => s.name_ar),
    // كل منهج مع مراحله الخاصة فيه تحديداً (لا مراحل كل مناهجه مجمَّعة سوا متل stages أعلاه)
    curriculumStages: (raw.curriculum_stages ?? []).map((c) => ({ name: c.name_ar, stages: c.stages })),
    grades: raw.grades ?? [],
    teachingMethods: raw.teaching_methods ?? [],
    teachingMode: raw.teaching_mode ?? DEFAULT_TEACHING_MODE,
    teachingModeLabel: TEACHING_MODE_LABELS[raw.teaching_mode] ?? TEACHING_MODE_LABELS[DEFAULT_TEACHING_MODE],
    examPrep: raw.exam_prep ?? [],
    // شارات إنجاز حقيقية يمنحها الأدمن (Badge/BadgeAward عبر PublicTeacherResource)
    badges: (raw.badges ?? []).map((b) => ({ id: b.award_id, code: b.code, label: b.name_ar, icon: b.icon })),
    rating: Number(raw.stats?.rating_avg ?? 0),
    reviewsCount: raw.stats?.reviews_count ?? 0,
    studentsCount: raw.stats?.total_students ?? null,
    completedSessions: raw.stats?.completed_sessions ?? null,
    satisfactionRate: raw.stats?.satisfaction_rate ?? null,
    teachingHours: raw.stats?.teaching_hours ?? null,
    introVideoUrl: raw.intro_video_path,
    introVideoDuration: raw.intro_video_seconds ? formatDuration(raw.intro_video_seconds) : null,
    introYoutubeId: raw.intro_youtube_id ?? null,
    videos: (raw.videos ?? []).map((v) => ({ id: v.id, youtubeId: v.youtube_id, title: v.title })),
    faqs: (raw.faqs ?? []).map((f) => ({ id: f.id, question: f.question, answer: f.answer })),
    // نوافذ ساعات التوفّر الأسبوعية (TeacherAvailabilityTime) — مجمَّعة حسب اليوم، يوم بلا نوافذ يعني متاح طوال اليوم.
    // raw.availability_times بشكل الموديل الخام (لا PublicTeacherResource) حين يشاهد الأدمن/المعلم نفسه ملفه
    // العام عبر نفس هذا المسار — صفوف مسطّحة بلا d.slots، فـ(d.slots ?? []) تحمي من كسر الصفحة حينها.
    availabilityTimes: (raw.availability_times ?? []).map((d) => ({
      dayOfWeek: d.day_of_week,
      slots: (d.slots ?? []).map((s) => ({ start: s.start, end: s.end })),
    })),
  };
}

/**
 * Teacher service — the ONLY module that knows how teacher data is fetched.
 * Real branch hits the public GET /teachers/search + GET /teachers/{id}
 * (the latter now returns a role-branched resource — public/safe fields for
 * non-managers). No `/teachers/featured` or `/teachers` list route exists —
 * "featured" reuses search with a small page size.
 */
export const teacherService = {
  async getTeachers(filters = {}) {
    if (config.useMocks) {
      await mockDelay();
      const filtered = filterMockTeachers(mockTeachers, filters);
      const page = filters.page || 1;
      const perPage = filters.perPage || filtered.length || 1;
      const start = (page - 1) * perPage;
      return {
        data: filtered.slice(start, start + perPage),
        total: filtered.length,
        currentPage: page,
        lastPage: Math.max(1, Math.ceil(filtered.length / perPage)),
      };
    }
    const params = {
      teacher_type: filters.type === 'training' ? 'training_center' : (filters.type || undefined),
      subject_id: filters.subject || undefined,
      curriculum_id: filters.curriculum || undefined,
      stage_id: filters.stage || undefined,
      grade: filters.grade || undefined,
      language_id: filters.language || undefined,
      major_id: filters.major || undefined,
      course_field_id: filters.courseField || undefined,
      q: filters.q || undefined,
      min_rating: filters.minRating ?? undefined,
      min_price: filters.minPrice ?? undefined,
      max_price: filters.maxPrice ?? undefined,
      sort: filters.sort || undefined,
      per_page: filters.perPage || undefined,
      page: filters.page || undefined,
    };
    const { data } = await client.get(endpoints.teachers.search, { params });
    return {
      data: data.data.map(mapSearchResult),
      total: data.meta?.total ?? data.data.length,
      currentPage: data.meta?.current_page ?? 1,
      lastPage: data.meta?.last_page ?? 1,
      // اسم خانة المادة (مثلاً "علوم متقدمة") لمزيج منهج+صف+مادة المختار بالفلتر
      // الحالي بالضبط — null لو الفلتر غير مكتمل أو المزيج بلا تصنيف/خانة
      subjectSlotLabel: data.additional_data?.filter_subject_slot_label_ar ?? null,
    };
  },

  /** أعلى 4 معلمين فعلياً من حيث عدد الطلاب المشتركين بباقاتهم */
  async getFeatured() {
    if (config.useMocks) {
      await mockDelay();
      return mockTeachers.slice(0, 4);
    }
    const { data } = await client.get(endpoints.teachers.featured);
    return data.data.map(mapSearchResult);
  },

  async getTeacherById(id) {
    if (config.useMocks) {
      await mockDelay(300);
      return mockTeachers.find((t) => t.id === Number(id)) ?? null;
    }
    const { data } = await client.get(endpoints.teachers.detail(id));
    return mapPublicProfile(data.data);
  },
};
