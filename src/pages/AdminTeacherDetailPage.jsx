import { useState } from "react";
import { Navigate, useParams, useSearchParams, Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { TeacherProfileSummaryCard } from "@/components/dashboard/admin/TeacherProfileSummaryCard";
import { AdminTeacherProfileEditor } from "@/components/dashboard/admin/AdminTeacherProfileEditor";
import { VerificationDocumentsList } from "@/components/dashboard/admin/VerificationDocumentsList";
import { TeacherBadgesPanel } from "@/components/dashboard/admin/TeacherBadgesPanel";
import { TeacherReviewsPanel } from "@/components/dashboard/admin/TeacherReviewsPanel";
import { ReasonModal } from "@/components/dashboard/admin/ReasonModal";
import { AdminSessionsPanel } from "@/components/dashboard/admin/AdminSessionsPanel";
import { TeacherAcademicSupportPanel } from "@/components/dashboard/admin/TeacherAcademicSupportPanel";
import { TeacherCampaignPackagesPanel } from "@/components/dashboard/admin/TeacherCampaignPackagesPanel";
import { TeacherFlexiblePackagesPanel } from "@/components/dashboard/admin/TeacherFlexiblePackagesPanel";
import { ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  useAdminTeacherDetail,
  useApproveTeacher,
  useRejectTeacher,
  useSuspendTeacher,
  useReactivateTeacher,
  useApproveDocument,
  useRejectDocument,
  useDocumentDownloadUrl,
  useGrantBadge,
  useRevokeBadge,
} from "@/hooks/useAdmin";
import { useT } from "@/hooks/useT";

const TABS = ["overview", "profile", "sessions", "academicSupport", "flexiblePackages", "campaignPackages"];

export function AdminTeacherDetailPage() {
  const t = useT();
  const { user } = useAuth();
  const { id } = useParams();
  const { data, isLoading, isError, refetch } = useAdminTeacherDetail(id);
  const [modal, setModal] = useState(null); // { type: 'rejectTeacher' | 'suspendTeacher' | 'rejectDocument', documentId? }
  // ?tab=sessions — قادم من زر "الجلسات" بجدول المعلمين
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() =>
    TABS.includes(searchParams.get("tab")) ? searchParams.get("tab") : "overview",
  );
  // باقات الدعم الأكاديمي للمدرس الجامعي حصراً
  const isUniversityTeacher = data?.teacher?.type === "university";
  const tabs = isUniversityTeacher ? TABS : TABS.filter((tab) => tab !== "academicSupport");

  const approveTeacher = useApproveTeacher(id);
  const rejectTeacher = useRejectTeacher(id);
  const suspendTeacher = useSuspendTeacher(id);
  const reactivateTeacher = useReactivateTeacher(id);
  const approveDocument = useApproveDocument(id);
  const rejectDocument = useRejectDocument(id);
  const documentDownloadUrl = useDocumentDownloadUrl();
  const grantBadge = useGrantBadge(id);
  const revokeBadge = useRevokeBadge(id);

  /**
   * يفتح تبويباً فارغاً فوراً ضمن نفس نداء المستخدم (قبل انتظار الشبكة) كي لا
   * يحجبه المتصفح كنافذة منبثقة، ثم يوجّهه للرابط الموقَّع بعد وصوله. بلا
   * noopener عمداً — تلك الخاصية تجعل المتصفح يُعيد null دائماً فلا نملك
   * مرجعاً لإعادة التوجيه لاحقاً؛ الوجهة رابط موقَّع من الباك نفسه لا محتوى خارجي.
   */
  const handleViewFile = (documentId) => {
    const newTab = window.open("", "_blank");
    documentDownloadUrl.mutate(documentId, {
      onSuccess: (url) => {
        if (newTab) newTab.location.href = url;
      },
      onError: () => newTab?.close(),
    });
  };

  const isActing =
    approveTeacher.isPending ||
    rejectTeacher.isPending ||
    suspendTeacher.isPending ||
    reactivateTeacher.isPending ||
    approveDocument.isPending ||
    rejectDocument.isPending ||
    grantBadge.isPending ||
    revokeBadge.isPending;

  if (!user) return <Navigate to="/login" replace />;

  const handleModalConfirm = (reason) => {
    if (modal?.type === "rejectTeacher") {
      rejectTeacher.mutate(
        { teacherId: id, reason },
        { onSuccess: () => setModal(null) },
      );
    } else if (modal?.type === "suspendTeacher") {
      suspendTeacher.mutate(
        { teacherId: id, reason },
        { onSuccess: () => setModal(null) },
      );
    } else if (modal?.type === "rejectDocument") {
      rejectDocument.mutate(
        { documentId: modal.documentId, reason },
        { onSuccess: () => setModal(null) },
      );
    }
  };

  const modalTitleKey =
    modal?.type === "rejectTeacher"
      ? "rejectTeacherTitle"
      : modal?.type === "suspendTeacher"
        ? "suspendTeacherTitle"
        : "rejectDocumentTitle";

  const activeModalMutation =
    modal?.type === "rejectTeacher"
      ? rejectTeacher
      : modal?.type === "suspendTeacher"
        ? suspendTeacher
        : rejectDocument;
  const teacherActionError = approveTeacher.isError
    ? approveTeacher.error
    : reactivateTeacher.isError
      ? reactivateTeacher.error
      : null;

  return (
    <AdminDashboardLayout>
      <div className="mb-4 flex justify-end">
        <Link
          to="/dashboard/admin/teachers"
          className="flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-primary"
        >
          {t("dashboard.adminTeacherDetail.back")}
          <ArrowRight size={15} />
        </Link>
      </div>

      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      ) : !data?.teacher ? (
        <ErrorState message={t("dashboard.adminTeacherDetail.notFound")} />
      ) : (
        <>
          <div className="mb-6 flex justify-end gap-2 border-b border-line/60">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
                  activeTab === tab
                    ? "border-primary text-primary"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                {t(`dashboard.adminTeacherDetail.tabs.${tab}`)}
              </button>
            ))}
          </div>

          {activeTab === "overview" ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_3fr]">
              <div className="flex flex-col gap-6">
                <TeacherProfileSummaryCard
                  teacher={data.teacher}
                  isActing={isActing}
                  actionError={teacherActionError}
                  actions={{
                    onApprove: () => approveTeacher.mutate(id),
                    onReject: () => setModal({ type: "rejectTeacher" }),
                    onSuspend: () => setModal({ type: "suspendTeacher" }),
                    onReactivate: () => reactivateTeacher.mutate(id),
                  }}
                />
                <TeacherBadgesPanel
                  awards={data.badgeAwards}
                  catalog={data.badgeCatalog}
                  isActing={isActing}
                  onGrant={(badgeId) => grantBadge.mutate(badgeId)}
                  onRevoke={(awardId) => revokeBadge.mutate(awardId)}
                />
                <TeacherReviewsPanel
                  teacherId={id}
                  ratingAvg={data.teacher.ratingAvg}
                  reviewsCount={data.teacher.reviewsCount}
                />
              </div>

              <div>
                <h3 className="mb-3 text-right text-base font-bold text-ink">
                  {t("dashboard.adminTeacherDetail.documentsTitle")}
                </h3>
                <VerificationDocumentsList
                  documents={data.documents}
                  isActing={isActing}
                  isLoadingFile={documentDownloadUrl.isPending}
                  onApprove={(documentId) => approveDocument.mutate(documentId)}
                  onReject={(documentId) =>
                    setModal({ type: "rejectDocument", documentId })
                  }
                  onViewFile={handleViewFile}
                />
              </div>
            </div>
          ) : activeTab === "profile" ? (
            <AdminTeacherProfileEditor
              teacherId={id}
              teacher={data.teacher}
              documents={data.documents}
            />
          ) : activeTab === "academicSupport" && isUniversityTeacher ? (
            <TeacherAcademicSupportPanel
              teacherId={id}
              supporterId={data.teacher.academicSupporterId}
            />
          ) : activeTab === "flexiblePackages" ? (
            <TeacherFlexiblePackagesPanel teacherId={id} teacher={data.teacher} />
          ) : activeTab === "campaignPackages" ? (
            <TeacherCampaignPackagesPanel teacherId={id} teacher={data.teacher} />
          ) : (
            <AdminSessionsPanel teacherId={id} />
          )}
        </>
      )}

      {modal && (
        <ReasonModal
          titleKey={modalTitleKey}
          isPending={isActing}
          error={activeModalMutation.isError ? activeModalMutation.error : null}
          onConfirm={handleModalConfirm}
          onClose={() => setModal(null)}
        />
      )}
    </AdminDashboardLayout>
  );
}
