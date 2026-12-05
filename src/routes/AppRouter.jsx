import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { HomePage } from "@/pages/HomePage";
import { SearchPage } from "@/pages/SearchPage";
import { TeachingTypePage } from "@/pages/TeachingTypePage";
import { AboutPage } from "@/pages/AboutPage";
import { LegalPage } from "@/pages/LegalPage";
import { LEGAL_PAGES, LEGAL_PAGE_SLUGS } from "@/lib/legalPages";
import { HowItWorksPage } from "@/pages/HowItWorksPage";
import { ContactPage } from "@/pages/ContactPage";
import { FavoritesPage } from "@/pages/FavoritesPage";
import { TeacherProfilePage } from "@/pages/TeacherProfilePage";
import { TeacherAllPackagesPage } from "@/pages/TeacherAllPackagesPage";
import { PaymentSuccessPage } from "@/pages/PaymentSuccessPage";
import { PaymentCancelPage } from "@/pages/PaymentCancelPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { RegisterTeacherPage } from "@/pages/RegisterTeacherPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { CompleteProfilePage } from "@/pages/CompleteProfilePage";
import { StudentDashboardPage } from "@/pages/StudentDashboardPage";
import { TeacherDashboardPage } from "@/pages/TeacherDashboardPage";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { AdminTeachersPage } from "@/pages/AdminTeachersPage";
import { AdminStudentsPage } from "@/pages/AdminStudentsPage";
import { AdminTeacherDetailPage } from "@/pages/AdminTeacherDetailPage";
import { AdminAcademicSupportersPage } from "@/pages/AdminAcademicSupportersPage";
import { AdminAcademicSupporterDetailPage } from "@/pages/AdminAcademicSupporterDetailPage";
import { AdminStudentDetailPage } from "@/pages/AdminStudentDetailPage";
import { AdminListingsPage } from "@/pages/AdminListingsPage";
import { AdminListingDetailPage } from "@/pages/AdminListingDetailPage";
import { AdminComplaintsPage } from "@/pages/AdminComplaintsPage";
import { AdminTaxonomyPage } from "@/pages/AdminTaxonomyPage";
import { AdminPayoutsPage } from "@/pages/AdminPayoutsPage";
import { FinanceBookingsPage } from "@/pages/FinanceBookingsPage";
import { AdminAccountantsPage } from "@/pages/AdminAccountantsPage";
import { TeacherSessionsReportPage } from "@/pages/TeacherSessionsReportPage";
import { EmployeesPage } from "@/pages/EmployeesPage";
import { PayrollPage } from "@/pages/PayrollPage";
import { PayrollReportPage } from "@/pages/PayrollReportPage";
import { AcademicSupportFinancePage } from "@/pages/AcademicSupportFinancePage";
import { PlatformNetProfitPage } from "@/pages/PlatformNetProfitPage";
import { GrowthReportPage } from "@/pages/GrowthReportPage";
import { StudentsReportPage } from "@/pages/StudentsReportPage";
import { StudentsLocationReportPage } from "@/pages/StudentsLocationReportPage";
import { AdminSessionsPage } from "@/pages/AdminSessionsPage";
import { AdminNotificationLogsPage } from "@/pages/AdminNotificationLogsPage";
import { AdminLegalPagesPage } from "@/pages/AdminLegalPagesPage";
import { AdminLegalPageEditorPage } from "@/pages/AdminLegalPageEditorPage";
import { AdminSeoPagesPage } from "@/pages/AdminSeoPagesPage";
import { AdminSeoPageEditorPage } from "@/pages/AdminSeoPageEditorPage";
import { AdminPageContentListPage } from "@/pages/AdminPageContentListPage";
import { AdminHeroImagesPage } from "@/pages/AdminHeroImagesPage";
import { AdminPageContentEditorPage } from "@/pages/AdminPageContentEditorPage";
import { AdminStudentImportPage } from "@/pages/AdminStudentImportPage";
import { AdminTeacherImportPage } from "@/pages/AdminTeacherImportPage";
import { AdminImportBatchesPage } from "@/pages/AdminImportBatchesPage";
import { AdminSettingsPage } from "@/pages/AdminSettingsPage";
import { CalendarPage } from "@/pages/CalendarPage";
import { TeacherCalendarPage } from "@/pages/TeacherCalendarPage";
import { SessionsPage } from "@/pages/SessionsPage";
import { ActionsPage } from "@/pages/ActionsPage";
import { PackagesPage } from "@/pages/PackagesPage";
import { PackageDetailsPage } from "@/pages/PackageDetailsPage";
import { InvoicesPage } from "@/pages/InvoicesPage";
import { StudentReviewsPage } from "@/pages/StudentReviewsPage";
import { StudentSettingsPage } from "@/pages/StudentSettingsPage";
import { TeacherPackagesPage } from "@/pages/TeacherPackagesPage";
import { TeacherSessionsPage } from "@/pages/TeacherSessionsPage";
import { TeacherSessionDetailsPage } from "@/pages/TeacherSessionDetailsPage";
import { SessionQualityRatingPage } from "@/pages/SessionQualityRatingPage";
import { AdminSessionQualityRatingsPage } from "@/pages/AdminSessionQualityRatingsPage";
import { TeacherCourseDetailsPage } from "@/pages/TeacherCourseDetailsPage";
import { TeacherStudentsPage } from "@/pages/TeacherStudentsPage";
import { TeacherSettingsPage } from "@/pages/TeacherSettingsPage";
import { TeacherBookingRequestsPage } from "@/pages/TeacherBookingRequestsPage";
import { TeacherStudentDetailsPage } from "@/pages/TeacherStudentDetailsPage";
import { SupporterSettingsPage } from "@/pages/SupporterSettingsPage";
import { SupporterPackagesPage } from "@/pages/SupporterPackagesPage";
import { SupporterStudentsPage } from "@/pages/SupporterStudentsPage";
import { AcademicSupporterBrowsePage } from "@/pages/AcademicSupporterBrowsePage";
import { AcademicSupporterProfilePage } from "@/pages/AcademicSupporterProfilePage";
import { CampaignRegisterPage } from "@/pages/CampaignRegisterPage";
import { CampaignOffersPage } from "@/pages/CampaignOffersPage";
import { AdminCampaignsPage } from "@/pages/AdminCampaignsPage";
import { MessagesPage } from "@/pages/MessagesPage";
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
        <Route path="/payments/success" element={<PaymentSuccessPage />} />
        <Route path="/payments/cancel" element={<PaymentCancelPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/teacher" element={<RegisterTeacherPage />} />
        {/* الحملة الإعلانية: صفحة الهبوط والتسجيل عامة، والعروض لحسابات الحملة */}
        <Route path="/campaign/:slug" element={<CampaignRegisterPage />} />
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
          path="/dashboard/admin/students-location-report"
          element={
            <ProtectedRoute role="admin">
              <StudentsLocationReportPage />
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
          path="/dashboard/admin/hero-images"
          element={
            <ProtectedRoute role="admin">
              <AdminHeroImagesPage />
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
    </BrowserRouter>
  );
}
