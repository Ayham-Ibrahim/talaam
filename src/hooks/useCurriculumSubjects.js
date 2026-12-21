import { useQuery, useQueries } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { curriculumSubjectService } from '@/services/curriculumSubjectService';

/**
 * خانات المواد الصحيحة لمزيج منهج+صف معيّن — تُستخدم بفورم إنشاء الباقة
 * لتضييق قائمة المواد المعروضة فقط، بلا أي تحقق إجباري بالباك اند. لو ما في
 * منهج أو صف مختار بعد، أو ما في بيانات مُعرَّفة لهاد المزيج تحديداً، الكويري
 * معطّلة (enabled: false) أو بترجع [] — والمستدعي يرجع لعرض كل المواد.
 */
export function useCurriculumSubjects(curriculumId, grade) {
  return useQuery({
    queryKey: queryKeys.curriculumSubjects(curriculumId, grade),
    queryFn: () => curriculumSubjectService.list({ curriculumId, grade }),
    enabled: !!curriculumId && !!grade,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * نفس الفكرة، بس لكل تركيبة (منهج × صف) مختارة سوا بباقة واحدة — باقة بمنهجين
 * (مثلاً أمريكي + بريطاني) لازم تشوف خانات الاتنين، لا أول منهج بالمصفوفة بس.
 * بترجع union مسطّح لكل الخانات من كل تركيبة (data) للعرض، وكمان entries خام
 * لكل تركيبة لحالها (curriculumId/grade/slots) — المستدعي (PackageWizardBasicInfo)
 * بيستخدمها لكشف تضارب "مادة مصنَّفة لمنهج مختار بس مش لمنهج تاني مختار سوا".
 */
export function useCurriculumSubjectsForSelection(curriculumIds, grades) {
  const pairs = curriculumIds.flatMap((curriculumId) => grades.map((grade) => ({ curriculumId, grade })));
  const results = useQueries({
    queries: pairs.map(({ curriculumId, grade }) => ({
      queryKey: queryKeys.curriculumSubjects(curriculumId, grade),
      queryFn: () => curriculumSubjectService.list({ curriculumId, grade }),
      enabled: !!curriculumId && !!grade,
      staleTime: 5 * 60 * 1000,
    })),
  });

  const entries = pairs.map(({ curriculumId, grade }, i) => ({
    curriculumId,
    grade,
    slots: Array.isArray(results[i].data) ? results[i].data : [],
  }));

  return {
    data: entries.flatMap((e) => e.slots),
    entries,
    isLoading: pairs.length > 0 && results.some((r) => r.isLoading),
  };
}
