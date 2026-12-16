import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, FileSpreadsheet, TriangleAlert } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { SeoKeywordsInput } from "@/components/dashboard/admin/SeoKeywordsInput";
import { ApiErrorList, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useSeoSettings } from "@/hooks/useMeta";
import { useUpdateSeoSetting, useImportSeoKeywords } from "@/hooks/useAdminSettings";
import { useT } from "@/hooks/useT";
import { SEO_PAGES } from "@/lib/seoPages";
import { addKeywords, joinKeywords, parseKeywords } from "@/lib/seoKeywords";
import { auditSeoInput, SEO_TITLE_MAX_LENGTH, SEO_DESCRIPTION_MAX_LENGTH } from "@/lib/seoValidation";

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
  const [keywords, setKeywords] = useState([]);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [ogImage, setOgImage] = useState("");
  const [noindex, setNoindex] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [importFileError, setImportFileError] = useState("");
  const [importResult, setImportResult] = useState(null);

  useEffect(() => {
    const current = seoSettings?.[pageKey];
    setTitle(current?.title ?? "");
    setDescription(current?.description ?? "");
    setKeywords(parseKeywords(current?.keywords));
    setKeywordDraft("");
    setOgImage(current?.ogImage ?? "");
    setNoindex(current?.noindex ?? false);
  }, [seoSettings, pageKey]);

  const page = SEO_PAGES[pageKey];

  // فحص تلقائي حيّ لعنوان/وصف السيو مقابل H1 والفقرة الأولى الحقيقيين لهذه
  // الصفحة (راجع lib/seoValidation.js) — تنبيهات إرشادية فقط، لا يمنع الحفظ
  const { warnings: seoWarnings, pageKeywords } = useMemo(
    () => auditSeoInput({ h1: page?.h1, firstParagraph: page?.firstParagraph, title, description }),
    [page, title, description],
  );

  if (!user) return <Navigate to="/login" replace />;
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
        setKeywords(parseKeywords(result.keywords));
        setImportResult(result);
      },
    });
  };

  const handleSave = () => {
    // كلمة كُتبت ولم يُضغط Enter بعدها تُحفظ أيضاً
    const allKeywords = addKeywords(keywords, keywordDraft);
    setKeywords(allKeywords);
    setKeywordDraft("");

    updateSeoSetting.mutate(
      {
        title: title.trim() || null,
        description: description.trim() || null,
        keywords: joinKeywords(allKeywords) || null,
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
            {pageKeywords.length > 0 && (
              <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 text-right">
                <p className="text-xs font-semibold text-ink">الكلمات المفتاحية المستخرجة من عنوان هذه الصفحة الفعلي وفقرتها الأولى</p>
                <p className="mt-1 text-xs text-ink-soft">حاول تضمين بعضها بعنوان ووصف السيو أدناه كي يبقيا قريبين من محتوى الصفحة الحقيقي:</p>
                <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                  {pageKeywords.map((word) => (
                    <span key={word} className="rounded-pill bg-white px-2.5 py-1 text-xs font-medium text-primary shadow-sm">
                      {word}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-white p-5 shadow-card">
              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-right">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-soft">{t("dashboard.adminSeo.pageTitleLabel")}</span>
                    <span className={`text-xs font-semibold ${title.length > SEO_TITLE_MAX_LENGTH ? "text-accent-pink" : "text-ink-soft"}`}>
                      {title.length}/{SEO_TITLE_MAX_LENGTH}
                    </span>
                  </div>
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
                  {seoWarnings
                    .filter((w) => w.field === "title")
                    .map((w, i) => (
                      <span key={i} className="flex items-start gap-1.5 rounded-lg bg-[#FFF7E6] px-3 py-2 text-xs text-[#9A6700]">
                        <TriangleAlert size={14} className="mt-0.5 shrink-0" />
                        {w.message}
                      </span>
                    ))}
                </label>

                <label className="flex flex-col gap-1.5 text-right">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-soft">{t("dashboard.adminSeo.descriptionLabel")}</span>
                    <span
                      className={`text-xs font-semibold ${description.length > SEO_DESCRIPTION_MAX_LENGTH ? "text-accent-pink" : "text-ink-soft"}`}
                    >
                      {description.length}/{SEO_DESCRIPTION_MAX_LENGTH}
                    </span>
                  </div>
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
                  {seoWarnings
                    .filter((w) => w.field === "description")
                    .map((w, i) => (
                      <span key={i} className="flex items-start gap-1.5 rounded-lg bg-[#FFF7E6] px-3 py-2 text-xs text-[#9A6700]">
                        <TriangleAlert size={14} className="mt-0.5 shrink-0" />
                        {w.message}
                      </span>
                    ))}
                </label>

                {/* div لا label: النقر داخل label يُفعِّل أول زر فيه، أي يحذف أول كلمة */}
                <div className="flex flex-col gap-1.5 text-right">
                  <label htmlFor="seo-keywords" className="text-xs font-semibold text-ink-soft">
                    {t("dashboard.adminSeo.keywordsLabel")}
                  </label>
                  <SeoKeywordsInput
                    id="seo-keywords"
                    keywords={keywords}
                    onChange={setKeywords}
                    draft={keywordDraft}
                    onDraftChange={setKeywordDraft}
                    placeholder={t("dashboard.adminSeo.keywordsPlaceholder")}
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
                </div>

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
