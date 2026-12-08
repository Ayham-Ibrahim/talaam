/**
 * فحص تلقائي لمدخلات السيو (العنوان/الوصف) بلوحة الأدمن — يقارنها بالعنوان
 * الرئيسي (H1) والفقرة الأولى الحقيقيين لكل صفحة (راجع lib/seoPages.js)، كي
 * لا يبتعد عنوان/وصف السيو عن محتوى الصفحة الفعلي الذي يراه الزائر. لا يمنع
 * الحفظ أبداً — تنبيهات إرشادية فقط (راجع AdminSeoPageEditorPage.jsx).
 */

export const SEO_TITLE_MAX_LENGTH = 60;
export const SEO_DESCRIPTION_MAX_LENGTH = 160;
// الحد الأدنى المقبول لنسبة تطابق كلمات العنوان الرئيسي مع عنوان السيو (30%-50% بحسب الطلب)
export const SEO_TITLE_OVERLAP_MIN_RATIO = 0.3;

// كلمات ربط/وقف تُستبعَد من استخراج الكلمات المفتاحية — عربي وإنجليزي شائع
const STOPWORDS = new Set([
  'في', 'من', 'على', 'عن', 'إلى', 'الى', 'مع', 'أو', 'او', 'و', 'ثم', 'كما',
  'هذا', 'هذه', 'هذان', 'هذين', 'ذلك', 'تلك', 'التي', 'الذي', 'الذين',
  'كل', 'بين', 'حتى', 'لا', 'لم', 'لن', 'قد', 'هل', 'ما', 'لكل', 'بعد',
  'قبل', 'عند', 'إن', 'ان', 'أن', 'بأي', 'اي', 'أي', 'كان', 'كانت', 'يكون',
  'the', 'and', 'in', 'of', 'to', 'a', 'an', 'for', 'on', 'is', 'are', 'at',
  'with', 'by', 'or', 'as', 'be', 'it', 'this', 'that',
]);

// كلمة أقصر من هذا الطول تُستبعَد (حروف جر/عطف قصيرة متبقية بعد إزالة الترقيم)
const MIN_WORD_LENGTH = 2;

/**
 * صيغة التطابق الداخلية فقط (لا تُعرَض أبداً) — توحّد الألف بأشكالها، الألف
 * المقصورة، والتاء المربوطة، وتُسقط "ال" التعريف، كي تُعامَل "أفضل"/"افضل"
 * أو "المعلمين"/"معلمين" ككلمة واحدة فعلياً عند المقارنة. تُستخدَم فقط لتحديد
 * تطابق الكلمات والتصفية من كلمات الوقف — العرض للأدمن يبقى دائماً بالصيغة
 * الأصلية كما كُتبت (راجع extractKeywords).
 */
function normalizeWord(word) {
  let w = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase();
  w = w.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  if (w.length > 4 && w.startsWith('ال')) {
    w = w.slice(2);
  }
  return w;
}

// كلمات الوقف نفسها يجب أن تمرّ بنفس التطبيع (مثلاً "على" تصير "علي" بعد توحيد
// الألف المقصورة) وإلا تفلت من الفلتر وتُعامَل كأنها كلمة مفتاحية حقيقية
const NORMALIZED_STOPWORDS = new Set([...STOPWORDS].map(normalizeWord));

/**
 * يستخرج الكلمات المفتاحية المهمة من نص بصيغتها الأصلية كما كُتبت (للعرض
 * المباشر للأدمن) — يتجاهل التكرار (حسب الصيغة المطبَّعة الداخلية) وكلمات
 * الربط والكلمات القصيرة جداً.
 */
export function extractKeywords(text) {
  if (!text) return [];
  const seenNormalized = new Set();
  const originals = [];

  for (const raw of text.split(/\s+/)) {
    const original = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (!original) continue;

    const normalized = normalizeWord(original);
    if (normalized.length < MIN_WORD_LENGTH || NORMALIZED_STOPWORDS.has(normalized) || seenNormalized.has(normalized)) {
      continue;
    }
    seenNormalized.add(normalized);
    originals.push(original);
  }

  return originals;
}

/** مجموعة الصيغ المطبَّعة لكل الكلمات المفتاحية الفعلية بنص — للمقارنة الداخلية فقط */
function normalizedSetOf(text) {
  return new Set(extractKeywords(text).map(normalizeWord));
}

/** نسبة كلمات referenceKeywords (بصيغتها الأصلية) الموجودة فعلياً ضمن targetText، بعد توحيد الصيغ العربية الشائعة */
export function keywordOverlapRatio(referenceKeywords, targetText) {
  if (referenceKeywords.length === 0) return 1; // لا مرجع للمقارنة — لا نعاقب الإدخال
  const targetNormalized = normalizedSetOf(targetText);
  const matched = referenceKeywords.filter((w) => targetNormalized.has(normalizeWord(w)));
  return matched.length / referenceKeywords.length;
}

/**
 * يبني قائمة تنبيهات لحقلي العنوان/الوصف، بالإضافة لمجموعة الكلمات المفتاحية
 * المستخرجة من الصفحة (H1 + الفقرة الأولى) كمرجع يراه الأدمن مباشرة:
 * - طول مثالي: عنوان ≤ 60 حرفاً، وصف ≤ 160 حرفاً.
 * - تطابق العنوان: نسبة من كلمات H1 موجودة فعلياً بعنوان السيو (30% فأكثر).
 * - احتواء الوصف: كلمة واحدة على الأقل من H1 موجودة بوصف السيو.
 * كل عنصر تنبيه: { field: 'title'|'description', message }. لا يمنع الحفظ أبداً.
 */
export function auditSeoInput({ h1, firstParagraph, title, description }) {
  const warnings = [];
  const h1Keywords = extractKeywords(h1);
  // مجموعة كلمات مفتاحية أوسع (H1 + الفقرة الأولى) — تُعرَض للأدمن كمرجع فقط،
  // لا تُستخدَم بفحوصات التطابق (تلك تقارَن بـH1 تحديداً كما طُلب حرفياً)
  const pageKeywords = [...h1Keywords, ...extractKeywords(firstParagraph)].filter(
    (w, i, arr) => arr.findIndex((x) => normalizeWord(x) === normalizeWord(w)) === i,
  );

  if (title) {
    if (title.length > SEO_TITLE_MAX_LENGTH) {
      warnings.push({
        field: 'title',
        message: `العنوان أطول من ${SEO_TITLE_MAX_LENGTH} حرفاً (${title.length} حرفاً) — قد يُقتَص في نتائج البحث، يُستحسن اختصاره.`,
      });
    }
    if (h1Keywords.length > 0) {
      const ratio = keywordOverlapRatio(h1Keywords, title);
      if (ratio < SEO_TITLE_OVERLAP_MIN_RATIO) {
        const titleNormalized = normalizedSetOf(title);
        const missing = h1Keywords.filter((w) => !titleNormalized.has(normalizeWord(w))).slice(0, 4);
        warnings.push({
          field: 'title',
          message: `عنوان السيو بعيد عن عنوان الصفحة الفعلي (تطابق ${Math.round(ratio * 100)}% فقط) — حاول تضمين كلمات مثل: ${missing.join('، ')}.`,
        });
      }
    }
  }

  if (description) {
    if (description.length > SEO_DESCRIPTION_MAX_LENGTH) {
      warnings.push({
        field: 'description',
        message: `الوصف أطول من ${SEO_DESCRIPTION_MAX_LENGTH} حرفاً (${description.length} حرفاً) — قد يُقتَص في نتائج البحث، يُستحسن اختصاره.`,
      });
    }
    if (h1Keywords.length > 0 && keywordOverlapRatio(h1Keywords, description) === 0) {
      warnings.push({
        field: 'description',
        message: `الوصف لا يحتوي أي كلمة من عنوان الصفحة الرئيسي — أضف كلمة مثل: ${h1Keywords[0]}.`,
      });
    }
  }

  return { warnings, pageKeywords };
}
