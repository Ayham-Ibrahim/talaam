import { Link } from "react-router-dom";
import { PACKAGE_TYPE_STYLES } from "@/mocks/dashboard.mock";
import { useT } from "@/hooks/useT";

export function PackageListCard({ pkg }) {
  const t = useT();
  const typeStyle = PACKAGE_TYPE_STYLES[pkg.type];
  const isCourse = pkg.type === "course";
  // باقة جماعية انتهت كل مواعيدها المجدولة (لا موعد مستقبلي) — تبقى ظاهرة هون
  // موسومة "انتهت" بدل اختفائها بصمت، بعكس بروفايل المعلم العام يلي بيخفيها كلياً
  const isEnded =
    pkg.type === "group" &&
    pkg.schedules?.length > 0 &&
    pkg.schedules.every((s) => s.date && new Date(s.date) < new Date());

  return (
    <Link
      to={`/dashboard/student/packages/${pkg.id}`}
      className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-lift"
    >
      {/* Type badge (right) + package title/teacher (left) */}
      <div className="flex items-start justify-between gap-3">
        <div className="text-right">
          <div className="font-bold text-ink">{pkg.packageTitle}</div>
          <div className="text-sm text-ink-soft">
            {pkg.teacherName} - {pkg.subject}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className="rounded-pill px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: typeStyle.bg, color: typeStyle.color }}
          >
            {typeStyle.label}
          </span>
          {isEnded && (
            <span className="rounded-pill bg-[#F2F2F7] px-3 py-1 text-xs font-bold text-ink-soft">
              {t("teacher.packageEnded")}
            </span>
          )}
        </div>
      </div>

      {/* Curriculum tags */}
      {pkg.curriculum && (
        <div className="flex flex-wrap items-center gap-2">
          {pkg.curriculum.split("-").map((tag) => (
            <span key={tag} className="rounded-lg bg-[#F2F2F7] px-4 py-2 text-xs font-semibold text-ink-soft">
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center justify-between gap-2 text-center">
        <div>
          <div className="text-xs text-primary">{t("dashboard.myPackages.total")}</div>
          <div className="font-semibold text-ink">
            {pkg.totalSessions} {t("dashboard.myPackages.sessionsUnit")}
          </div>
        </div>
        {/* الدورة لا رصيد جلسات يُستهلك — تُعرض جلساتها المنتهية والقادمة بدل المستخدمة/المتبقية */}
        <div>
          <div className="text-xs text-primary">
            {t(isCourse ? "dashboard.myPackages.courseEndedSessions" : "dashboard.myPackages.used")}
          </div>
          <div className="font-semibold text-ink">
            {String(isCourse ? pkg.endedSessions : pkg.usedSessions).padStart(2, "0")} {t("dashboard.myPackages.sessionUnit")}
          </div>
        </div>
        <div>
          <div className="text-xs text-primary">
            {t(isCourse ? "dashboard.myPackages.courseUpcomingSessions" : "dashboard.myPackages.remaining")}
          </div>
          <div className="font-semibold text-ink">
            {String(isCourse ? pkg.upcomingSessions : pkg.remainingSessions).padStart(2, "0")} {t("dashboard.myPackages.sessionUnit")}
          </div>
        </div>
      </div>
    </Link>
  );
}
