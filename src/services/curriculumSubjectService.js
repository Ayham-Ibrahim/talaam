import { client } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/**
 * قراءة عامة لـ"خانات" منهج+صف → مواد صحيحة (مع دعم مجموعات بدائل OR).
 * ترجع [] لو المزيج فاضي أو ما حدده الأدمن بعد — المستدعي (useCurriculumSubjects)
 * يتعامل مع المصفوفة الفاضية كإشارة للرجوع لعرض كل المواد (fallback).
 */
export const curriculumSubjectService = {
  async list({ curriculumId, grade }) {
    const { data } = await client.get(endpoints.curriculumSubjects, {
      params: { curriculum_id: curriculumId, grade },
    });
    return data.data;
  },
};

/**
 * قراءة عامة لتجاوزات حدود المرحلة الخاصة بمنهج معيّن (أمريكي/بريطاني —
 * راجع CurriculumStageGrades بالباك اند). ترجع [] لمنهج بلا تجاوز (الوزاري
 * وغيره) — المستدعي يتعامل معها كإشارة لاستخدام grade_from/grade_to الأصلي
 * لكل مرحلة (fallback).
 */
export const curriculumStageGradeService = {
  async list({ curriculumId }) {
    const { data } = await client.get(endpoints.curriculumStageGrades, {
      params: { curriculum_id: curriculumId },
    });
    return data.data;
  },
};
