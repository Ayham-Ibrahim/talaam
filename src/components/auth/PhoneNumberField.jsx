import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Phone, Search } from 'lucide-react';
import { normalizePhoneDigits } from '@/lib/accountFormValidation';

/**
 * الدول الأكثر شيوعاً بين طلاب المنصة أولاً — الباك يحتاج الرقم دولياً (PhoneNormalizer) كي لا
 * يُقرأ رقم محلي بدولة خاطئة، فالطالب يختار دولته ويكتب رقمه المحلي كما اعتاد.
 */
export const PHONE_COUNTRIES = [
  { iso: 'AE', dial: '971', flag: '🇦🇪', ar: 'الإمارات', en: 'UAE', example: '50 123 4567' },
  { iso: 'SA', dial: '966', flag: '🇸🇦', ar: 'السعودية', en: 'Saudi Arabia', example: '50 123 4567' },
  { iso: 'SY', dial: '963', flag: '🇸🇾', ar: 'سوريا', en: 'Syria', example: '944 123 456' },
  { iso: 'JO', dial: '962', flag: '🇯🇴', ar: 'الأردن', en: 'Jordan', example: '79 123 4567' },
  { iso: 'EG', dial: '20', flag: '🇪🇬', ar: 'مصر', en: 'Egypt', example: '100 123 4567' },
  { iso: 'KW', dial: '965', flag: '🇰🇼', ar: 'الكويت', en: 'Kuwait', example: '500 12345' },
  { iso: 'QA', dial: '974', flag: '🇶🇦', ar: 'قطر', en: 'Qatar', example: '3312 3456' },
  { iso: 'BH', dial: '973', flag: '🇧🇭', ar: 'البحرين', en: 'Bahrain', example: '3600 1234' },
  { iso: 'OM', dial: '968', flag: '🇴🇲', ar: 'عُمان', en: 'Oman', example: '9212 3456' },
  { iso: 'IQ', dial: '964', flag: '🇮🇶', ar: 'العراق', en: 'Iraq', example: '790 123 4567' },
  { iso: 'LB', dial: '961', flag: '🇱🇧', ar: 'لبنان', en: 'Lebanon', example: '71 123 456' },
  { iso: 'PS', dial: '970', flag: '🇵🇸', ar: 'فلسطين', en: 'Palestine' },
  { iso: 'YE', dial: '967', flag: '🇾🇪', ar: 'اليمن', en: 'Yemen' },
  { iso: 'LY', dial: '218', flag: '🇱🇾', ar: 'ليبيا', en: 'Libya' },
  { iso: 'SD', dial: '249', flag: '🇸🇩', ar: 'السودان', en: 'Sudan' },
  { iso: 'TN', dial: '216', flag: '🇹🇳', ar: 'تونس', en: 'Tunisia' },
  { iso: 'DZ', dial: '213', flag: '🇩🇿', ar: 'الجزائر', en: 'Algeria' },
  { iso: 'MA', dial: '212', flag: '🇲🇦', ar: 'المغرب', en: 'Morocco' },
  { iso: 'TR', dial: '90', flag: '🇹🇷', ar: 'تركيا', en: 'Turkey', example: '501 234 5678' },
  { iso: 'DE', dial: '49', flag: '🇩🇪', ar: 'ألمانيا', en: 'Germany' },
  { iso: 'GB', dial: '44', flag: '🇬🇧', ar: 'بريطانيا', en: 'United Kingdom' },
  { iso: 'US', dial: '1', flag: '🇺🇸', ar: 'أمريكا / كندا', en: 'USA / Canada' },
];

export const DEFAULT_PHONE_COUNTRY = 'AE';

/**
 * الرقم الدولي (+9715xxxxxxxx) من الدولة المختارة والرقم المكتوب. رقم مكتوب دولياً أصلاً
 * (+ أو 00) يُرسل كما هو بصرف النظر عن الدولة المختارة.
 */
export function toInternationalPhone(countryIso, number) {
  const raw = normalizePhoneDigits(number || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (raw.startsWith('+')) return `+${digits}`;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  const country = PHONE_COUNTRIES.find((c) => c.iso === countryIso) ?? PHONE_COUNTRIES[0];
  // كتب رمز الدولة بلا + (971501234567) — لا نكرره. رقم محلي لا يبدأ برمز دولته ويبلغ هذا الطول
  if (!digits.startsWith('0') && digits.startsWith(country.dial) && digits.length >= country.dial.length + 8) {
    return `+${digits}`;
  }
  return `+${country.dial}${digits.replace(/^0+/, '')}`;
}

/** أقل من 6 أرقام لا يكون رقماً محلياً كاملاً في أي دولة من القائمة — التحقق الفعلي في الباك */
export function isPlausiblePhone(number) {
  return normalizePhoneDigits(number || '').replace(/\D/g, '').length >= 6;
}

/** أطول رمز دولة يطابق بداية الرقم الدولي (+963… ← سوريا) — null إن لم تكن الدولة في القائمة */
function countryFromInternational(digits) {
  return (
    [...PHONE_COUNTRIES]
      .sort((a, b) => b.dial.length - a.dial.length)
      .find((c) => digits.startsWith(c.dial) && digits.length > c.dial.length) ?? null
  );
}

/**
 * علم الدولة صورةً لا emoji — ويندوز لا يرسم أعلام الـ emoji فتظهر حرفين (AE) بدل العلم.
 * فشل تحميلها لا يكسر شيئاً: رمز الدولة ظاهر بجانبها.
 */
function Flag({ iso }) {
  return (
    <img
      src={`https://flagcdn.com/w40/${iso.toLowerCase()}.png`}
      alt=""
      width={22}
      height={16}
      loading="lazy"
      className="h-4 w-[22px] shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"
    />
  );
}

/** قائمة الدول مع بحث بالاسم (عربي/إنجليزي) أو بالرمز (+963 / 963) */
function CountryPicker({ value, onSelect, onClose, locale, anchorRef }) {
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const isAr = locale === 'ar';

  useEffect(() => {
    searchRef.current?.focus();
    const onPointerDown = (e) => {
      // زر الدولة نفسه يُغلق القائمة بنقرته — لو أغلقها هذا أيضاً لأعادت النقرة فتحها
      if (!rootRef.current?.contains(e.target) && !anchorRef.current?.contains(e.target)) onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onClose, anchorRef]);

  const results = useMemo(() => {
    const q = normalizePhoneDigits(query).trim().toLowerCase().replace(/^\+/, '');
    if (!q) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter(
      (c) => c.ar.includes(q) || c.en.toLowerCase().includes(q) || c.iso.toLowerCase() === q || c.dial.startsWith(q),
    );
  }, [query]);

  return (
    <div
      ref={rootRef}
      dir={isAr ? 'rtl' : 'ltr'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="absolute left-0 top-full z-30 mt-1.5 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-btn border border-line bg-white shadow-card"
    >
      <div className="relative border-b border-line p-2">
        <Search size={15} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          ref={searchRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (results[0]) onSelect(results[0].iso);
            }
          }}
          placeholder={isAr ? 'ابحث باسم الدولة أو رمزها' : 'Search country or code'}
          className="w-full rounded-btn border border-line bg-surface py-2 pe-3 ps-8 text-sm text-ink placeholder:text-ink-soft/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <ul role="listbox" className="max-h-64 overflow-y-auto py-1">
        {results.length === 0 && (
          <li className="px-4 py-3 text-center text-sm text-ink-soft">{isAr ? 'لا توجد دولة بهذا الاسم' : 'No matching country'}</li>
        )}
        {results.map((c) => {
          const selected = c.iso === value;
          return (
            <li key={c.iso} role="option" aria-selected={selected}>
              <button
                type="button"
                onClick={() => onSelect(c.iso)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm transition-colors hover:bg-primary/5 ${
                  selected ? 'bg-primary/5 font-semibold text-primary' : 'text-ink'
                }`}
              >
                <Flag iso={c.iso} />
                <span className="flex-1 truncate">{isAr ? c.ar : c.en}</span>
                <span dir="ltr" className="text-ink-soft">
                  +{c.dial}
                </span>
                {selected && <Check size={15} className="shrink-0 text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * زر الدولة (العلم + الرمز) ملتصق بحقل الرقم المحلي في إطار واحد — الحالة عند الأب: { country, number }.
 * رقم يُكتب أو يُلصق دولياً (+963… أو 00963…) يختار دولته تلقائياً ويبقى المحلي فقط في الحقل.
 */
export function PhoneNumberField({ label, value, onChange, error, hint, locale = 'ar', disabled = false, autoFocus = false }) {
  const [open, setOpen] = useState(false);
  const inputId = useId();
  const inputRef = useRef(null);
  const toggleRef = useRef(null);
  const country = PHONE_COUNTRIES.find((c) => c.iso === value.country) ?? PHONE_COUNTRIES[0];

  const frameClass = error
    ? 'border-accent-pink focus-within:ring-accent-pink/30'
    : 'border-line focus-within:border-primary focus-within:ring-primary/20';

  const handleNumber = (raw) => {
    const cleaned = normalizePhoneDigits(raw.replace(/[^\d٠-٩۰-۹+\s-]/g, ''));
    const digits = cleaned.replace(/\D/g, '');
    const international = cleaned.trim().startsWith('+') ? digits : digits.startsWith('00') ? digits.slice(2) : null;
    const detected = international ? countryFromInternational(international) : null;

    if (detected) {
      onChange({ country: detected.iso, number: international.slice(detected.dial.length) });
      return;
    }
    onChange({ ...value, number: cleaned });
  };

  return (
    <div className="flex flex-col gap-1.5 text-start">
      {label && (
        <label htmlFor={inputId} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <div className="relative" dir="ltr">
        <div
          className={`flex items-stretch rounded-btn border bg-surface focus-within:ring-2 ${frameClass} ${disabled ? 'opacity-60' : ''}`}
        >
          <button
            ref={toggleRef}
            type="button"
            disabled={disabled}
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={locale === 'ar' ? `الدولة: ${country.ar}` : `Country: ${country.en}`}
            className="flex shrink-0 items-center gap-2 rounded-l-btn border-r border-line px-3 text-sm font-medium text-ink transition-colors hover:bg-primary/5 focus:outline-none disabled:cursor-not-allowed"
          >
            <Flag iso={country.iso} />
            <span>+{country.dial}</span>
            <ChevronDown size={15} className={`text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
          <div className="relative flex-1">
            <input
              id={inputId}
              ref={inputRef}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              maxLength={20}
              disabled={disabled}
              autoFocus={autoFocus}
              placeholder={country.example ?? '123 456 789'}
              value={value.number}
              onChange={(e) => handleNumber(e.target.value)}
              className="w-full rounded-r-btn bg-transparent py-3 pl-3.5 pr-10 text-left text-sm tracking-wide text-ink placeholder:text-ink-soft/50 focus:outline-none"
            />
            <Phone size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
          </div>
        </div>

        {open && (
          <CountryPicker
            value={country.iso}
            locale={locale}
            anchorRef={toggleRef}
            onClose={() => setOpen(false)}
            onSelect={(iso) => {
              onChange({ ...value, country: iso });
              setOpen(false);
              inputRef.current?.focus();
            }}
          />
        )}
      </div>
      {error ? <span className="text-xs text-accent-pink">{error}</span> : hint && <span className="text-xs text-ink-soft">{hint}</span>}
    </div>
  );
}
