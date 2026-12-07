import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, FileSpreadsheet } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { ApiErrorList, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useSeoSettings } from "@/hooks/useMeta";
import { useUpdateSeoSetting, useImportSeoKeywords } from "@/hooks/useAdminSettings";
import { useT } from "@/hooks/useT";
import { SEO_PAGES } from "@/lib/seoPages";

const KEYWORDS_IMPORT_EXTENSIONS = [".csv", ".xlsx", ".xls"];
const KEYWORDS_IMPORT_MAX_SIZE_BYTES = 5 * 1024 * 1024; // يطابق max:5120 بـ ImportSeoKeywordsRequest

/** راجع Seo.jsx (التطبيق الفعلي للـ override) وUpdateSeoSettingRequest بالباك — نفس الحقول بالضبط */
export function AdminSeoPageEditorPage() {
  const t = useT();
  const { user } = useAuth();
  const { pageKey } = useParams();
  const navigate = useNavigate();
  const { data: seoSettings, isLoading, isError, refetch } = useSeoSettings();
  const updateSeoSetting = useUpdateSeoSetting(pageKey);
  const importKeywords = useImportSeoKeywords(pageKey);
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [ogImage, setOgImage] = useState("");
  const [noindex, setNoindex] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [importFileError, setImportFileError] = useState("");
  const [importResult, setImportResult] = useState(null);

  useEffect(() => {
    const current = seoSettings?.[pageKey];
    setTitle(current?.title ?? "");
    setDescription(current?.description ?? "");
    setKeywords(current?.keywords ?? "");
    setOgImage(current?.ogImage ?? "");
    setNoindex(current?.noindex ?? false);
  }, [seoSettings, pageKey]);

  if (!user) return <Navigate to="/login" replace />;

  const page = SEO_PAGES[pageKey];
  if (!page) return <Navigate to="/dashboard/admin/seo" replace />;

  const handleImportFile = (file) => {
    if (!file) return;

    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    setImportResult(null);

    if (!KEYWORDS_IMPORT_EXTENSIONS.includes(ext)) {
      setImportFileError(t("dashboard.adminSeo.importKeywordsFileTypeError"));
      return;
    }
    if (file.size > KEYWORDS_IMPORT_MAX_SIZE_BYTES) {
      setImportFileError(t("dashboard.adminSeo.importKeywordsFileSizeError"));
      return;
    }

    setImportFileError("");
    importKeywords.mutate(file, {
      onSuccess: (result) => {
        setKeywords(result.keywords ?? "");
        setImportResult(result);
      },
    });
  };

  const handleSave = () => {
    updateSeoSetting.mutate(
      {
        title: title.trim() || null,
        description: description.trim() || null,
        keywords: keywords.trim() || null,
        og_image: ogImage.trim() || null,
        noindex,
      },
      {
        onSuccess: () => {
          setSuccessMessage(t("dashboard.adminSeo.saveSuccess"));
          setTimeout(() => setSuccessMessage(""), 4000);
        },
      },
    );
  };

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="text-right">
            <h1 className="text-xl font-bold text-ink">{t(page.titleKey)}</h1>
            <p className="mt-1 text-sm text-ink-soft">{t("dashboard.adminSeo.editorHint")}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard/admin/seo")}
            className="flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink-soft hover:bg-line/30"
          >
            <ArrowRight size={16} />
            {t("dashboard.adminSeo.back")}
          </button>
        </div>

        {successMessage && (
          <div className="rounded-2xl bg-success-light px-4 py-3 text-sm font-medium text-success">{successMessage}</div>
        )}
        {updateSeoSetting.isError && <ApiErrorList error={updateSeoSetting.error} labelFor={() => null} />}

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl bg-white p-5 shadow-card">
              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-right">
                  <span className="text-xs font-semibold text-ink-soft">{t("dashboard.adminSeo.pageTitleLabel")}</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={200}
                    placeholder={page.defaultTitle ?? ""}
                    className="rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {page.defaultTitle && (
                    <span className="text-xs text-ink-soft">
                      {t("dashboard.adminSeo.currentDefault")}: {page.defaultTitle}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-right">
                  <span className="text-xs font-semibold text-ink-soft">{t("dashboard.adminSeo.descriptionLabel")}</span>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={500}
                    placeholder={page.defaultDescription ?? ""}
                    className="resize-y rounded-btn border border-line bg-surface p-3 text-sm leading-relaxed text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {page.defaultDescription && (
                    <span className="text-xs text-ink-soft">
                      {t("dashboard.adminSeo.currentDefault")}: {page.defaultDescription}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-right">
                  <span className="text-xs font-semibold text-ink-soft">{t("dashboard.adminSeo.keywordsLabel")}</span>
                  <textarea
                    rows={4}
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    maxLength={20000}
                    placeholder="معلم خصوصي, رياضيات, الإمارات"
                    className="resize-y rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <span className="text-xs text-ink-soft">{t("dashboard.adminSeo.keywordsHint")}</span>

                  <div className="mt-1 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line bg-canvas p-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={importKeywords.isPending}
                      className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-line/20 disabled:opacity-50"
                    >
                      <FileSpreadsheet size={14} />
                      {importKeywords.isPending
                        ? t("dashboard.adminSeo.importingKeywords")
                        : t("dashboard.adminSeo.importKeywordsButton")}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={KEYWORDS_IMPORT_EXTENSIONS.join(",")}
                      className="hidden"
                      onChange={(e) => {
                        handleImportFile(e.target.files?.[0] ?? null);
                        e.target.value = "";
                      }}
                    />
                    <span className="text-xs text-ink-soft">{t("dashboard.adminSeo.importKeywordsHint")}</span>
                  </div>

                  {importFileError && <span className="text-xs text-accent-pink">{importFileError}</span>}
                  {importKeywords.isError && (
                    <span className="text-xs text-accent-pink">
                      {importKeywords.error?.message || t("dashboard.adminSeo.importKeywordsFailed")}
                    </span>
                  )}
                  {importResult && (
                    <span className="text-xs text-success">
                      {t("dashboard.adminSeo.importKeywordsSuccess")
                        .replace("{added}", importResult.added)
                        .replace("{duplicates}", importResult.duplicates)}
                    </span>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 text-right">
                  <span className="text-xs font-semibold text-ink-soft">{t("dashboard.adminSeo.ogImageLabel")}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={ogImage}
                    onChange={(e) => setOgImage(e.target.value)}
                    placeholder="https://..."
                    className="rounded-btn border border-line bg-surface p-2.5 text-left text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>

                <label className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={noindex}
                    onChange={(e) => setNoindex(e.target.checked)}
                    className="h-4 w-4 rounded border-line text-primary focus:ring-primary/20"
                  />
                  {t("dashboard.adminSeo.noindexLabel")}
                </label>
              </div>
            </div>

            <button
              type="button"
              disabled={updateSeoSetting.isPending}
              onClick={handleSave}
              className="mr-auto rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {updateSeoSetting.isPending ? t("dashboard.adminSeo.saving") : t("dashboard.adminSeo.save")}
            </button>
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  );
}
