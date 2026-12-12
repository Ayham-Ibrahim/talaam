import { useMemo } from 'react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { useTaxonomyList } from '@/hooks/useTaxonomy';

/** يفصل القيمة الكاملة ("+963911222333") إلى رمز نداء الدولة والرقم المتبقي — أطول رمز مطابق كبادئة أولاً، لتجنّب التباس رمز قصير يطابق بداية رمز أطول (مثل +20 داخل +218) */
function splitPhone(value, dialCodes) {
  if (!value) return { dialCode: '', number: '' };
  const sorted = [...dialCodes].sort((a, b) => b.length - a.length);
  const match = sorted.find((code) => value.startsWith(code));
  return match ? { dialCode: match, number: value.slice(match.length) } : { dialCode: '', number: value.replace(/^\+/, '') };
}

function sanitizeNumberInput(raw) {
  return raw.replace(/[^\d]/g, '');
}

/**
 * رقم هاتف مركّب: اختيار رمز نداء الدولة ثم إدخال الرقم. value/onChange سلسلة
 * واحدة "+<رمز><رقم>" (أو null إن كانت فارغة) — تطابق نفس صيغة رقم الهاتف
 * المتوقعة في الباك اند (UpdateTeacherProfileRequest/CreateTeacherAccountRequest)
 * دون أي تغيير هناك.
 */
export function PhoneNumberField({ value, onChange, label, error = false, errorMessage = null, onBlur, maxLength = 15 }) {
  const { data: countries = [] } = useTaxonomyList('countries');

  const dialCodeOptions = useMemo(
    () => countries.filter((c) => c.dial_code).map((c) => ({ value: c.dial_code, label: `${c.name_ar} (${c.dial_code})` })),
    [countries],
  );

  const { dialCode, number } = useMemo(
    () => splitPhone(value, countries.map((c) => c.dial_code).filter(Boolean)),
    [value, countries],
  );

  const composeAndEmit = (nextDialCode, nextNumber) => {
    const cleanNumber = nextNumber.trim();
    onChange(!nextDialCode && !cleanNumber ? null : `${nextDialCode}${cleanNumber}`);
  };

  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-sm font-semibold text-ink">{label}</span>}
      <div className="flex gap-2">
        <SmoothSelect
          className="w-40 shrink-0"
          value={dialCode}
          onChange={(v) => composeAndEmit(v, number)}
          options={dialCodeOptions}
          placeholder="+---"
        />
        <input
          type="tel"
          inputMode="tel"
          dir="ltr"
          maxLength={maxLength}
          value={number}
          onChange={(e) => composeAndEmit(dialCode, sanitizeNumberInput(e.target.value))}
          onBlur={onBlur}
          aria-invalid={error}
          className={`w-full rounded-btn border bg-white p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
            error
              ? 'border-accent-pink focus:border-accent-pink focus:ring-accent-pink/20'
              : 'border-line focus:border-primary focus:ring-primary/20'
          }`}
        />
      </div>
      {error && errorMessage && <span className="text-xs text-accent-pink">{errorMessage}</span>}
    </div>
  );
}
