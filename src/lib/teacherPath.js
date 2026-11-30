/**
 * رابط ملف المعلم العام — بالـ slug (من الاسم) لا بالمعرّف الرقمي كي لا يكشف عدد
 * المعلمين. الرقم احتياط فقط لاستجابة قديمة بلا slug؛ صفحة الملف تحوّله للـ slug.
 */
export function teacherProfilePath(teacher) {
  return `/teacher/${teacher?.slug || teacher?.id}`;
}
