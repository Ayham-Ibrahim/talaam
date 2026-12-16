import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { SEO_KEYWORDS_MAX_LENGTH, addKeywords, joinKeywords } from '@/lib/seoKeywords';

/** ألوان هوية تعلّم (راجع tailwind.config.js) بخلفية فاتحة ونص غامق من نفس اللون */
const CHIP_COLORS = [
  'border-[#3B5998]/30 bg-[#E8ECF5] text-[#2E477A]', // الأزرق الأساسي
  'border-[#C2185B]/30 bg-[#FCE4EC] text-[#A3134C]', // الوردي
  'border-[#7E57C2]/30 bg-[#EFE9F8] text-[#5B2E94]', // البنفسجي
  'border-[#6BCEEE]/60 bg-[#E4F6FC] text-[#1B647D]', // السماوي
  'border-[#2E9E6B]/30 bg-[#E3F5EC] text-[#1D6B47]', // الأخضر
  'border-[#F5A623]/40 bg-[#FEF3E2] text-[#8A5200]', // الأصفر
];

/**
 * لون عشوائي لكل كلمة يبقى ثابتاً لها ما دامت الصفحة مفتوحة (وإلا تتبدّل الألوان مع كل
 * حرف يُكتب)، ويختلف عن لون الكلمة التي قبلها.
 */
function useChipColors(keywords) {
  const [assigned] = useState(() => new Map());

  return keywords.map((keyword, i) => {
    if (!assigned.has(keyword)) {
      const previous = assigned.get(keywords[i - 1]);
      const options = CHIP_COLORS.filter((color) => color !== previous);
      assigned.set(keyword, options[Math.floor(Math.random() * options.length)]);
    }
    return assigned.get(keyword);
  });
}

/**
 * حقل Tags Input لكلمات السيو: Enter (أو فاصلة) يضيف المكتوب كـ chip، ولصق قائمة مفصولة
 * بفواصل أو أسطر يضيفها كلها، وBackspace بحقل فارغ يحذف آخر كلمة. النص قيد الكتابة (draft)
 * عند الأب كي يشمله الحفظ حتى لو لم يُضغط Enter.
 */
export function SeoKeywordsInput({ id, keywords, onChange, draft, onDraftChange, placeholder }) {
  const t = useT();
  const inputRef = useRef(null);
  const [tooLong, setTooLong] = useState(false);
  const colors = useChipColors(keywords);

  const commit = (text) => {
    const next = addKeywords(keywords, text);
    if (joinKeywords(next).length > SEO_KEYWORDS_MAX_LENGTH) {
      setTooLong(true);
      return false;
    }
    setTooLong(false);
    onChange(next);
    onDraftChange('');
    return true;
  };

  const remove = (keyword) => {
    setTooLong(false);
    onChange(keywords.filter((k) => k !== keyword));
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    // Enter أثناء تركيب حرف (IME) يؤكد الحرف نفسه، لا الكلمة
    if (e.nativeEvent.isComposing) return;

    if (['Enter', ',', '،'].includes(e.key)) {
      e.preventDefault();
      commit(draft);
    } else if (e.key === 'Backspace' && !draft && keywords.length > 0) {
      remove(keywords[keywords.length - 1]);
    }
  };

  const handlePaste = (e) => {
    const text = e.clipboardData.getData('text');
    if (!/[,،;؛\n\t]/.test(text)) return; // لصق كلمة واحدة: يبقى بالحقل لتعديله
    e.preventDefault();
    commit(`${draft}${text}`);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div
        onClick={(e) => e.target === e.currentTarget && inputRef.current?.focus()}
        className="flex max-h-72 min-h-[96px] cursor-text flex-wrap content-start items-center gap-2 overflow-y-auto rounded-btn border border-line bg-surface p-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
      >
        {keywords.map((keyword, i) => (
          <span
            key={keyword}
            className={`flex max-w-full items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-semibold ${colors[i]}`}
          >
            <span dir="auto" className="min-w-0 break-words">
              {keyword}
            </span>
            <button
              type="button"
              onClick={() => remove(keyword)}
              aria-label={`${t('dashboard.adminSeo.removeKeyword')}: ${keyword}`}
              className="shrink-0 rounded-full p-0.5 hover:bg-black/10"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          dir={draft ? 'auto' : undefined}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          enterKeyHint="done"
          placeholder={keywords.length === 0 ? placeholder : t('dashboard.adminSeo.addKeywordPlaceholder')}
          className="min-w-[180px] flex-1 border-0 bg-transparent p-1 text-right text-sm text-ink focus:outline-none focus:ring-0"
        />
      </div>
      {tooLong && <span className="text-xs text-accent-pink">{t('dashboard.adminSeo.keywordsTooLong')}</span>}
    </div>
  );
}
