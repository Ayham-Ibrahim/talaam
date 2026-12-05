import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { HeroImagesManager } from "@/components/dashboard/admin/HeroImagesManager";
import { ApiErrorList, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { usePageContentSettings } from "@/hooks/useMeta";
import { useUpdatePageContent } from "@/hooks/useAdminSettings";
import { useT } from "@/hooks/useT";
import { PAGE_CONTENT_FIELDS } from "@/lib/pageContentFields";

const PAGE_LABELS = {
  home: "dashboard.adminPageContent.pages.home",
};

/** راجع pageContentFields.js (كتالوج الحقول) وPageContentController بالباك — نفس المفاتيح بالضبط */
export function AdminPageContentEditorPage() {
  const t = useT();
  const { user } = useAuth();
  const { pageKey } = useParams();
  const navigate = useNavigate();
  const { data: pageContents, isLoading, isError, refetch } = usePageContentSettings();
  const updatePageContent = useUpdatePageContent(pageKey);

  const [values, setValues] = useState({});
  const [successMessage, setSuccessMessage] = useState("");

  const groups = PAGE_CONTENT_FIELDS[pageKey];

  useEffect(() => {
    const current = pageContents?.[pageKey] ?? {};
    setValues(current);
  }, [pageContents, pageKey]);

  if (!user) return <Navigate to="/login" replace />;
  if (!groups) return <Navigate to="/dashboard/admin/content" replace />;

  const handleSave = () => {
    const content = {};
    for (const group of groups) {
      for (const field of group.fields) {
        const value = (values[field.key] ?? "").trim();
        content[field.key] = value || null;
      }
    }

    updatePageContent.mutate(content, {
      onSuccess: () => {
        setSuccessMessage(t("dashboard.adminPageContent.saveSuccess"));
        setTimeout(() => setSuccessMessage(""), 4000);
      },
    });
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t(PAGE_LABELS[pageKey] ?? pageKey)}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t("dashboard.adminPageContent.editorHint")}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard/admin/content")}
            className="flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-line/30"
          >
            <ArrowRight size={16} />
            {t("dashboard.adminPageContent.back")}
          </button>
        </div>

        {successMessage && (
          <div className="rounded-2xl bg-success-light px-4 py-3 text-sm font-medium text-success">{successMessage}</div>
        )}
        {updatePageContent.isError && <ApiErrorList error={updatePageContent.error} labelFor={() => null} />}

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : (
          <div className="flex flex-col gap-4">
            {pageKey === "home" && <HeroImagesManager />}

            {groups.map((group) => (
              <div key={group.group} className="rounded-2xl bg-white p-5 shadow-card">
                <h2 className="mb-4 text-right text-sm font-bold text-ink">{group.groupLabel}</h2>
                <div className="flex flex-col gap-4">
                  {group.fields.map((field) => (
                    <label key={field.key} className="flex flex-col gap-1.5 text-right">
                      <span className="text-xs font-semibold text-ink-soft">{field.label}</span>
                      {field.multiline ? (
                        <textarea
                          rows={3}
                          value={values[field.key] ?? ""}
                          onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                          maxLength={1000}
                          placeholder={field.defaultValue}
                          className="resize-y rounded-btn border border-line bg-surface p-3 text-sm leading-relaxed text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      ) : (
                        <input
                          type="text"
                          value={values[field.key] ?? ""}
                          onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                          maxLength={1000}
                          placeholder={field.defaultValue}
                          className="rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      )}
                      {field.defaultValue && (
                        <span className="text-xs text-ink-soft">
                          {t("dashboard.adminSeo.currentDefault")}: {field.defaultValue}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <button
              type="button"
              disabled={updatePageContent.isPending}
              onClick={handleSave}
              className="mr-auto rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {updatePageContent.isPending ? t("dashboard.adminPageContent.saving") : t("dashboard.adminPageContent.save")}
            </button>
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
