import { useState } from "react";
import { Navigate, useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { ArrowRight, UserPlus, Tag } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { ListingDetailsCard } from "@/components/dashboard/admin/ListingDetailsCard";
import { ListingApprovalPanel } from "@/components/dashboard/admin/ListingApprovalPanel";
import { PackagePriceChangePanel } from "@/components/dashboard/admin/PackagePriceChangePanel";
import { ReasonModal } from "@/components/dashboard/admin/ReasonModal";
import { ManualBookingModal } from "@/components/dashboard/admin/ManualBookingModal";
import { PackageCouponsModal } from "@/components/dashboard/PackageCouponsModal";
import { ApiErrorList, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  useAdminListingDetail,
  useApproveListing,
  useRejectListing,
  useDisableListing,
  useEnableListing,
  useApprovePackagePriceChange,
  useRejectPackagePriceChange,
  useToggleFeaturedPackage,
  useCreateManualBooking,
  useCreateManualEnrollment,
} from "@/hooks/useAdminListings";
import { useT } from "@/hooks/useT";

export function AdminListingDetailPage() {
  const t = useT();
  const { user } = useAuth();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const kind = searchParams.get("kind");
  const navigate = useNavigate();
  const {
    data: listing,
    isLoading,
    isError,
    refetch,
  } = useAdminListingDetail(id, kind);
  const [modal, setModal] = useState(null); // 'reject' | 'rejectPriceChange'
  const [manualBookingOpen, setManualBookingOpen] = useState(false);
  const [manualBookingResult, setManualBookingResult] = useState(null);
  const [couponsOpen, setCouponsOpen] = useState(false);

  const approveListing = useApproveListing(id, kind);
  const rejectListing = useRejectListing(id, kind);
  const disableListing = useDisableListing(id, kind);
  const enableListing = useEnableListing(id, kind);
  const approvePriceChange = useApprovePackagePriceChange(id);
  const rejectPriceChange = useRejectPackagePriceChange(id);
  const toggleFeatured = useToggleFeaturedPackage(id);
  const createManualBooking = useCreateManualBooking();
  const createManualEnrollment = useCreateManualEnrollment();

  const isActing =
    approveListing.isPending ||
    rejectListing.isPending ||
    disableListing.isPending ||
    enableListing.isPending ||
    approvePriceChange.isPending ||
    rejectPriceChange.isPending ||
    toggleFeatured.isPending;
  const isBooking =
    createManualBooking.isPending || createManualEnrollment.isPending;

  if (!user) return <Navigate to="/login" replace />;

  const handleModalConfirm = (reason) => {
    if (modal === "reject") {
      rejectListing.mutate(
        { listingId: id, reason },
        { onSuccess: () => setModal(null) },
      );
    } else if (modal === "rejectPriceChange") {
      rejectPriceChange.mutate(
        { listingId: id, reason },
        { onSuccess: () => setModal(null) },
      );
    }
  };

  const activeModalMutation =
    modal === "reject" ? rejectListing : rejectPriceChange;
  const modalTitleKey = {
    reject: "rejectListingTitle",
    rejectPriceChange: "rejectPriceChangeTitle",
  }[modal];

  // التعطيل بلا نافذة سبب — الباك لا يحفظ سبباً له (لا عمود disabled_reason)
  const handleDisable = () => {
    if (!window.confirm(t("dashboard.adminListingDetail.disableConfirm"))) return;
    disableListing.mutate({ listingId: id });
  };
  const manualBookingMutation =
    listing?.kind === "course" ? createManualEnrollment : createManualBooking;

  const handleManualBookingConfirm = ({ studentId, reason, slots }) => {
    const payload = {
      student_id: studentId,
      reason,
      ...(slots ? { slots } : {}),
    };
    const mutation =
      listing.kind === "course" ? createManualEnrollment : createManualBooking;
    const args =
      listing.kind === "course"
        ? { courseId: id, payload }
        : { packageId: id, payload };

    mutation.mutate(args, {
      onSuccess: () => {
        setManualBookingOpen(false);
        setManualBookingResult(t("dashboard.adminManualBooking.success"));
      },
    });
  };

  return (
    <AdminDashboardLayout>
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/dashboard/admin/listings"
          className="flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-primary"
        >
          {t("dashboard.adminListingDetail.back")}
          <ArrowRight size={15} />
        </Link>

        <div className="flex items-center gap-2">
          {/* كوبونات الخصم متاحة فقط للباقات (لا الدورات) — نفس القيد المفروض في CreateCouponRequest بالباك اند */}
          {/* باقة مجانية: لا كوبونات — لا سعر يُخصم منه أصلاً */}
          {listing?.kind === "package" &&
            listing?.status === "active" &&
            !listing?.isTrial && (
              <button
                type="button"
                onClick={() => setCouponsOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-success px-4 py-2 text-sm font-medium text-success hover:bg-success-light"
              >
                <Tag size={16} />
                {t("dashboard.coupons.title")}
              </button>
            )}
          {listing?.status === "active" && (
            <button
              type="button"
              onClick={() => {
                setManualBookingResult(null);
                setManualBookingOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
            >
              <UserPlus size={16} />
              {t("dashboard.adminManualBooking.button")}
            </button>
          )}
        </div>
      </div>

      {manualBookingResult && (
        <div className="mb-4 rounded-2xl bg-success-light px-4 py-3 text-sm font-medium text-success">
          {manualBookingResult}
        </div>
      )}

      {/* التعطيل وإعادة التفعيل إجراءان مباشران بلا نافذة سبب — خطأ قاعدة العمل يُعرَض هنا */}
      {disableListing.isError && (
        <ApiErrorList error={disableListing.error} className="mb-4" />
      )}
      {enableListing.isError && (
        <ApiErrorList error={enableListing.error} className="mb-4" />
      )}
      {approvePriceChange.isError && (
        <ApiErrorList error={approvePriceChange.error} className="mb-4" />
      )}

      {!kind ? (
        <ErrorState message={t("dashboard.adminListingDetail.notFound")} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      ) : !listing ? (
        <ErrorState message={t("dashboard.adminListingDetail.notFound")} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ListingDetailsCard listing={listing} />
          <ListingApprovalPanel
            listing={listing}
            isActing={isActing}
            actions={{
              onApprove: (marginPercent) =>
                approveListing.mutate({ listingId: id, marginPercent }),
              onReject: () => setModal("reject"),
              onDisable: handleDisable,
              onEnable: () => enableListing.mutate({ listingId: id }),
              onToggleFeatured: () => toggleFeatured.mutate(id),
              onEditDetails: () =>
                navigate(`/dashboard/admin/listings/${id}/edit?kind=${kind}`),
            }}
          />
          {listing.pendingTeacherPrice != null && (
            <PackagePriceChangePanel
              listing={listing}
              isActing={isActing}
              onApprove={(marginPercent) =>
                approvePriceChange.mutate({ listingId: id, marginPercent })
              }
              onReject={() => setModal("rejectPriceChange")}
            />
          )}
        </div>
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

      {manualBookingOpen && (
        <ManualBookingModal
          listing={listing}
          isPending={isBooking}
          error={
            manualBookingMutation.isError ? manualBookingMutation.error : null
          }
          onConfirm={handleManualBookingConfirm}
          onClose={() => setManualBookingOpen(false)}
        />
      )}

      {couponsOpen && (
        <PackageCouponsModal
          packageId={id}
          packageTitle={listing?.title}
          onClose={() => setCouponsOpen(false)}
        />
      )}
    </AdminDashboardLayout>
  );
}
