import { useT } from "@/hooks/useT";
import { gradeNumberById, gradePrefixById } from "@/lib/curriculumGradeConvert";

/**
 * خيارات الصف 1-12 بمصطلح منهجه الخاص للعرض فقط (Year للبريطاني حسب جدول
 * معادلة الصفوف الرسمي بين المناهج الثلاثة، Grade للأمريكي) — القيمة
 * المخزَّنة (value) تبقى دائماً الصف الكانوني 1-12 بغض النظر عن المنهج، فلا
 * تأثير على أي بيانات محفوظة.
 *
 * curriculumId يقبل رقم واحد (شاشة الأدمن: منهج واحد مختار دايماً) أو مصفوفة
 * (فورم الباقة: ممكن أكتر من منهج مربوط بنفس الباقة مع بعض، كل واحد وله
 * تسميته الخاصة لنفس الصف الكانوني) — بالحالة الأخيرة بيضم كل التسميات
 * المختلفة فعلياً (بلا تكرار) بدل ما ياخد بعين الاعتبار أول منهج بس ويغفل الباقي.
 */
export function useGradeOptions(curriculumId) {
  const t = useT();
  const defaultPrefix = t("dashboard.addPackage.gradeOptionLabel");
  const ids = Array.isArray(curriculumId) ? (curriculumId.length ? curriculumId : [undefined]) : [curriculumId];

  return Array.from({ length: 12 }, (_, i) => {
    const grade = i + 1;
    const labels = [];
    const seen = new Set();
    for (const id of ids) {
      const label = `${gradePrefixById(id, defaultPrefix)} ${gradeNumberById(id, grade)}`;
      if (!seen.has(label)) {
        seen.add(label);
        labels.push(label);
      }
    }
    return { value: grade, label: labels.join(" / ") };
  });
}
