import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { ApiErrorList } from '@/components/ui';
import { useT } from '@/hooks/useT';

/** إعدادات قيمتها نسبة مئوية — الباك يرفض ما خارج 0–100 (UpdateSettingRequest) */
const PERCENT_KEYS = new Set(['student_no_show_teacher_compensation_percent']);

/** إعدادات نصية هي قائمة مفصولة بفواصل — تُعرض كبطاقات قابلة للحذف والإضافة (الباك يقسمها على , ، وسطر جديد) */
const LIST_KEYS = new Set(['chat_acknowledgement_phrases']);

const splitList = (value) =>
  String(value ?? '')
    .split(/[,،\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

/**
 * كل إعداد له نوع فعلي (string/boolean/integer/decimal) قادم من الباك — الحقل
 * والقيمة المُرسلة عند الحفظ يجب أن يطابقا هذا النوع، وإلا يرسل input
 * type="number" قيماً نصية مثل "USD" فيرفضها المتصفح صامتاً (Number(value) => NaN).
 */
export function SettingRow({ setting, isPending, error, onSave }) {
  const t = useT();
  const isBoolean = setting.type === 'boolean';
  const isNumeric = setting.type === 'integer' || setting.type === 'decimal';
  const isList = LIST_KEYS.has(setting.key);
  const isPercent = PERCENT_KEYS.has(setting.key);
  const unit = setting.unit ?? (isPercent ? '%' : null);

  const [value, setValue] = useState(isBoolean ? Boolean(setting.value) : String(setting.value ?? ''));

  const isDirty = isBoolean ? value !== Boolean(setting.value) : value !== String(setting.value ?? '');
  const isValid = isBoolean
    ? true
    : isNumeric
      ? value.trim() !== '' && Number.isFinite(Number(value)) && (!isPercent || (Number(value) >= 0 && Number(value) <= 100))
      : value.trim() !== '';

  const handleSave = () => {
    if (isBoolean) {
      onSave(setting.key, value);
    } else if (isNumeric) {
      onSave(setting.key, Number(value));
    } else {
      onSave(setting.key, value);
    }
  };

  const saveButton = isDirty && (
    <button
      type="button"
      disabled={!isValid || isPending}
      onClick={handleSave}
      title={t('dashboard.adminSettings.save')}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn bg-success text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      <Check size={16} />
    </button>
  );

  if (isList) {
    return (
      <div className="border-b border-line/60 py-3 last:border-b-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm text-ink-soft">{setting.label}</span>
            {setting.description && <span className="text-xs text-ink-soft/80">{setting.description}</span>}
          </div>
          {saveButton}
        </div>
        <ListEditor items={splitList(value)} onChange={(items) => setValue(items.join(', '))} t={t} />
        {error && <ApiErrorList error={error} labelFor={() => setting.label} className="mt-2" />}
      </div>
    );
  }

  return (
    <div className="border-b border-line/60 py-3 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-ink-soft">{setting.label}</span>
        <div className="flex items-center gap-2">
          {isBoolean ? (
            <button
              type="button"
              role="switch"
              dir="ltr"
              aria-checked={value}
              onClick={() => setValue((prev) => !prev)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-primary' : 'bg-line'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                  value ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-btn border border-line bg-surface px-3 py-2">
              <input
                type={isNumeric ? 'number' : 'text'}
                min={isPercent ? 0 : undefined}
                max={isPercent ? 100 : undefined}
                dir={isNumeric ? 'ltr' : 'auto'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={`bg-transparent text-sm font-semibold text-ink outline-none ${
                  isNumeric ? 'w-16 text-left' : 'w-56 max-w-full'
                }`}
              />
              <span className="text-xs text-ink-soft">{unit}</span>
            </div>
          )}
          {saveButton}
        </div>
      </div>
      {error && <ApiErrorList error={error} labelFor={() => setting.label} className="mt-2" />}
    </div>
  );
}

function ListEditor({ items, onChange, t }) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const additions = splitList(draft).filter((item) => !items.includes(item));
    if (additions.length) onChange([...items, ...additions]);
    setDraft('');
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-btn border border-line bg-surface p-2">
      {items.map((item, index) => (
        <span
          key={`${item}-${index}`}
          className="flex items-center gap-1 rounded-full bg-primary-light py-1 pe-1.5 ps-3 text-sm text-ink"
        >
          {item}
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            title={t('dashboard.adminSettings.removeListItem')}
            className="flex h-5 w-5 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <div className="flex min-w-[12rem] flex-1 items-center gap-1">
        <input
          type="text"
          dir="auto"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',' || e.key === '،') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={t('dashboard.adminSettings.addListItem')}
          className="flex-1 bg-transparent px-1 py-1 text-sm text-ink outline-none placeholder:text-ink-soft/60"
        />
        {draft.trim() && (
          <button
            type="button"
            onClick={add}
            className="flex h-7 w-7 items-center justify-center rounded-btn bg-primary text-white transition-opacity hover:opacity-90"
          >
            <Plus size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
