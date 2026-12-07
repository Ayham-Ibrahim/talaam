import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

/** صف أكورديون واحد — نفس نمط TeacherFAQSection.jsx بالضبط، لكن بلا تبعية لبيانات معلم حقيقي */
function FaqItem({ faq, isOpen, onToggle }) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
        isOpen ? "border-primary/20 bg-primary/[0.04]" : "border-line/60 bg-white"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start"
      >
        <span className="text-[15px] font-bold text-ink">{faq.question}</span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
            isOpen ? "bg-primary text-white" : "bg-primary/10 text-primary"
          }`}
        >
          <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex">
            <ChevronDown size={16} />
          </motion.span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <p className="whitespace-pre-line px-5 pb-4 text-sm leading-[1.8] text-ink-soft">{faq.answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * أكورديون أسئلة شائعة عام — مستخدَم بأكثر من صفحة (البحث، كيف تعمل المنصة،
 * تواصل معنا، أنواع التعليم). بلا شيء لو القائمة فاضية (الأدمن لم يُضِف
 * أسئلة بعد لهذه الصفحة تحديداً).
 */
export function FaqAccordion({ faqs }) {
  const [openIndex, setOpenIndex] = useState(0);

  if (!faqs?.length) return null;

  return (
    <div className="flex flex-col gap-3">
      {faqs.map((faq, i) => (
        <FaqItem key={faq.question} faq={faq} isOpen={openIndex === i} onToggle={() => setOpenIndex((cur) => (cur === i ? null : i))} />
      ))}
    </div>
  );
}

/** بطاقة بيضاء بعنوان + الأكورديون أعلاه — تُستخدَم كقسم كامل مستقل أسفل الصفحة */
export function FaqSection({ title, faqs }) {
  if (!faqs?.length) return null;

  return (
    <section className="container-app mt-10">
      <div className="rounded-[28px] bg-white p-6 shadow-[0_10px_30px_rgba(17,24,39,0.06)] sm:p-8">
        {title && <h2 className="mb-6 text-right text-xl font-bold text-ink">{title}</h2>}
        <FaqAccordion faqs={faqs} />
      </div>
    </section>
  );
}
