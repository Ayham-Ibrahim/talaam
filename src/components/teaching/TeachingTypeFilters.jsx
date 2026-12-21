import {
  Bookmark,
  BookOpen,
  Briefcase,
  GraduationCap,
  Globe,
  Star,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { SmoothSelect } from "@/components/dashboard/SmoothSelect";
import { PriceRangeInputs } from "@/components/search/PriceRangeInputs";
import { useT } from "@/hooks/useT";
import { useCurriculumSubjects } from "@/hooks/useCurriculumSubjects";
import { gradeNumberById, gradePrefixById } from "@/lib/curriculumGradeConvert";

// كل درجات التقييم الممكنة كحدّ أدنى — نفس شبكة SearchFilters.jsx (5 تعني 5 تماماً لذا تُعرض بلا "+")
const RATING_VALUES = [5, 4, 3, 2, 1];

function FieldLabel({ icon: Icon, children }) {
  return (
    <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-ink">
      <Icon size={15} className="text-ink-soft" /> {children}
    </span>
  );
}

function Chip({ active, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        active ? "border-primary bg-primary text-white" : "border-line bg-white text-ink-soft hover:border-primary/50 hover:text-ink"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function DisabledHint({ children }) {
  return <div className="rounded-xl border border-dashed border-line bg-canvas px-3 py-2.5 text-xs text-ink-soft">{children}</div>;
}

function Group({ title, children }) {
  return (
    <section className="space-y-4">
      <h4 className="text-xs font-bold text-ink-soft">{title}</h4>
      {children}
    </section>
  );
}

/**
 * فلاتر صفحة نوع التعليم — نفس الهوية البصرية لفلاتر شريط بحث السوق
 * (SearchFilters.jsx: FieldLabel/Chip/Group) بلا حقل "المستوى" لأن الصفحة نفسها
 * تحدّده. لصفحة "مدرسي" فقط: نفس الهرمية الإجبارية لـSearchFilters.jsx تماماً —
 * المنهاج ← الصف ← المادة (كل حقل معطَّل بتلميح حتى يُختار أبوه، ومسح التوابع
 * عند تغيير أب يعيش بـTeachingTypePage.handleChange لا هنا).
 * جامعي/دورات ما إلهن هرمية (المنهاج يُستثنى صراحة بـisSchool أصلاً، والتخصص
 * major مستقل تماماً بلا أي أب).
 */
export function TeachingTypeFilters({ meta, value, onChange, onReset, hideHeading = false }) {
  const t = useT();
  const allOption = { value: "", label: t("teachingType.select") };
  const isSchool = meta?.educationType === "school" || meta?.educationType == null;

  // "المرحلة" انشالت من هالفلتر (كانت بس وسيطة لتضييق "الصف" — تصنيفها غير
  // متطابق دائماً بين المناهج) — نفس SearchFilters.jsx تماماً. الهرمية هلأ:
  // المنهج ← الصف ← المادة.
  const rawGradeOptions = meta?.grades ?? [];

  // ليبل الصف يتبدّل حسب مصطلح المنهج المختار (Year بريطاني، Grade أمريكي) —
  // نفس SearchFilters.jsx/فورم إنشاء الباقة تماماً.
  const defaultGradePrefix = t("search.grade");
  const gradeOptions = rawGradeOptions.map((g) => ({
    value: g.value,
    label: value.curriculum
      ? `${gradePrefixById(value.curriculum, defaultGradePrefix)} ${gradeNumberById(value.curriculum, Number(g.value))}`
      : g.label,
  }));

  // المادة مقتصرة على خانات المنهج+الصف المُعرَّفة بالأدمن، وإلا كل المواد
  // (fallback) كي لا يُحظر البحث بسبب نقص بيانات التصنيف — نفس SearchFilters.jsx.
  const { data: filteredSlots } = useCurriculumSubjects(value.curriculum, value.grade);
  const hasFilteredSubjects = isSchool && Array.isArray(filteredSlots) && filteredSlots.length > 0;
  const subjectOptions = hasFilteredSubjects
    ? filteredSlots.flatMap((slot) =>
        slot.options.map((o) => ({
          value: o.subject_id,
          label: slot.slot_label_ar ? `${o.name_ar} — ${slot.slot_label_ar}` : o.name_ar,
        })),
      )
    : meta?.subjects ?? [];

  const selects = isSchool
    ? [
        { key: "curriculum", icon: GraduationCap, label: t("teachingType.specialization"), options: meta?.curricula ?? [] },
        {
          key: "grade",
          icon: Bookmark,
          label: t("search.grade"),
          options: gradeOptions,
          disabledHint: !value.curriculum ? t("search.pickCurriculumFirst") : null,
        },
        {
          key: "subject",
          icon: BookOpen,
          label: t("search.subject"),
          options: subjectOptions,
          disabledHint: !value.grade ? t("search.pickGradeFirst") : null,
        },
      ]
    : [
        { key: "major", icon: Briefcase, label: t("teachingType.major"), options: meta?.majors ?? [] },
        { key: "subject", icon: BookOpen, label: t("search.subject"), options: meta?.subjects ?? [] },
      ];
  const visibleSelects = selects.filter((s) => s.disabledHint || s.options.length > 0);

  const hasActiveFilter = Object.values(value).some((v) => v != null);

  return (
    <aside className="w-full shrink-0 lg:w-72">
      {!hideHeading && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-bold text-ink">
            <SlidersHorizontal size={18} /> {t("teachingType.filterTitle")}
          </h3>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 text-xs font-medium text-ink-soft transition-colors hover:text-ink"
            >
              {t("teachingType.reset")} <RotateCcw size={13} />
            </button>
          )}
        </div>
      )}

      <div className="space-y-6">
        <div className="space-y-4">
          {visibleSelects.map(({ key, icon, label, options, disabledHint }) => (
            <div key={key}>
              <FieldLabel icon={icon}>{label}</FieldLabel>
              {disabledHint ? (
                <DisabledHint>{disabledHint}</DisabledHint>
              ) : (
                <SmoothSelect
                  value={value[key] ?? ""}
                  onChange={(v) => onChange(key, v || null)}
                  placeholder={t("teachingType.select")}
                  options={[allOption, ...options]}
                />
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-line" />

        <Group title={t("search.groupTeacher")}>
          <div>
            <FieldLabel icon={Globe}>{t("search.language")}</FieldLabel>
            <SmoothSelect
              value={value.language ?? ""}
              onChange={(v) => onChange("language", v || null)}
              placeholder={t("teachingType.select")}
              options={[allOption, ...(meta?.languages ?? [])]}
            />
          </div>

          <div>
            <FieldLabel icon={Star}>{t("teachingType.rating")}</FieldLabel>
            <div className="grid grid-cols-3 gap-1.5">
              <Chip active={value.minRating == null} onClick={() => onChange("minRating", null)} className="px-1 text-xs">
                {t("search.all")}
              </Chip>
              {RATING_VALUES.map((r) => {
                const active = value.minRating === r;
                return (
                  <Chip key={r} active={active} onClick={() => onChange("minRating", active ? null : r)} className="gap-1 px-1 text-xs">
                    {r}
                    {r < 5 && "+"} <Star size={12} className={active ? "fill-white text-white" : "fill-star text-star"} />
                  </Chip>
                );
              })}
            </div>
          </div>

          <PriceRangeInputs
            minPrice={value.minPrice}
            maxPrice={value.maxPrice}
            onChangeMin={(v) => onChange("minPrice", v)}
            onChangeMax={(v) => onChange("maxPrice", v)}
          />
        </Group>
      </div>
    </aside>
  );
}
