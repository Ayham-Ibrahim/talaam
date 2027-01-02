import { Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { ChunkErrorBoundary } from "@/components/common/ChunkErrorBoundary";
// الصفحتان الأكثر زيارة بأول تحميل تبقيان باستيراد ثابت (بلا lazy) — بلا
// طلب شبكة إضافي عليهما تحديداً. باقي الصفحات (خصوصاً كل لوحات التحكم)
// عددها كبير جداً وأغلب الزوار ما بيفتحوا إلا دور واحد منها، فـ lazy هون
// هو يلي فعلياً بيصغّر حجم الحزمة الأولى.
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { LEGAL_PAGES, LEGAL_PAGE_SLUGS } from "@/lib/legalPages";

const SearchPage = lazyWithRetry(() => import("@/pages/SearchPage").then((m) => ({ default: m.SearchPage })));
const TeachingTypePage = lazyWithRetry(() => import("@/pages/TeachingTypePage").then((m) => ({ default: m.TeachingTypePage })));
const AboutPage = lazyWithRetry(() => import("@/pages/AboutPage").then((m) => ({ default: m.AboutPage })));
const LegalPage = lazyWithRetry(() => import("@/pages/LegalPage").then((m) => ({ default: m.LegalPage })));
const HowItWorksPage = lazyWithRetry(() => import("@/pages/HowItWorksPage").then((m) => ({ default: m.HowItWorksPage })));
const ContactPage = lazyWithRetry(() => import("@/pages/ContactPage").then((m) => ({ default: m.ContactPage })));
const FavoritesPage = lazyWithRetry(() => import("@/pages/FavoritesPage").then((m) => ({ default: m.FavoritesPage })));
const TeacherProfilePage = lazyWithRetry(() => import("@/pages/TeacherProfilePage").then((m) => ({ default: m.TeacherProfilePage })));
const SupportPackagePublicPage = lazyWithRetry(() => import("@/pages/SupportPackagePublicPage").then((m) => ({ default: m.SupportPackagePublicPage })));
const TeacherAllPackagesPage = lazyWithRetry(() => import("@/pages/TeacherAllPackagesPage").then((m) => ({ default: m.TeacherAllPackagesPage })));
const PaymentSuccessPage = lazyWithRetry(() => import("@/pages/PaymentSuccessPage").then((m) => ({ default: m.PaymentSuccessPage })));
const PaymentCancelPage = lazyWithRetry(() => import("@/pages/PaymentCancelPage").then((m) => ({ default: m.PaymentCancelPage })));
const RegisterPage = lazyWithRetry(() => import("@/pages/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const RegisterTeacherPage = lazyWithRetry(() => import("@/pages/RegisterTeacherPage").then((m) => ({ default: m.RegisterTeacherPage })));
const ForgotPasswordPage = lazyWithRetry(() => import("@/pages/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazyWithRetry(() => import("@/pages/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));
const CompleteProfilePage = lazyWithRetry(() => import("@/pages/CompleteProfilePage").then((m) => ({ default: m.CompleteProfilePage })));
const StudentDashboardPage = lazyWithRetry(() => import("@/pages/StudentDashboardPage").then((m) => ({ default: m.StudentDashboardPage })));
const TeacherDashboardPage = lazyWithRetry(() => import("@/pages/TeacherDashboardPage").then((m) => ({ default: m.TeacherDashboardPage })));
const AdminDashboardPage = lazyWithRetry(() => import("@/pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })));
const AdminTeachersPage = lazyWithRetry(() => import("@/pages/AdminTeachersPage").then((m) => ({ default: m.AdminTeachersPage })));
const AdminStudentsPage = lazyWithRetry(() => import("@/pages/AdminStudentsPage").then((m) => ({ default: m.AdminStudentsPage })));
const AdminTeacherDetailPage = lazyWithRetry(() => import("@/pages/AdminTeacherDetailPage").then((m) => ({ default: m.AdminTeacherDetailPage })));
const AdminAcademicSupportersPage = lazyWithRetry(() => import("@/pages/AdminAcademicSupportersPage").then((m) => ({ default: m.AdminAcademicSupportersPage })));
const AdminAcademicSupporterDetailPage = lazyWithRetry(() => import("@/pages/AdminAcademicSupporterDetailPage").then((m) => ({ default: m.AdminAcademicSupporterDetailPage })));
const AdminStudentDetailPage = lazyWithRetry(() => import("@/pages/AdminStudentDetailPage").then((m) => ({ default: m.AdminStudentDetailPage })));
const AdminListingsPage = lazyWithRetry(() => import("@/pages/AdminListingsPage").then((m) => ({ default: m.AdminListingsPage })));
const AdminListingDetailPage = lazyWithRetry(() => import("@/pages/AdminListingDetailPage").then((m) => ({ default: m.AdminListingDetailPage })));
const AdminListingEditPage = lazyWithRetry(() => import("@/pages/AdminListingEditPage").then((m) => ({ default: m.AdminListingEditPage })));
const AdminComplaintsPage = lazyWithRetry(() => import("@/pages/AdminComplaintsPage").then((m) => ({ default: m.AdminComplaintsPage })));
const AdminTaxonomyPage = lazyWithRetry(() => import("@/pages/AdminTaxonomyPage").then((m) => ({ default: m.AdminTaxonomyPage })));
const AdminPayoutsPage = lazyWithRetry(() => import("@/pages/AdminPayoutsPage").then((m) => ({ default: m.AdminPayoutsPage })));
const FinanceBookingsPage = lazyWithRetry(() => import("@/pages/FinanceBookingsPage").then((m) => ({ default: m.FinanceBookingsPage })));
const AdminAccountantsPage = lazyWithRetry(() => import("@/pages/AdminAccountantsPage").then((m) => ({ default: m.AdminAccountantsPage })));
const TeacherSessionsReportPage = lazyWithRetry(() => import("@/pages/TeacherSessionsReportPage").then((m) => ({ default: m.TeacherSessionsReportPage })));
const EmployeesPage = lazyWithRetry(() => import("@/pages/EmployeesPage").then((m) => ({ default: m.EmployeesPage })));
const PayrollPage = lazyWithRetry(() => import("@/pages/PayrollPage").then((m) => ({ default: m.PayrollPage })));
const PayrollReportPage = lazyWithRetry(() => import("@/pages/PayrollReportPage").then((m) => ({ default: m.PayrollReportPage })));
const AcademicSupportFinancePage = lazyWithRetry(() => import("@/pages/AcademicSupportFinancePage").then((m) => ({ default: m.AcademicSupportFinancePage })));
const PlatformNetProfitPage = lazyWithRetry(() => import("@/pages/PlatformNetProfitPage").then((m) => ({ default: m.PlatformNetProfitPage })));
const GrowthReportPage = lazyWithRetry(() => import("@/pages/GrowthReportPage").then((m) => ({ default: m.GrowthReportPage })));
const VisitorAnalyticsPage = lazyWithRetry(() => import("@/pages/VisitorAnalyticsPage").then((m) => ({ default: m.VisitorAnalyticsPage })));
const StudentsReportPage = lazyWithRetry(() => import("@/pages/StudentsReportPage").then((m) => ({ default: m.StudentsReportPage })));
const TeacherStudentsReportPage = lazyWithRetry(() => import("@/pages/TeacherStudentsReportPage").then((m) => ({ default: m.TeacherStudentsReportPage })));
const StudentsLocationReportPage = lazyWithRetry(() => import("@/pages/StudentsLocationReportPage").then((m) => ({ default: m.StudentsLocationReportPage })));
const TeachersLocationReportPage = lazyWithRetry(() => import("@/pages/TeachersLocationReportPage").then((m) => ({ default: m.TeachersLocationReportPage })));
const AdminSessionsPage = lazyWithRetry(() => import("@/pages/AdminSessionsPage").then((m) => ({ default: m.AdminSessionsPage })));
const AdminNotificationLogsPage = lazyWithRetry(() => import("@/pages/AdminNotificationLogsPage").then((m) => ({ default: m.AdminNotificationLogsPage })));
const AdminWhatsAppBroadcastsPage = lazyWithRetry(() => import("@/pages/AdminWhatsAppBroadcastsPage").then((m) => ({ default: m.AdminWhatsAppBroadcastsPage })));
const AdminChatUnreadAlertsPage = lazyWithRetry(() => import("@/pages/AdminChatUnreadAlertsPage").then((m) => ({ default: m.AdminChatUnreadAlertsPage })));
const AdminSubscriptionRenewalsPage = lazyWithRetry(() => import("@/pages/AdminSubscriptionRenewalsPage").then((m) => ({ default: m.AdminSubscriptionRenewalsPage })));
const AdminLegalPagesPage = lazyWithRetry(() => import("@/pages/AdminLegalPagesPage").then((m) => ({ default: m.AdminLegalPagesPage })));
const AdminLegalPageEditorPage = lazyWithRetry(() => import("@/pages/AdminLegalPageEditorPage").then((m) => ({ default: m.AdminLegalPageEditorPage })));
const AdminSeoPagesPage = lazyWithRetry(() => import("@/pages/AdminSeoPagesPage").then((m) => ({ default: m.AdminSeoPagesPage })));
const AdminSeoPageEditorPage = lazyWithRetry(() => import("@/pages/AdminSeoPageEditorPage").then((m) => ({ default: m.AdminSeoPageEditorPage })));
const AdminPageContentListPage = lazyWithRetry(() => import("@/pages/AdminPageContentListPage").then((m) => ({ default: m.AdminPageContentListPage })));
const AdminPageContentEditorPage = lazyWithRetry(() => import("@/pages/AdminPageContentEditorPage").then((m) => ({ default: m.AdminPageContentEditorPage })));
const AdminStudentImportPage = lazyWithRetry(() => import("@/pages/AdminStudentImportPage").then((m) => ({ default: m.AdminStudentImportPage })));
const AdminTeacherImportPage = lazyWithRetry(() => import("@/pages/AdminTeacherImportPage").then((m) => ({ default: m.AdminTeacherImportPage })));
const AdminImportBatchesPage = lazyWithRetry(() => import("@/pages/AdminImportBatchesPage").then((m) => ({ default: m.AdminImportBatchesPage })));
const AdminSettingsPage = lazyWithRetry(() => import("@/pages/AdminSettingsPage").then((m) => ({ default: m.AdminSettingsPage })));
const CalendarPage = lazyWithRetry(() => import("@/pages/CalendarPage").then((m) => ({ default: m.CalendarPage })));
const TeacherCalendarPage = lazyWithRetry(() => import("@/pages/TeacherCalendarPage").then((m) => ({ default: m.TeacherCalendarPage })));
const SessionsPage = lazyWithRetry(() => import("@/pages/SessionsPage").then((m) => ({ default: m.SessionsPage })));
const ActionsPage = lazyWithRetry(() => import("@/pages/ActionsPage").then((m) => ({ default: m.ActionsPage })));
const PackagesPage = lazyWithRetry(() => import("@/pages/PackagesPage").then((m) => ({ default: m.PackagesPage })));
const PackageDetailsPage = lazyWithRetry(() => import("@/pages/PackageDetailsPage").then((m) => ({ default: m.PackageDetailsPage })));
const InvoicesPage = lazyWithRetry(() => import("@/pages/InvoicesPage").then((m) => ({ default: m.InvoicesPage })));
const StudentReviewsPage = lazyWithRetry(() => import("@/pages/StudentReviewsPage").then((m) => ({ default: m.StudentReviewsPage })));
const StudentSettingsPage = lazyWithRetry(() => import("@/pages/StudentSettingsPage").then((m) => ({ default: m.StudentSettingsPage })));
const TeacherPackagesPage = lazyWithRetry(() => import("@/pages/TeacherPackagesPage").then((m) => ({ default: m.TeacherPackagesPage })));
const TeacherSessionsPage = lazyWithRetry(() => import("@/pages/TeacherSessionsPage").then((m) => ({ default: m.TeacherSessionsPage })));
const TeacherSessionDetailsPage = lazyWithRetry(() => import("@/pages/TeacherSessionDetailsPage").then((m) => ({ default: m.TeacherSessionDetailsPage })));
const SessionQualityRatingPage = lazyWithRetry(() => import("@/pages/SessionQualityRatingPage").then((m) => ({ default: m.SessionQualityRatingPage })));
const AdminSessionQualityRatingsPage = lazyWithRetry(() => import("@/pages/AdminSessionQualityRatingsPage").then((m) => ({ default: m.AdminSessionQualityRatingsPage })));
const TeacherCourseDetailsPage = lazyWithRetry(() => import("@/pages/TeacherCourseDetailsPage").then((m) => ({ default: m.TeacherCourseDetailsPage })));
const TeacherStudentsPage = lazyWithRetry(() => import("@/pages/TeacherStudentsPage").then((m) => ({ default: m.TeacherStudentsPage })));
const TeacherSettingsPage = lazyWithRetry(() => import("@/pages/TeacherSettingsPage").then((m) => ({ default: m.TeacherSettingsPage })));
const TeacherBookingRequestsPage = lazyWithRetry(() => import("@/pages/TeacherBookingRequestsPage").then((m) => ({ default: m.TeacherBookingRequestsPage })));
const TeacherStudentDetailsPage = lazyWithRetry(() => import("@/pages/TeacherStudentDetailsPage").then((m) => ({ default: m.TeacherStudentDetailsPage })));
const SupporterSettingsPage = lazyWithRetry(() => import("@/pages/SupporterSettingsPage").then((m) => ({ default: m.SupporterSettingsPage })));
const SupporterPackagesPage = lazyWithRetry(() => import("@/pages/SupporterPackagesPage").then((m) => ({ default: m.SupporterPackagesPage })));
const SupporterStudentsPage = lazyWithRetry(() => import("@/pages/SupporterStudentsPage").then((m) => ({ default: m.SupporterStudentsPage })));
const AcademicSupporterBrowsePage = lazyWithRetry(() => import("@/pages/AcademicSupporterBrowsePage").then((m) => ({ default: m.AcademicSupporterBrowsePage })));
const AcademicSupporterProfilePage = lazyWithRetry(() => import("@/pages/AcademicSupporterProfilePage").then((m) => ({ default: m.AcademicSupporterProfilePage })));
const CampaignLandingPage = lazyWithRetry(() => import("@/pages/CampaignLandingPage").then((m) => ({ default: m.CampaignLandingPage })));
const CampaignRegisterPage = lazyWithRetry(() => import("@/pages/CampaignRegisterPage").then((m) => ({ default: m.CampaignRegisterPage })));
const CampaignOffersPage = lazyWithRetry(() => import("@/pages/CampaignOffersPage").then((m) => ({ default: m.CampaignOffersPage })));
const AdminCampaignsPage = lazyWithRetry(() => import("@/pages/AdminCampaignsPage").then((m) => ({ default: m.AdminCampaignsPage })));
const MessagesPage = lazyWithRetry(() => import("@/pages/MessagesPage").then((m) => ({ default: m.MessagesPage })));
const AdminLoginPage = lazyWithRetry(() => import("@/pages/AdminLoginPage").then((m) => ({ default: m.AdminLoginPage })));
const LinkPhonePage = lazyWithRetry(() => import("@/pages/LinkPhonePage").then((m) => ({ default: m.LinkPhonePage })));
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { MetaPixelPageViews } from "@/components/analytics/MetaPixelPageViews";
import { ChatRealtimeBridge } from "@/components/chat/ChatRealtimeBridge";
import { WhatsAppWidget } from "@/components/common/WhatsAppWidget";

// Dashboard pages have their own layout/support channels, so the floating
// contact card should only ever appear on the public-facing site.
function WhatsAppWidgetGate({ show }) {
  const { pathname } = useLocation();
  if (!show || pathname.startsWith("/dashboard")) return null;
  return <WhatsAppWidget />;
}

export function AppRouter({ showWhatsAppWidget = false }) {
  return (
    <BrowserRouter>
      <MetaPixelPageViews />
      <ChatRealtimeBridge />
      <WhatsAppWidgetGate show={showWhatsAppWidget} />
      <ChunkErrorBoundary>
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          }
        >
          <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/teaching/:type" element={<TeachingTypePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/contact" element={<ContactPage />} />
        {LEGAL_PAGE_SLUGS.map((slug) => (
          <Route
            key={slug}
            path={LEGAL_PAGES[slug].path}
            element={<LegalPage key={slug} slug={slug} />}
          />
        ))}
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/teacher/:id" element={<TeacherProfilePage />} />
        <Route path="/teacher/:id/packages" element={<TeacherAllPackagesPage />} />
        <Route path="/support-package/:id" element={<SupportPackagePublicPage />} />
        <Route path="/payments/success" element={<PaymentSuccessPage />} />
        <Route path="/payments/cancel" element={<PaymentCancelPage />} />
        <Route path="/login" element={<LoginPage />} />
        {/* دخول الإدارة بالبريد — رابط مستقل غير ظاهر في الموقع؛ /login للطالب والمعلم برقم الهاتف */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        {/* حساب قديم مسجّل بالبريد بلا رقم يربط رقمه — بدل إنشاء حساب مكرر */}
        <Route path="/login/link-phone" element={<LinkPhonePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/teacher" element={<RegisterTeacherPage />} />
        {/* الحملة الإعلانية: رابطها يعرض باقاتها مباشرة، والتسجيل منه عام، والعروض في اللوحة لحسابات الحملة */}
        <Route path="/campaign/:slug" element={<CampaignLandingPage />} />
        <Route path="/campaign/:slug/register" element={<CampaignRegisterPage />} />
        <Route
          path="/campaign-offers"
          element={
            <ProtectedRoute role="student">
              <CampaignOffersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/campaigns"
          element={
            <ProtectedRoute role="admin">
              <AdminCampaignsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/complete-profile"
          element={
            <ProtectedRoute>
              <CompleteProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student"
          element={
            <ProtectedRoute role="student">
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher"
          element={
            <ProtectedRoute role="teacher">
              <TeacherDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/teachers"
          element={
            <ProtectedRoute role="admin">
              <AdminTeachersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/academic-supporters"
          element={
            <ProtectedRoute role="admin">
              <AdminAcademicSupportersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/academic-supporters/:id"
          element={
            <ProtectedRoute role="admin">
              <AdminAcademicSupporterDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/students"
          element={
            <ProtectedRoute role="admin">
              <AdminStudentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/teachers/:id"
          element={
            <ProtectedRoute role="admin">
              <AdminTeacherDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/students/:id"
          element={
            <ProtectedRoute role="admin">
              <AdminStudentDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/listings"
          element={
            <ProtectedRoute role="admin">
              <AdminListingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/listings/:id"
          element={
            <ProtectedRoute role="admin">
              <AdminListingDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/listings/:id/edit"
          element={
            <ProtectedRoute role="admin">
              <AdminListingEditPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/complaints"
          element={
            <ProtectedRoute role="admin">
              <AdminComplaintsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/taxonomy"
          element={
            <ProtectedRoute role="admin">
              <AdminTaxonomyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/payouts"
          element={
            <ProtectedRoute role="admin">
              <AdminPayoutsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/bookings"
          element={
            <ProtectedRoute role="admin">
              <FinanceBookingsPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/accountants"
          element={
            <ProtectedRoute role="admin">
              <AdminAccountantsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/sessions"
          element={
            <ProtectedRoute role="admin">
              <AdminSessionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/teacher-sessions-report"
          element={
            <ProtectedRoute role="admin">
              <TeacherSessionsReportPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/employees"
          element={
            <ProtectedRoute role="admin">
              <EmployeesPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/payroll"
          element={
            <ProtectedRoute role="admin">
              <PayrollPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/payroll-report"
          element={
            <ProtectedRoute role="admin">
              <PayrollReportPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/academic-support-finance"
          element={
            <ProtectedRoute role="admin">
              <AcademicSupportFinancePage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/growth"
          element={
            <ProtectedRoute role="admin">
              <GrowthReportPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/visitor-analytics"
          element={
            <ProtectedRoute role="admin">
              <VisitorAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/platform-net-profit"
          element={
            <ProtectedRoute role="admin">
              <PlatformNetProfitPage variant="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/students-report"
          element={
            <ProtectedRoute role="admin">
              <StudentsReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/teacher-students-report"
          element={
            <ProtectedRoute role="admin">
              <TeacherStudentsReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/students-location-report"
          element={
            <ProtectedRoute role="admin">
              <StudentsLocationReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/teachers-location-report"
          element={
            <ProtectedRoute role="admin">
              <TeachersLocationReportPage />
            </ProtectedRoute>
          }
        />
        {/* لوحة المحاسب: مالية فقط — نفس صفحات الأدمن المالية بوضع variant="accountant" */}
        <Route
          path="/dashboard/accountant"
          element={<Navigate to="/dashboard/accountant/payouts" replace />}
        />
        <Route
          path="/dashboard/accountant/payouts"
          element={
            <ProtectedRoute role="accountant">
              <AdminPayoutsPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/bookings"
          element={
            <ProtectedRoute role="accountant">
              <FinanceBookingsPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/teacher-sessions-report"
          element={
            <ProtectedRoute role="accountant">
              <TeacherSessionsReportPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/employees"
          element={
            <ProtectedRoute role="accountant">
              <EmployeesPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/payroll"
          element={
            <ProtectedRoute role="accountant">
              <PayrollPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/payroll-report"
          element={
            <ProtectedRoute role="accountant">
              <PayrollReportPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/academic-support-finance"
          element={
            <ProtectedRoute role="accountant">
              <AcademicSupportFinancePage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/growth"
          element={
            <ProtectedRoute role="accountant">
              <GrowthReportPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accountant/platform-net-profit"
          element={
            <ProtectedRoute role="accountant">
              <PlatformNetProfitPage variant="accountant" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/notification-logs"
          element={
            <ProtectedRoute role="admin">
              <AdminNotificationLogsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/whatsapp-broadcasts"
          element={
            <ProtectedRoute role="admin">
              <AdminWhatsAppBroadcastsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/chat-unread-alerts"
          element={
            <ProtectedRoute role="admin">
              <AdminChatUnreadAlertsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/renewals"
          element={
            <ProtectedRoute role="admin">
              <AdminSubscriptionRenewalsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/legal-pages"
          element={
            <ProtectedRoute role="admin">
              <AdminLegalPagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/legal-pages/:slug"
          element={
            <ProtectedRoute role="admin">
              <AdminLegalPageEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/seo"
          element={
            <ProtectedRoute role="admin">
              <AdminSeoPagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/seo/:pageKey"
          element={
            <ProtectedRoute role="admin">
              <AdminSeoPageEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/content"
          element={
            <ProtectedRoute role="admin">
              <AdminPageContentListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/content/:pageKey"
          element={
            <ProtectedRoute role="admin">
              <AdminPageContentEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/student-import"
          element={
            <ProtectedRoute role="admin">
              <AdminStudentImportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/teacher-import"
          element={
            <ProtectedRoute role="admin">
              <AdminTeacherImportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/import-batches"
          element={
            <ProtectedRoute role="admin">
              <AdminImportBatchesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/settings"
          element={
            <ProtectedRoute role="admin">
              <AdminSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/calendar"
          element={
            <ProtectedRoute role="student">
              <CalendarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/actions"
          element={
            <ProtectedRoute role="student">
              <ActionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/sessions"
          element={
            <ProtectedRoute role="student">
              <SessionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/packages"
          element={
            <ProtectedRoute role="student">
              <PackagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/packages/:id"
          element={
            <ProtectedRoute role="student">
              <PackageDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/invoices"
          element={
            <ProtectedRoute role="student">
              <InvoicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/reviews"
          element={
            <ProtectedRoute role="student">
              <StudentReviewsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/settings"
          element={
            <ProtectedRoute role="student">
              <StudentSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/academic-support"
          element={
            <ProtectedRoute role="student">
              <AcademicSupporterBrowsePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/student/academic-support/:id"
          element={
            <ProtectedRoute role="student">
              <AcademicSupporterProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/supporter"
          element={
            <ProtectedRoute role="academic_support">
              <SupporterSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/supporter/packages"
          element={
            <ProtectedRoute role="academic_support">
              <SupporterPackagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/supporter/students"
          element={
            <ProtectedRoute role="academic_support">
              <SupporterStudentsPage />
            </ProtectedRoute>
          }
        />
        {/* المحادثات — مسار واحد لأطراف المحادثة الثلاثة (CHAT_ROLES في useChat.js) */}
        {["/dashboard/messages", "/dashboard/messages/:conversationId"].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              <ProtectedRoute role={["student", "teacher", "academic_support"]}>
                <MessagesPage />
              </ProtectedRoute>
            }
          />
        ))}
        <Route
          path="/dashboard/teacher/calendar"
          element={
            <ProtectedRoute role="teacher">
              <TeacherCalendarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/packages"
          element={
            <ProtectedRoute role="teacher">
              <TeacherPackagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/courses/:id"
          element={
            <ProtectedRoute role="teacher">
              <TeacherCourseDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/actions"
          element={
            <ProtectedRoute role="teacher">
              <ActionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/sessions"
          element={
            <ProtectedRoute role="teacher">
              <TeacherSessionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/sessions/:id"
          element={
            <ProtectedRoute role="teacher">
              <TeacherSessionDetailsPage />
            </ProtectedRoute>
          }
        />
        {/* تقييم جودة الجلسة — رابط برمز عشوائي يصل للطالب بإشعار انتهاء الجلسة أو من معلمه */}
        <Route
          path="/rate-session/:token"
          element={
            <ProtectedRoute role="student">
              <SessionQualityRatingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/admin/session-quality"
          element={
            <ProtectedRoute role="admin">
              <AdminSessionQualityRatingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/students"
          element={
            <ProtectedRoute role="teacher">
              <TeacherStudentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/students/:id"
          element={
            <ProtectedRoute role="teacher">
              <TeacherStudentDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/settings"
          element={
            <ProtectedRoute role="teacher">
              <TeacherSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/teacher/booking-requests"
          element={
            <ProtectedRoute role="teacher">
              <TeacherBookingRequestsPage />
            </ProtectedRoute>
          }
        />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ChunkErrorBoundary>
    </BrowserRouter>
  );
}
