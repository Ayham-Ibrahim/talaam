import { Navigate, useParams, useSearchParams, useNavigate } from "react-router-dom";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { EditApprovedPackageModal } from "@/components/dashboard/EditApprovedPackageModal";
import { useAuth } from "@/hooks/useAuth";

/** تعديل تفاصيل باقة معتمدة من طرف الأدمن — صفحة كاملة لا مودال، نفس فورم المعلم (EditApprovedPackageModal) */
export function AdminListingEditPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const kind = searchParams.get("kind");
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;

  // التعديل من هون للباقات فقط (نفس قيد PackagePolicy::updateApproved) — الدورات ترجع لصفحة التفاصيل
  if (kind !== "package") {
    return (
      <Navigate
        to={`/dashboard/admin/listings/${id}?kind=${kind ?? ""}`}
        replace
      />
    );
  }

  return (
    <AdminDashboardLayout>
      <EditApprovedPackageModal
        packageId={id}
        onClose={() => navigate(`/dashboard/admin/listings/${id}?kind=package`)}
      />
    </AdminDashboardLayout>
  );
}
