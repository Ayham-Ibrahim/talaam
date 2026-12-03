import { Navigate, Link } from "react-router-dom";
import { ChevronLeft, Globe } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { useAuth } from "@/hooks/useAuth";
import { useSeoSettings } from "@/hooks/useMeta";
import { useT } from "@/hooks/useT";
import { SEO_PAGES, SEO_PAGE_KEYS } from "@/lib/seoPages";

export function AdminSeoPagesPage() {
  const t = useT();
  const { user } = useAuth();
  const { data: seoSettings, isLoading } = useSeoSettings();

  if (!user) return <Navigate to="/login" replace />;

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="text-right">
          <h1 className="text-xl font-bold text-ink">{t("dashboard.adminSeo.title")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t("dashboard.adminSeo.subtitle")}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SEO_PAGE_KEYS.map((pageKey) => {
            const page = SEO_PAGES[pageKey];
            const isCustomized = Boolean(seoSettings?.[pageKey]?.title || seoSettings?.[pageKey]?.description);

            return (
              <Link
                key={pageKey}
                to={`/dashboard/admin/seo/${pageKey}`}
                className="flex items-center justify-between gap-4 rounded-2xl bg-white p-6 shadow-card transition-shadow hover:shadow-lift"
              >
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Globe size={22} />
                  </span>
                  <div className="text-right">
                    <div className="font-bold text-ink">{t(page.titleKey)}</div>
                    <span className="text-xs text-ink-soft">
                      {page.path} ·{" "}
                      {isLoading
                        ? t("dashboard.adminLegalPages.loading")
                        : isCustomized
                          ? t("dashboard.adminSeo.customized")
                          : t("dashboard.adminSeo.default")}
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
