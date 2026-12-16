import { Briefcase, GraduationCap, BookOpen } from "lucide-react";
import { useProfileT } from "@/hooks/useProfileT";
import { PairCarouselSection } from "./TeacherPairCarouselSection";

const EXP_ICONS = [Briefcase, GraduationCap, BookOpen];

const CURRENT_RE = /الآن|الان|حالياً|حاليا|present|current/i;

/** يستخرج عدد السنوات بين أول وآخر سنة مذكورة بنص الفترة (مثلاً "2019 - 2022") */
function parseDurationYears(period) {
  if (!period) return null;
  const years = (period.match(/\d{4}/g) || []).map(Number);
  if (years.length === 0) return null;
  const start = years[0];
  const end = years.length > 1 ? years[1] : new Date().getFullYear();
  const diff = end - start;
  return diff > 0 ? diff : null;
}

export function ExperienceTabContent({ experiences, isTrainingCenter, t, startIndex = 0 }) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {experiences.map((exp, i) => {
        const Icon = EXP_ICONS[(startIndex + i) % EXP_ICONS.length];
        const isCurrent = CURRENT_RE.test(exp.period ?? "");
        const statusBadge = isCurrent ? "bg-accent-pink/15 text-accent-pink" : "bg-[#2E9E6B]/15 text-[#2E9E6B]";
        const durationYears = !isTrainingCenter ? parseDurationYears(exp.period) : null;
        return (
          <div key={exp.id} className="min-w-0 overflow-hidden rounded-2xl border border-line/60 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              {!isTrainingCenter && exp.period && (
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadge}`}>
                  {isCurrent ? t("teacher.experienceCurrent") : t("teacher.experienceCompleted")}
                </span>
              )}
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5F5F7] text-primary">
                <Icon size={20} />
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-sm font-bold text-[#1E1E1E]">{exp.title}</h4>
                {!isTrainingCenter && exp.company && (
                  <p className="mt-0.5 truncate text-xs font-semibold text-ink-soft">{exp.company}</p>
                )}
              </div>
              {durationYears != null && (
                <div className="shrink-0 rounded-xl bg-[#F5F5F7] px-4 py-2 text-center">
                  <p className="text-lg font-bold text-[#1E1E1E]">{durationYears}</p>
                  <p className="whitespace-nowrap text-[11px] text-ink-soft">{t("teacher.experienceYears")}</p>
                </div>
              )}
            </div>

            {!isTrainingCenter && (exp.location || exp.period) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-soft">
                {exp.location && <span className="truncate">{exp.location}</span>}
                {exp.period && <span className="truncate">{exp.period}</span>}
              </div>
            )}

            {exp.description && (
              <>
                <div className="my-3 border-t border-line/60" />
                <p className="whitespace-pre-line text-xs leading-relaxed text-ink-soft">{exp.description}</p>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** الخبرات السابقة — قسم مستقل، يظهر تحت قسم "معلومات المعلم" (التحضير
 * للامتحانات وطريقة التدريس صارا يُعرضان هناك كباقي صفوف المعلومات، لا هون) */
export function TeacherExperienceSection({ teacher }) {
  const t = useProfileT(teacher);

  const isTrainingCenter =
    teacher.type === "training_center" ||
    teacher.type === "training" ||
    teacher.typeLabel === "مركز تدريبي" ||
    teacher.isTrainingCenter === true;

  const experiences = (teacher.experiences ?? []).filter((e) => e.kind !== "offered_course");

  if (experiences.length === 0) return null;

  return (
    <div className="mt-6 border-t border-line/60 pt-6 text-start">
      <PairCarouselSection
        title={t(isTrainingCenter ? "centerExperiences.listLabel" : "teacher.previousExperience")}
        icon={Briefcase}
        items={experiences}
        renderPage={(pageItems, startIndex) => (
          <ExperienceTabContent experiences={pageItems} isTrainingCenter={isTrainingCenter} t={t} startIndex={startIndex} />
        )}
      />
    </div>
  );
}
