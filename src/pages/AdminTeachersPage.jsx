import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { FileSpreadsheet, PieChart, Plus, X } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { AdminTeachersFilterBar } from "@/components/dashboard/admin/AdminTeachersFilterBar";
import { AdminTeachersTable } from "@/components/dashboard/admin/AdminTeachersTable";
import { AddTeacherAccountModal } from "@/components/dashboard/admin/AddTeacherAccountModal";
import { Pagination } from "@/components/dashboard/Pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useAdminTeachers, useExportAdminTeachers, useTeachersExportColumns } from "@/hooks/useAdmin";
import { useTaxonomyList } from "@/hooks/useTaxonomy";
import { ExportColumnsModal } from "@/components/dashboard/admin/ExportColumnsModal";
import { saveBlob } from "@/lib/download";
import { useT } from "@/hooks/useT";

/** فلاتر "تقرير" (مش فلاتر يدوية بهاد الصفحة) — توصل بس عبر رابط جاهز من تقرير نمو المنصة */
const DRILLDOWN_FILTER_GROUPS = [
  { keys: ["subject_id"], prefixKey: "filterSubjectPrefix" },
  { keys: ["curriculum_id"], prefixKey: "filterCurriculumPrefix" },
  { keys: ["grade"], prefixKey: "filterGradePrefix" },
  { keys: ["joined_from", "joined_to"], prefixKey: "filterJoinedPrefix" },
  { keys: ["sessions_from", "sessions_to"], prefixKey: "filterSessionsPrefix" },
];

const PAGE_SIZE = 6;
const DEFAULT_FILTERS = {
  status: "",
  type: "",
  q: "",
  has_sessions: "",
  subject_id: "",
  joined_from: "",
  joined_to: "",
  sessions_from: "",
  sessions_to: "",
  curriculum_id: "",
  grade: "",
};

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
    has_sessions: searchParams.get("has_sessions") ?? DEFAULT_FILTERS.has_sessions,
    subject_id: searchParams.get("subject_id") ?? DEFAULT_FILTERS.subject_id,
    joined_from: searchParams.get("joined_from") ?? DEFAULT_FILTERS.joined_from,
    joined_to: searchParams.get("joined_to") ?? DEFAULT_FILTERS.joined_to,
    sessions_from: searchParams.get("sessions_from") ?? DEFAULT_FILTERS.sessions_from,
    sessions_to: searchParams.get("sessions_to") ?? DEFAULT_FILTERS.sessions_to,
    curriculum_id: searchParams.get("curriculum_id") ?? DEFAULT_FILTERS.curriculum_id,
    grade: searchParams.get("grade") ?? DEFAULT_FILTERS.grade,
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
  const { data: subjects = [] } = useTaxonomyList("subjects");
  const { data: curricula = [] } = useTaxonomyList("curricula");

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

  const clearFilterGroup = (keys) => {
    setFilters((prev) => {
      const next = { ...prev };
      keys.forEach((key) => {
        next[key] = "";
      });
      return next;
    });
    setPage(1);
  };

  // شرائح الفلاتر يلي ما إلها واجهة بهاد الصفحة — توصل بس مع رابط جاهز من
  // تقرير نمو المنصة (كبسة على مادة/منهج/صف)، فلازم تظهر بشكل واضح مع زر إزالة
  const activeDrilldownFilters = DRILLDOWN_FILTER_GROUPS.map((group) => {
    if (!group.keys.some((key) => filters[key])) return null;

    let label = "";
    if (group.keys[0] === "subject_id") {
      label = subjects.find((s) => String(s.id) === filters.subject_id)?.name_ar ?? filters.subject_id;
    } else if (group.keys[0] === "curriculum_id") {
      label = curricula.find((c) => String(c.id) === filters.curriculum_id)?.name_ar ?? filters.curriculum_id;
    } else if (group.keys[0] === "grade") {
      label = filters.grade;
    } else {
      label = `${filters[group.keys[0]] || "…"} → ${filters[group.keys[1]] || "…"}`;
    }

    return { ...group, label };
  }).filter(Boolean);

  if (filters.has_sessions) {
    activeDrilldownFilters.push({
      keys: ["has_sessions"],
      prefixKey: null,
      label: t(`dashboard.adminTeachers.hasSessions${filters.has_sessions === "yes" ? "Yes" : "No"}`),
    });
  }

  // مزامنة الفلاتر الحالية مع رابط الصفحة كي يبقى قابلاً للمشاركة وثابتاً
  // عند تحديث الصفحة — replace لا push، كي لا يتراكم سجل تصفّح بكل تغيير فلتر
  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.status) next.set("status", filters.status);
    if (filters.type) next.set("type", filters.type);
    if (filters.q) next.set("q", filters.q);
    if (filters.has_sessions) next.set("has_sessions", filters.has_sessions);
    if (filters.subject_id) next.set("subject_id", filters.subject_id);
    if (filters.joined_from) next.set("joined_from", filters.joined_from);
    if (filters.joined_to) next.set("joined_to", filters.joined_to);
    if (filters.sessions_from) next.set("sessions_from", filters.sessions_from);
    if (filters.sessions_to) next.set("sessions_to", filters.sessions_to);
    if (filters.curriculum_id) next.set("curriculum_id", filters.curriculum_id);
    if (filters.grade) next.set("grade", filters.grade);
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
            <Link
              to="/dashboard/admin/growth#growth-breakdowns"
              className="flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink hover:bg-line/30"
            >
              <PieChart size={16} className="text-primary" />
              {t("dashboard.adminTeachers.growthBreakdownLink")}
            </Link>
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

        {activeDrilldownFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-soft">
              {t("dashboard.adminTeachers.filteredFromReportNotice")}
            </span>
            {activeDrilldownFilters.map((chip) => (
              <span
                key={chip.keys.join("-")}
                className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
              >
                {chip.prefixKey && t(`dashboard.adminTeachers.${chip.prefixKey}`)} {chip.label}
                <button
                  type="button"
                  onClick={() => clearFilterGroup(chip.keys)}
                  aria-label={t("dashboard.adminTeachers.clearFilter")}
                  className="flex h-4 w-4 items-center justify-center rounded-full hover:bg-primary/20"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        {!isLoading && !isError && (
          <p className="text-right text-sm font-medium text-ink-soft">
            {t("dashboard.adminTeachers.resultsCount").replace("{count}", data?.total ?? 0)}
          </p>
        )}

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
