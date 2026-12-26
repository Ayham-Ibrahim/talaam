import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { useProfileT } from '@/hooks/useProfileT';

/** One accordion row — question always visible, answer reveals under it when open */
function FaqItem({ faq, isOpen, onToggle, className = '' }) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
        isOpen ? 'border-primary/20 bg-primary/[0.04]' : 'border-line/60 bg-white'
      } ${className}`}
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
            isOpen ? 'bg-primary text-white' : 'bg-primary/10 text-primary'
          }`}
        >
          <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="flex">
            <ChevronDown size={16} />
          </motion.span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && faq.answer && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <p className="whitespace-pre-line px-5 pb-4 text-sm leading-[1.8] text-ink-soft">{faq.answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * أسئلة شائعة حقيقية يديرها المعلم بنفسه (أو الأدمن نيابة عنه) من لوحة
 * التحكم — لا محتوى ثابت عام. القسم لا يظهر إطلاقاً إن لم يُضِف المعلم أي
 * سؤال بعد. عنوان القسم بنفس نمط باقي عناوين صفحة المعلم (أيقونة + text-lg
 * font-bold، راجع PairCarouselSection/PackagesSection) بدل الشارة والخط
 * الكبير السابقين اللي كانا مختلفين عن بقية السيكشنز.
 */
export function TeacherFAQSection({ teacher }) {
  const t = useProfileT(teacher);
  const faqs = teacher.faqs ?? [];
  const [openId, setOpenId] = useState(faqs[0]?.id ?? null);

  if (faqs.length === 0) return null;

  return (
    <div className="mt-6 border-t border-line/60 pt-6">
      {/* Row 1 — the title block, full width on its own row (not side-by-side with the questions anymore) */}
      <div className="text-start">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#1E1E1E]">
          <HelpCircle size={18} className="text-primary" />
          {t('teacher.faqTitle')}
        </h3>
      </div>

      {/* Row 2 — the questions, full width, two columns. items-start (not the grid default of stretch) is what lets an expanded card grow taller than its row-mate instead of forcing both to match height.
          سؤال واحد بس: ياخد العرض الكامل (عمودين) بدل ما يضل بعمود واحد وحيدة فاضية جنبه */}
      <div className="mt-6 grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
        {faqs.map((faq) => (
          <FaqItem
            key={faq.id}
            faq={faq}
            isOpen={openId === faq.id}
            onToggle={() => setOpenId((current) => (current === faq.id ? null : faq.id))}
            className={faqs.length === 1 ? 'sm:col-span-2' : undefined}
          />
        ))}
      </div>
    </div>
  );
}
