/**
 * Centralized React Query keys.
 * Keeping them here prevents cache-key typos and makes
 * invalidation predictable across the app.
 */
export const queryKeys = {
  sessionQuality: {
    byToken: (token) => ['session-quality', 'token', token],
    adminList: (filters) => ['session-quality', 'admin-list', filters],
  },
  teachers: {
    all: ['teachers'],
    list: (filters) => ['teachers', 'list', filters],
    featured: () => ['teachers', 'featured'],
    detail: (id) => ['teachers', 'detail', id],
    packages: (id) => ['teachers', id, 'packages'],
    courses: (id) => ['teachers', id, 'courses'],
    supportPackages: (id) => ['teachers', id, 'support-packages'],
    reviews: (id, realOnly = false) => ['teachers', id, 'reviews', { realOnly }],
    availabilitySlots: (id) => ['teachers', id, 'availability-slots'],
    availabilityTimes: (id) => ['teachers', id, 'availability-times'],
    ratingSummary: (id) => ['teachers', id, 'rating-summary'],
  },
  meta: {
    filters: (educationType) => ['meta', 'filters', educationType ?? 'all'],
    stats: () => ['meta', 'stats'],
    contactInfo: () => ['meta', 'contact-info'],
    heroSettings: () => ['meta', 'hero-settings'],
    bookingRules: () => ['meta', 'booking-rules'],
    topSubjects: (limit) => ['meta', 'top-subjects', limit ?? 4],
    searchSuggestions: (q) => ['meta', 'search-suggestions', q ?? ''],
  },
  legalPages: {
    detail: (slug) => ['legal-pages', slug],
  },
  seo: {
    all: () => ['seo'],
  },
  pageContent: {
    all: () => ['page-content'],
  },
  heroImages: {
    all: () => ['hero-images'],
  },
  featuredReviews: {
    all: () => ['featured-reviews'],
  },
  taxonomy: (type) => ['taxonomy', type],
  coupons: {
    list: (packageId) => ['coupons', 'list', packageId],
    supportPackageList: (supportPackageId) => ['coupons', 'support-package-list', supportPackageId],
    multiPackageList: () => ['coupons', 'multi-package-list'],
    packageOptions: () => ['coupons', 'multi-package-options'],
  },
  bookings: {
    list: (filters) => ['bookings', 'list', filters],
  },
  favorites: {
    list: () => ['favorites', 'list'],
  },
  reviews: {
    mine: () => ['reviews', 'mine'],
  },
  students: {
    myProfile: (id) => ['students', 'my-profile', id],
  },
  sessionAttachments: (sessionId) => ['session-attachments', String(sessionId)],
  chat: {
    // بادئة كل قوائم المحادثات (بكل نصوص البحث) — للإبطال والتحديث الجماعي
    conversationsAll: () => ['chat', 'conversations'],
    conversations: (search = '') => ['chat', 'conversations', search],
    conversation: (id) => ['chat', 'conversation', String(id)],
    messages: (id) => ['chat', 'messages', String(id)],
    presence: (id) => ['chat', 'presence', String(id)],
    unreadCount: () => ['chat', 'unread-count'],
    adminConversation: (complaintId) => ['chat', 'admin', String(complaintId)],
  },
  notifications: {
    list: () => ['notifications', 'list'],
    unreadCount: () => ['notifications', 'unread-count'],
  },
  dashboard: {
    student: () => ['dashboard', 'student'],
    teacher: () => ['dashboard', 'teacher'],
    calendarSessions: () => ['dashboard', 'calendar-sessions'],
    teacherCalendarSessions: () => ['dashboard', 'teacher-calendar-sessions'],
    sessions: (params = {}) => ['dashboard', 'sessions', params],
    invoices: () => ['dashboard', 'invoices'],
    packagesList: () => ['dashboard', 'packages-list'],
    teacherPackagesList: () => ['dashboard', 'teacher-packages-list'],
    // تحت مفتاح القائمة عمداً: كل ما يُبطل قائمة الباقات (إنشاء/تعديل/أرشفة) يُحدّث السقف معه
    teacherFlexibleQuota: () => ['dashboard', 'teacher-packages-list', 'flexible-quota'],
    teacherPackageDetail: (id) => ['dashboard', 'teacher-package-detail', id],
    teacherCoursesList: () => ['dashboard', 'teacher-courses-list'],
    teacherCourseDetail: (id) => ['dashboard', 'teacher-course-detail', id],
    teacherCourseEnrollments: (id) => ['dashboard', 'teacher-course-enrollments', id],
    teacherSessions: () => ['dashboard', 'teacher-sessions'],
    teacherSessionDetails: (id) => ['dashboard', 'teacher-session-details', id],
    teacherStudents: () => ['dashboard', 'teacher-students'],
    teacherStudentDetails: (id) => ['dashboard', 'teacher-student-details', id],
    packageDetails: (id) => ['dashboard', 'package-details', id],
  },
  admin: {
    overview: () => ['admin', 'overview'],
    teachers: (filters) => ['admin', 'teachers', filters],
    teacherDetail: (id) => ['admin', 'teacher-detail', id],
    listings: (filters) => ['admin', 'listings', filters],
    listingDetail: (id) => ['admin', 'listing-detail', id],
    complaints: (filters) => ['admin', 'complaints', filters],
    complaintDetail: (id) => ['admin', 'complaint-detail', id],
    rescheduleRequests: (filters) => ['admin', 'reschedule-requests', filters],
    // تحت نفس البادئة عمداً — useInvalidateReschedule يُحدّثها بعد القبول/الرفض
    rescheduleRequestDetail: (id) => ['admin', 'reschedule-requests', 'detail', id],
    taxonomy: (type) => ['admin', 'taxonomy', type],
    payouts: (filters) => ['admin', 'payouts', filters],
    payoutDetails: (id) => ['admin', 'payouts', 'details', id],
    supporterPayouts: (filters) => ['admin', 'supporter-payouts', filters],
    supporterPayoutDetails: (id) => ['admin', 'supporter-payouts', 'details', id],
    settings: () => ['admin', 'settings'],
    auditLog: (filters) => ['admin', 'audit-log', filters],
    notificationLogs: (filters) => ['admin', 'notification-logs', filters],
    chatUnreadAlerts: (filters) => ['admin', 'chat-unread-alerts', filters],
    chatUnreadAlert: (id) => ['admin', 'chat-unread-alerts', 'details', id],
    reviews: (filters) => ['admin', 'reviews', filters],
    teacherSessionsReport: (filters) => ['admin', 'teacher-sessions-report', filters],
    // كلها تحت ['admin', 'payroll'] عمداً — أي تعديل (بونص/دفع/راتب) يُحدّث الصفحات الثلاث معاً
    employees: (filters) => ['admin', 'payroll', 'employees', filters],
    employeeDetail: (id) => ['admin', 'payroll', 'employee', id],
    payroll: (filters) => ['admin', 'payroll', 'salaries', filters],
    payrollReport: (filters) => ['admin', 'payroll', 'report', filters],
    payrollRates: (month) => ['admin', 'payroll', 'rates', month],
    academicSupportFinanceReport: (filters) => ['admin', 'academic-support-finance-report', filters],
    platformNetProfitReport: (filters) => ['admin', 'platform-net-profit-report', filters],
    growthReport: (filters) => ['admin', 'growth-report', filters],
    growthMonths: (filters) => ['admin', 'growth-months', filters],
    studentsReport: (filters) => ['admin', 'students-report', filters],
    teacherStudentsReport: (filters) => ['admin', 'teacher-students-report', filters],
    studentsLocationReport: (filters) => ['admin', 'students-location-report', filters],
    studentsLocationStudents: (filters, page) => ['admin', 'students-location-students', filters, page],
    teachersLocationReport: (filters) => ['admin', 'teachers-location-report', filters],
    teachersLocationTeachers: (filters, page) => ['admin', 'teachers-location-teachers', filters, page],
    sessions: (filters) => ['admin', 'sessions', filters],
    sessionAttendanceReport: (id) => ['admin', 'session-attendance-report', id],
    seededReviews: (teacherId) => ['admin', 'seeded-reviews', teacherId],
    academicSupporters: (filters) => ['admin', 'academic-supporters', filters],
    academicSupporterDetail: (id) => ['admin', 'academic-supporter-detail', id],
  },
  academicSupporters: {
    infiniteList: (filters) => ['academic-supporters', 'infinite-list', filters],
    detail: (id) => ['academic-supporters', 'detail', id],
  },
  supporter: {
    me: () => ['supporter', 'me'],
    supportPackagesList: () => ['supporter', 'support-packages-list'],
    purchases: (filters) => ['supporter', 'purchases', filters],
  },
  supportPackagePurchases: {
    detail: (id) => ['support-package-purchases', 'detail', id],
    myList: () => ['support-package-purchases', 'my-list'],
  },
  siblings: {
    family: () => ['siblings', 'family'],
  },
};
