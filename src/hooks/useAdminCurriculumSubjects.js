import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminCurriculumSubjectService } from '@/services/adminCurriculumSubjectService';

export function useAdminCurriculumSubjects(curriculumId, grade) {
  return useQuery({
    queryKey: queryKeys.admin.curriculumSubjects(curriculumId, grade),
    queryFn: () => adminCurriculumSubjectService.list({ curriculumId, grade }),
    enabled: !!curriculumId && !!grade,
  });
}

function useInvalidateAdminCurriculumSubjects(curriculumId, grade) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.curriculumSubjects(curriculumId, grade) });
}

/** الخانة ممكن تُضاف لكذا صف سوا بضغطة وحدة (payload.grades مصفوفة) — فبنبطّل
 * كاش كل صف اتأثر فعلياً من الـresponse نفسه، مش بس الصف المعروض حالياً. */
export function useCreateCurriculumSubject(curriculumId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminCurriculumSubjectService.create(payload),
    onSuccess: (_data, variables) => {
      (variables?.grades ?? []).forEach((grade) => {
        queryClient.invalidateQueries({ queryKey: queryKeys.admin.curriculumSubjects(curriculumId, grade) });
      });
    },
  });
}

export function useUpdateCurriculumSlot(curriculumId, grade) {
  const invalidate = useInvalidateAdminCurriculumSubjects(curriculumId, grade);
  return useMutation({
    mutationFn: (payload) => adminCurriculumSubjectService.updateSlot(payload),
    onSuccess: invalidate,
  });
}

export function useDeleteCurriculumSubject(curriculumId, grade) {
  const invalidate = useInvalidateAdminCurriculumSubjects(curriculumId, grade);
  return useMutation({
    mutationFn: (id) => adminCurriculumSubjectService.remove(id),
    onSuccess: invalidate,
  });
}

/** استيراد دفعي من إكسل — بيلمس احتمالاً عشرات الخانات بمناهج/صفوف تانية غير
 * المختارة حالياً، فما في داعي نُبطّل إلا كويري المزيج المعروض فعلياً (الباقي
 * أصلاً ما محمّل بالكاش، رح ينجلب طازة أول ما يتفتح). */
export function useImportCurriculumSubjects(curriculumId, grade) {
  const invalidate = useInvalidateAdminCurriculumSubjects(curriculumId, grade);
  return useMutation({
    mutationFn: (file) => adminCurriculumSubjectService.importFile(file),
    onSuccess: invalidate,
  });
}
