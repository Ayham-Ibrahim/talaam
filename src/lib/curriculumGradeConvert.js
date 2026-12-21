/**
 * تحويل الصف الكانوني الموحَّد (1-12، القيمة المخزَّنة دائماً بغض النظر عن
 * المنهج) لرقمه الخاص بمصطلح منهج معيّن — عرض فقط، حسب جدول معادلة الصفوف
 * الرسمي بين المناهج الثلاثة: البريطاني Year N = الصف الكانوني N-1 (فبالعكس:
 * رقم Year المعروض = الصف الكانوني + 1)، الأمريكي Grade N = نفس الرقم 1:1،
 * وبقية المناهج (الوزاري، الجامعي...) "الصف" الكانوني مباشرة.
 */
export const BRITISH_CURRICULUM_ID = 4;
export const AMERICAN_CURRICULUM_ID = 5;
export const BRITISH_CURRICULUM_NAME_AR = "البريطانى";
export const AMERICAN_CURRICULUM_NAME_AR = "الأمريكى";

function convertedGradeNumber(isBritish, grade) {
  return isBritish ? grade + 1 : grade;
}

export function gradeNumberById(curriculumId, grade) {
  return convertedGradeNumber(Number(curriculumId) === BRITISH_CURRICULUM_ID, grade);
}

export function gradePrefixById(curriculumId, defaultPrefix) {
  const id = Number(curriculumId);
  if (id === BRITISH_CURRICULUM_ID) return "Year";
  if (id === AMERICAN_CURRICULUM_ID) return "Grade";
  return defaultPrefix;
}

/** نفس التحويل، بس عبر اسم المنهج العربي بدل الـid — للاستخدام بالأماكن (كاردات
 * الباقات العامة) يلي بياناتها مبنية أصلاً على أسماء المناهج لا على الـid. */
export function gradeNumberByName(curriculumName, grade) {
  return convertedGradeNumber(curriculumName === BRITISH_CURRICULUM_NAME_AR, grade);
}

export function gradePrefixByName(curriculumName, defaultPrefix) {
  if (curriculumName === BRITISH_CURRICULUM_NAME_AR) return "Year";
  if (curriculumName === AMERICAN_CURRICULUM_NAME_AR) return "Grade";
  return defaultPrefix;
}
