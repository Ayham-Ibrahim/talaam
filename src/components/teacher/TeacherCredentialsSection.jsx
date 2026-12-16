import { BookOpen } from "lucide-react";
import { useProfileT } from "@/hooks/useProfileT";
import { PairCarouselSection } from "./TeacherPairCarouselSection";

/** Rotating soft pastel per timeline entry — purely decorative, same rhythm as the experiences tab */
const EXP_PALETTE = ["bg-primary/[0.06]", "bg-primary/[0.06]", "bg-accent-pink/[0.06]"];

/**
 * "الدورات المتاحة" (kind = offered_course) — خاصة بالمدرس الجامعي فقط. باقي
 * محتوى هالملف (الخبرات السابقة، المواد، المناهج) انتقل لقسم التابات
 * (TeacherProfileTabsSection)؛ هاد القسم ما عاد يضمّهم.
 */
export function TeacherCredentialsSection({ teacher }) {
  const t = useProfileT(teacher);

  const offeredCourses = (teacher.experiences ?? []).filter((e) => e.kind === "offered_course");
  const hasOfferedCourses = offeredCourses.length > 0;

  if (!hasOfferedCourses) return null;

  return (
    <div className="mt-6 flex flex-col gap-6">
      {hasOfferedCourses && (
        <section className="border-t border-line/60 pt-6 text-start">
          <PairCarouselSection
            title={t("universityOfferedCourses.listLabel")}
            icon={BookOpen}
            items={offeredCourses}
            renderPage={(pageItems, startIndex) => (
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                {pageItems.map((course, i) => {
                  const card = EXP_PALETTE[(startIndex + i) % EXP_PALETTE.length];
                  return (
                    <div
                      key={course.id}
                      className={`flex min-w-0 items-start gap-3 overflow-hidden rounded-2xl p-3 ${card}`}
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-card">
                        <BookOpen size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-[#1E1E1E]">{course.title}</h4>
                        {course.description && (
                          <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-soft">
                            {course.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          />
        </section>
      )}
    </div>
  );
}
