import { FaqAccordion } from "@/components/common/FaqAccordion";

/**
 * فقرة تعريفية + أسئلة شائعة أسفل كل صفحة /teaching/* — محتوى نصي حقيقي
 * يظهر للزائر فعلياً (لا نص مخفي) يحتوي الكلمات المستهدفة فعلياً ("خصوصي"،
 * "أونلاين"، "الإمارات"...) بدل صفحة بلا أي محتوى نصي يربطها بكلمات البحث.
 * الأسئلة نفسها تُحوَّل لـFAQPage JSON-LD من الصفحة الأب (راجع lib/seo.js
 * faqJsonLd) فتظهر كنتيجة منسدلة محتملة بنتائج البحث.
 */
export function TeachingTypeSeoSection({ intro, faqs }) {
  return (
    <div className="mt-10 rounded-[28px] bg-white p-6 shadow-[0_10px_30px_rgba(17,24,39,0.06)] sm:p-8">
      <p className="text-sm leading-[1.9] text-ink-soft">{intro}</p>
      <div className="mt-6">
        <FaqAccordion faqs={faqs} />
      </div>
    </div>
  );
}
