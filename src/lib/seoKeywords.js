/**
 * كلمات السيو المفتاحية: تُخزَّن بالباك نصاً واحداً مفصولاً بفواصل (seo_settings.keywords)
 * وتُعرَض للأدمن كـ chips — التحويل بين الشكلين هنا فقط.
 */

// يطابق max:20000 بـ UpdateSeoSettingRequest
export const SEO_KEYWORDS_MAX_LENGTH = 20000;

// الفاصلة فاصل التخزين نفسه، فلا يمكن أن تكون جزءاً من كلمة؛ والبقية لتسهيل لصق قائمة جاهزة
const SEPARATORS = /[,،;؛\n\r\t]+/;

/** يضيف كلمات نص (كلمة، جملة، أو قائمة مفصولة) إلى القائمة بلا تكرار */
export function addKeywords(keywords, text) {
  const seen = new Set(keywords.map((k) => k.toLowerCase()));
  const result = [...keywords];

  for (const raw of (text ?? '').split(SEPARATORS)) {
    const keyword = raw.trim().replace(/\s+/g, ' ');
    if (!keyword || seen.has(keyword.toLowerCase())) continue;
    seen.add(keyword.toLowerCase());
    result.push(keyword);
  }

  return result;
}

export const parseKeywords = (text) => addKeywords([], text);

export const joinKeywords = (keywords) => keywords.join(', ');
