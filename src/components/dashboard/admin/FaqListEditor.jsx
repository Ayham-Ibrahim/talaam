import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ApiErrorList } from "@/components/ui";
import { usePageContentSettings } from "@/hooks/useMeta";
import { useUpdatePageContent } from "@/hooks/useAdminSettings";

const FIELD_CLASS = "rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

/**
 * إدارة قائمة "الأسئلة الشائعة" لصفحة واحدة — عدد غير محدود (إضافة/حذف حر)
 * بدل سقف ثابت سابقاً. تُخزَّن كمصفوفة واحدة (content.faqs) ضمن نفس محتوى
 * الصفحة (page_contents.content) — الحفظ هنا يدمجها فوق بقية حقول الصفحة
 * (hero/intro المُدارة من الفورم العام أعلاه) بدل استبدال المحتوى بالكامل،
 * وإلا يُفقَد ذلك المحتوى الآخر. فاضية بالكامل = لا يظهر القسم إطلاقاً بالصفحة العامة.
 */
export function FaqListEditor({ pageKey, defaultFaqs }) {
  const { data: pageContents } = usePageContentSettings();
  const updatePageContent = useUpdatePageContent(pageKey);
  const [faqs, setFaqs] = useState(defaultFaqs);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const saved = pageContents?.[pageKey]?.faqs;
    setFaqs(saved?.length ? saved : defaultFaqs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageContents, pageKey]);

  const addFaq = () => setFaqs((prev) => [...prev, { question: "", answer: "" }]);
  const updateFaq = (index, field, value) =>
    setFaqs((prev) => prev.map((f, i) => (i === index ? { ...f, [field]: value } : f)));
  const removeFaq = (index) => setFaqs((prev) => prev.filter((_, i) => i !== index));

  const handleSave = () => {
    const cleaned = faqs.filter((f) => f.question.trim() && f.answer.trim());
    // نبدأ من محتوى الصفحة الحالي كاملاً (hero/intro...) كي لا يُفقَد عند حفظ الأسئلة فقط
    const currentContent = pageContents?.[pageKey] ?? {};
    updatePageContent.mutate(
      { ...currentContent, faqs: cleaned },
      {
        onSuccess: () => {
          setSuccessMessage("تم حفظ الأسئلة الشائعة بنجاح");
          setTimeout(() => setSuccessMessage(""), 4000);
        },
      },
    );
  };

  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">الأسئلة الشائعة</h2>
        <button
          type="button"
          onClick={addFaq}
          className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
        >
          <Plus size={14} /> إضافة سؤال
        </button>
      </div>

      {successMessage && (
        <div className="mt-3 rounded-xl bg-success-light px-4 py-2.5 text-xs font-medium text-success">{successMessage}</div>
      )}
      {updatePageContent.isError && <ApiErrorList error={updatePageContent.error} labelFor={() => null} className="mt-3" />}

      <div className="mt-4 flex flex-col gap-3">
        {faqs.length === 0 && (
          <p className="rounded-xl border border-dashed border-line bg-surface p-4 text-center text-xs text-ink-soft">
            لا توجد أسئلة — اضغط "إضافة سؤال" للبدء
          </p>
        )}
        {faqs.map((faq, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-soft">سؤال {i + 1}</span>
              <button type="button" onClick={() => removeFaq(i)} aria-label="حذف السؤال" className="text-ink-soft hover:text-accent-pink">
                <Trash2 size={14} />
              </button>
            </div>
            <input
              type="text"
              value={faq.question}
              onChange={(e) => updateFaq(i, "question", e.target.value)}
              placeholder="السؤال"
              className={`${FIELD_CLASS} bg-white`}
            />
            <textarea
              rows={2}
              value={faq.answer}
              onChange={(e) => updateFaq(i, "answer", e.target.value)}
              placeholder="الجواب"
              className={`resize-y ${FIELD_CLASS} bg-white`}
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={updatePageContent.isPending}
        onClick={handleSave}
        className="mt-4 mr-auto flex rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {updatePageContent.isPending ? "جارِ الحفظ..." : "حفظ الأسئلة الشائعة"}
      </button>
    </div>
  );
}
