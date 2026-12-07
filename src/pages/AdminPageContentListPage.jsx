import { Navigate, Link } from "react-router-dom";
import { ChevronLeft, FileText } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { usePageContentSettings } from "@/hooks/useMeta";
import { useT } from "@/hooks/useT";
import { PAGE_CONTENT_FIELDS, PAGE_CONTENT_PAGE_KEYS } from "@/lib/pageContentFields";

const PAGE_LABELS = {
  home: "dashboard.adminPageContent.pages.home",
  search: "dashboard.adminPageContent.pages.search",
  "how-it-works": "dashboard.adminPageContent.pages.how-it-works",
  contact: "dashboard.adminPageContent.pages.contact",
  "teaching-school": "dashboard.adminPageContent.pages.teaching-school",
  "teaching-university": "dashboard.adminPageContent.pages.teaching-university",
  "teaching-training": "dashboard.adminPageContent.pages.teaching-training",
};

export function AdminPageContentListPage() {
  const t = useT();
  const { user } = useAuth();
  const { data: pageContents, isLoading } = usePageContentSettings();

  if (!user) return <Navigate to="/login" replace />;

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="text-right">
          <h1 className="text-xl font-bold text-ink">{t("dashboard.adminPageContent.title")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t("dashboard.adminPageContent.subtitle")}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PAGE_CONTENT_PAGE_KEYS.map((pageKey) => {
            const fieldCount = PAGE_CONTENT_FIELDS[pageKey].reduce((sum, g) => sum + g.fields.length, 0);
            const customizedCount = Object.keys(pageContents?.[pageKey] ?? {}).filter(
              (k) => pageContents[pageKey][k],
            ).length;

            return (
              <Link
                key={pageKey}
                to={`/dashboard/admin/content/${pageKey}`}
                className="flex items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-card transition-shadow hover:shadow-lift"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <FileText size={22} />
                  </span>
                  <div className="text-right">
                    <div className="font-bold text-ink">{t(PAGE_LABELS[pageKey] ?? pageKey)}</div>
                    <span className="text-xs text-ink-soft">
                      {isLoading
                        ? t("dashboard.adminLegalPages.loading")
                        : customizedCount > 0
                          ? t("dashboard.adminPageContent.customizedCount")
                              .replace("{count}", customizedCount)
                              .replace("{total}", fieldCount)
                          : t("dashboard.adminPageContent.allDefault")}
                    </span>
                  </div>
                </div>
                <ChevronLeft size={20} className="shrink-0 text-ink-soft" />
              </Link>
            );
          })}
        </div>
      </div>
    </AdminDashboardLayout>
  );
}
