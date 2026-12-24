/**
 * مسودة حجز الزائر — تُحفظ قبل تحويله لتسجيل الدخول كي يعود لنفس الباقة
 * بنفس المواعيد وكود الخصم بدل اختيارها من جديد. sessionStorage (للتبويب فقط)
 * مع مهلة قصيرة كي لا تُفتح مسودة قديمة في زيارة لاحقة.
 */
const DRAFT_KEY = 'bookingDraft';
const DRAFT_TTL_MS = 30 * 60 * 1000;

export function saveBookingDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch {
    // تخزين غير متاح (تصفح خاص مثلاً) — يعود الزائر بلا مسودة كالسابق
  }
}

/** المسودة المحفوظة لهذه الصفحة إن وُجدت ولم تنتهِ مهلتها، وإلا null */
export function readBookingDraft(pathname) {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    if (!draft || draft.path !== pathname) return null;
    if (Date.now() - draft.savedAt > DRAFT_TTL_MS) {
      clearBookingDraft();
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function clearBookingDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // لا شيء
  }
}
