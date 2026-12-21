import { useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { Plus, Upload } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { TaxonomyTypeTabs } from "@/components/dashboard/admin/TaxonomyTypeTabs";
import { TaxonomyTable } from "@/components/dashboard/admin/TaxonomyTable";
import { TaxonomyFormModal } from "@/components/dashboard/admin/TaxonomyFormModal";
import { ConfirmModal } from "@/components/dashboard/admin/ConfirmModal";
import { CurriculumSubjectManager } from "@/components/dashboard/admin/CurriculumSubjectManager";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import {
  useTaxonomyItems,
  useCreateTaxonomyItem,
  useUpdateTaxonomyItem,
  useDeleteTaxonomyItem,
  useImportSubjects,
} from "@/hooks/useAdminTaxonomy";
import { TAXONOMY_TYPES, EDUCATION_TYPE_LABELS } from "@/mocks/adminTaxonomy.mock";
import { useT } from "@/hooks/useT";

// تابات فرعية داخل تاب "المواد" بس — جدولها كبير (163+ مادة) وبيخلط مدرسي/جامعي/تدريبي سوا
const SUBJECTS_EDUCATION_TABS = [
  { key: "all", label: "الكل" },
  { key: "school", label: EDUCATION_TYPE_LABELS.school },
  { key: "university", label: EDUCATION_TYPE_LABELS.university },
  { key: "training", label: EDUCATION_TYPE_LABELS.training },
];

export function AdminTaxonomyPage() {
  const t = useT();
  const { user } = useAuth();
  const [activeType, setActiveType] = useState(TAXONOMY_TYPES[0].key);
  const [formItem, setFormItem] = useState(undefined); // undefined = closed, null = add, object = edit
  const [deleteItem, setDeleteItem] = useState(null);
  const [subjectsEducationType, setSubjectsEducationType] = useState("school");

  // استيراد دفعي من إكسل — تاب "المواد" فقط
  const importSubjects = useImportSubjects();
  const subjectsFileInputRef = useRef(null);
  const [importResult, setImportResult] = useState(null);
  const handleImportClick = () => subjectsFileInputRef.current?.click();
  const handleImportFileSelected = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportResult(null);
    importSubjects.mutate(file, { onSuccess: setImportResult });
  };

  const typeConfig = TAXONOMY_TYPES.find((tp) => tp.key === activeType);
  const isCustomType = !!typeConfig?.isCustom;
  // جدول "تصنيف المناهج" شكله خاص (CurriculumSubjectManager) وليس GET/POST /taxonomy/{type}
  // العام — نعطّل هاي الكويريز/mutations له كي لا تضرب endpoint غير موجود بالباك اند
  const {
    data: items,
    isLoading,
    isError,
    refetch,
  } = useTaxonomyItems(isCustomType ? null : activeType);

  const isSubjects = activeType === "subjects";
  const visibleItems =
    isSubjects && items && subjectsEducationType !== "all"
      ? items.filter((item) => item.education_type === subjectsEducationType)
      : items;

  const createItem = useCreateTaxonomyItem(isCustomType ? null : activeType);
  const updateItem = useUpdateTaxonomyItem(isCustomType ? null : activeType);
  const deleteItemMutation = useDeleteTaxonomyItem(isCustomType ? null : activeType);
  const isActing = createItem.isPending || updateItem.isPending;
  const activeMutation = formItem ? updateItem : createItem;
  const saveError = activeMutation.isError ? activeMutation.error : null;

  if (!user) return <Navigate to="/login" replace />;

  const handleSave = (payload) => {
    if (formItem) {
      updateItem.mutate(
        { id: formItem.id, payload },
        { onSuccess: () => setFormItem(undefined) },
      );
    } else {
      createItem.mutate(payload, { onSuccess: () => setFormItem(undefined) });
    }
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">
              {t("dashboard.adminTaxonomy.title")}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              {t("dashboard.adminTaxonomy.subtitle")}
            </p>
          </div>
          {!isCustomType && (
            <div className="flex items-center gap-2">
              {activeType === "subjects" && (
                <>
                  <button
                    type="button"
                    onClick={handleImportClick}
                    disabled={importSubjects.isPending}
                    className="flex items-center gap-1.5 rounded-xl border border-primary/50 px-4 py-2.5 text-sm font-medium text-primary hover:bg-primary/5 disabled:opacity-50"
                  >
                    <Upload size={16} />
                    {importSubjects.isPending ? "جارٍ الاستيراد…" : "استيراد من إكسل"}
                  </button>
                  <input
                    ref={subjectsFileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleImportFileSelected}
                  />
                </>
              )}
              <button
                type="button"
                onClick={() => setFormItem(null)}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
              >
                <Plus size={16} />
                {t("dashboard.adminTaxonomy.addTitle")}
              </button>
            </div>
          )}
        </div>

        <TaxonomyTypeTabs active={activeType} onChange={setActiveType} />

        {isSubjects && (
          <div className="flex items-center gap-1.5">
            {SUBJECTS_EDUCATION_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubjectsEducationType(tab.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  subjectsEducationType === tab.key ? "bg-ink text-white" : "border border-line bg-white text-ink-soft hover:bg-line/30"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {activeType === "subjects" && (importSubjects.isError || importResult) && (
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-[#F7F8FA] p-3">
            {importSubjects.isError && (
              <p className="text-sm font-semibold text-accent-pink">
                {importSubjects.error?.response?.data?.message || "فشل الاستيراد — تأكد من صيغة الملف"}
              </p>
            )}
            {importResult && (
              <>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-pill bg-[#E7F7EC] px-2.5 py-1 text-[#1E8E3E]">أُضيف: {importResult.imported}</span>
                  <span className="rounded-pill bg-[#EEF2FF] px-2.5 py-1 text-[#4338CA]">موجود مسبقاً: {importResult.skipped_existing}</span>
                  <span className="rounded-pill bg-[#FDECEC] px-2.5 py-1 text-accent-pink">فشل: {importResult.failed}</span>
                </div>
                {importResult.errors?.length > 0 && (
                  <div className="flex max-h-48 flex-col gap-1 overflow-y-auto text-xs text-ink-soft">
                    {importResult.errors.map((e) => (
                      <p key={e.row}>
                        صف {e.row}: {Object.values(e.errors).flat().join(" — ")}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {isCustomType ? (
          <CurriculumSubjectManager />
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-2xl" />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <EmptyState title={t("dashboard.adminTaxonomy.empty")} />
        ) : (
          <TaxonomyTable
            items={visibleItems}
            typeConfig={typeConfig}
            onEdit={setFormItem}
            onDelete={setDeleteItem}
          />
        )}
      </div>

      {formItem !== undefined && (
        <TaxonomyFormModal
          typeConfig={typeConfig}
          item={formItem}
          isPending={isActing}
          error={saveError}
          onSave={handleSave}
          onClose={() => setFormItem(undefined)}
          defaultEducationType={isSubjects && subjectsEducationType !== "all" ? subjectsEducationType : "school"}
        />
      )}

      {deleteItem && (
        <ConfirmModal
          title={t("dashboard.adminTaxonomy.deleteTitle")}
          message={deleteItem.name_ar}
          confirmLabel={t("dashboard.adminTaxonomy.delete")}
          cancelLabel={t("dashboard.adminTaxonomy.cancel")}
          isPending={deleteItemMutation.isPending}
          onConfirm={() =>
            deleteItemMutation.mutate(deleteItem.id, {
              onSuccess: () => setDeleteItem(null),
            })
          }
          onClose={() => setDeleteItem(null)}
        />
      )}
    </AdminDashboardLayout>
  );
}
