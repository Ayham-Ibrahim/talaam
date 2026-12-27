import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { FileSpreadsheet, Plus } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { AdminTeachersFilterBar } from "@/components/dashboard/admin/AdminTeachersFilterBar";
import { AdminTeachersTable } from "@/components/dashboard/admin/AdminTeachersTable";
import { AddTeacherAccountModal } from "@/components/dashboard/admin/AddTeacherAccountModal";
import { Pagination } from "@/components/dashboard/Pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useAdminTeachers, useExportAdminTeachers, useTeachersExportColumns } from "@/hooks/useAdmin";
import { ExportColumnsModal } from "@/components/dashboard/admin/ExportColumnsModal";
import { saveBlob } from "@/lib/download";
import { useT } from "@/hooks/useT";

const PAGE_SIZE = 6;
const DEFAULT_FILTERS = { status: "", type: "", q: "" };

export function AdminTeachersPage() {
  const t = useT();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  // يدعم الدخول المباشر برابط مُفلتَر مسبقاً/مُشارَك (مثلاً ?status=verified) —
  // القيمة الأولية فقط عبر lazy init، نفس نمط SearchPage
  const [filters, setFilters] = useState(() => ({
    status: searchParams.get("status") ?? DEFAULT_FILTERS.status,
    type: searchParams.get("type") ?? DEFAULT_FILTERS.type,
    q: searchParams.get("q") ?? DEFAULT_FILTERS.q,
  }));
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get("page"));
    return Number.isInteger(p) && p > 0 ? p : 1;
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const { data, isLoading, isError, refetch } = useAdminTeachers({
    ...filters,
    page,
    per_page: PAGE_SIZE,
  });
  const [showExportModal, setShowExportModal] = useState(false);
  const exportColumns = useTeachersExportColumns(showExportModal);
  const exportTeachers = useExportAdminTeachers();

  // الملف بنفس الفلاتر الظاهرة (الحالة، النوع، البحث) — كل الصفحات لا الصفحة الحالية فقط
  const handleExport = (columns) =>
    exportTeachers.mutate(
      { ...filters, columns },
      {
        onSuccess: (blob) => {
          saveBlob(blob, "teachers.xlsx");
          setShowExportModal(false);
        },
      },
    );

  const handleAddSuccess = () => {
    setSuccessMessage(t("dashboard.adminTeachers.addSuccess"));
    setTimeout(() => setSuccessMessage(""), 4000);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  // مزامنة الفلاتر الحالية مع رابط الصفحة كي يبقى قابلاً للمشاركة وثابتاً
  // عند تحديث الصفحة — replace لا push، كي لا يتراكم سجل تصفّح بكل تغيير فلتر
  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.status) next.set("status", filters.status);
    if (filters.type) next.set("type", filters.type);
    if (filters.q) next.set("q", filters.q);
    if (page > 1) next.set("page", String(page));
    setSearchParams(next, { replace: true });
  }, [filters, page, setSearchParams]);

  if (!user) return <Navigate to="/login" replace />;

  const teachers = data?.data ?? [];
  const totalPages = data?.lastPage ?? 1;
  const currentPage = data?.currentPage ?? page;

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">
              {t("dashboard.adminTeachers.title")}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              {t("dashboard.adminTeachers.subtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportTeachers.reset();
                setShowExportModal(true);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30 disabled:opacity-50"
            >
              <FileSpreadsheet size={16} className="text-success" />
              {t("dashboard.adminTeachers.exportExcel")}
            </button>
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
            >
              <Plus size={16} />
              {t("dashboard.adminTeachers.addTeacher")}
            </button>
          </div>
        </div>

        {successMessage && (
          <div className="rounded-2xl bg-success-light px-4 py-3 text-sm font-medium text-success">
            {successMessage}
          </div>
        )}

        <AdminTeachersFilterBar
          filters={filters}
          onChange={handleFilterChange}
        />

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        ) : teachers.length === 0 ? (
          <EmptyState title={t("dashboard.adminTeachers.empty")} />
        ) : (
          <>
            <AdminTeachersTable teachers={teachers} />
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onChange={setPage}
            />
          </>
        )}
      </div>

      {showAddModal && (
        <AddTeacherAccountModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handleAddSuccess}
        />
      )}
      {showExportModal && (
        <ExportColumnsModal
          title={t("dashboard.adminTeachers.exportTitle")}
          columns={exportColumns.data}
          isLoading={exportColumns.isLoading}
          storageKey="taalam-export-columns:teachers"
          isPending={exportTeachers.isPending}
          error={exportTeachers.isError ? exportTeachers.error : null}
          onExport={handleExport}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </AdminDashboardLayout>
  );
}
