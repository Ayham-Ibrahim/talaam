import { useQueries } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { curriculumStageGradeService } from '@/services/curriculumSubjectService';

/**
 * تجاوزات حدود المرحلة الخاصة بمنهج معيّن (أمريكي/بريطاني — راجع
 * CurriculumStageGrades بالباك اند، مصدر وحيد يستخدمه فورم إنشاء الباقة
 * وفلاتر البحث سوا). [] لمنهج بلا تجاوز (الوزاري وغيره) — استخدمي
 * gradesAllowedByStages تحت للرجوع لـgrade_from/grade_to الأصلي تلقائياً.
 */
function stageGradesQuery(curriculumId) {
  return {
    queryKey: queryKeys.curriculumStageGrades(curriculumId),
    queryFn: () => curriculumStageGradeService.list({ curriculumId }),
    staleTime: 5 * 60 * 1000,
  };
}

/**
 * مراحل صفوف مختارة عبر كل المناهج المختارة معاً (نفس الصف قد يكون إعدادياً
 * بمنهج وثانوياً بآخر) — للعرض المسبق؛ الحساب الملزم عند الحفظ بالباك اند
 * (PackageService::syncStages).
 */
export function useStagesForSelection(stages, curriculumIds, grades) {
  const results = useQueries({ queries: curriculumIds.map(stageGradesQuery) });
  const perCurriculum = curriculumIds.length
    ? results.map((result) => stagesForGrades(stages, grades, result.data))
    : [stagesForGrades(stages, grades)];

  return { stageIds: [...new Set(perCurriculum.flat())], isLoading: results.some((result) => result.isLoading) };
}

/**
 * مجموعة الصفوف الكانونية المسموحة لمراحل مختارة — تجاوز المنهج (overrides،
 * من useCurriculumStageGrades) لو موجود لهاد المرحلة بالذات، وإلا
 * grade_from/grade_to الأصلي من الـstage نفسها. مرحلة بلا نطاق إطلاقاً (لا
 * تجاوز ولا grade_from/grade_to) تُلغي أي تضييق كلياً (null) بدل ما نخمّن
 * نطاقها — فارق عن اليوم فقط إذا منهج الباقة/الفلتر إله تجاوز مُعرَّف.
 */
export function gradesAllowedByStages(selectedStages, overrides) {
  if (!selectedStages.length) return null;

  const overrideByStageId = new Map((overrides ?? []).map((o) => [o.stage_id, o.grades.map(Number)]));

  const perStageSets = selectedStages.map((stage) => {
    if (overrideByStageId.has(stage.id)) return new Set(overrideByStageId.get(stage.id));
    if (stage.grade_from == null || stage.grade_to == null) return null;
    const set = new Set();
    for (let g = stage.grade_from; g <= stage.grade_to; g += 1) set.add(g);
    return set;
  });

  if (perStageSets.some((s) => s === null)) return null;

  const union = new Set();
  perStageSets.forEach((s) => s.forEach((g) => union.add(g)));
  return union;
}

/**
 * مجموعة stage_id يلي تغطّي صفوف مختارة (عكس gradesAllowedByStages) — لكل
 * مرحلة نحسب نطاقها الفعلي (تجاوز المنهج لو موجود، وإلا grade_from/grade_to
 * الأصلي)، ونضيفها لو أي صف مختار يقع ضمنه. تُستخدم لتعيين "المرحلة" تلقائياً
 * من الصفوف المختارة بدل ما يدخلها المعلم يدوياً (فورم إنشاء/تعديل الباقة).
 * مرحلة بلا نطاق إطلاقاً (التعليم العالي مثلاً) ما بتتعين تلقائياً أبداً.
 */
export function stagesForGrades(stages, grades, overrides) {
  const selectedGrades = (grades ?? []).map(Number);
  if (!selectedGrades.length) return [];

  const overrideByStageId = new Map((overrides ?? []).map((o) => [o.stage_id, o.grades.map(Number)]));

  return stages
    .filter((stage) => {
      const rangeGrades = overrideByStageId.has(stage.id)
        ? overrideByStageId.get(stage.id)
        : stage.grade_from != null && stage.grade_to != null
          ? Array.from({ length: stage.grade_to - stage.grade_from + 1 }, (_, i) => stage.grade_from + i)
          : null;
      return rangeGrades && selectedGrades.some((g) => rangeGrades.includes(g));
    })
    .map((stage) => stage.id);
}

/**
 * مجموعة stage_id يلي لازم تختفي من قائمة "المرحلة" نفسها لمنهج معيّن —
 * نطاقها فاضٍ عمداً بالتجاوز (مثلاً "الاعدادية" بالبريطاني، ما إلها وجود
 * حقيقي بهاد النظام) — بدل ما تظهر كخيار بيؤدي لقائمة صف فاضية.
 */
export function hiddenStageIds(overrides) {
  return new Set((overrides ?? []).filter((o) => o.grades.length === 0).map((o) => String(o.stage_id)));
}
