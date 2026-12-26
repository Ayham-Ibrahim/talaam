import { Search, X } from 'lucide-react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { TEACHER_STATUS_STYLES, TEACHER_TYPE_LABELS } from '@/mocks/admin.mock';
import { useT } from '@/hooks/useT';

export function AdminTeachersFilterBar({ filters, onChange }) {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-4">
      <SmoothSelect
        className="min-w-[200px] flex-1"
        value={filters.status}
        onChange={(v) => onChange('status', v ?? '')}
        placeholder={t('dashboard.adminTeachers.allStatuses')}
        options={Object.entries(TEACHER_STATUS_STYLES).map(([value, style]) => ({ value, label: style.label }))}
        clearable
      />

      <SmoothSelect
        className="min-w-[200px] flex-1"
        value={filters.type}
        onChange={(v) => onChange('type', v ?? '')}
        placeholder={t('dashboard.adminTeachers.allTypes')}
        options={Object.entries(TEACHER_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
        clearable
      />

      <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-line bg-white px-4 py-3">
        <Search size={16} className="shrink-0 text-ink-soft" />
        <input
          type="text"
          autoComplete="off"
          value={filters.q}
          onChange={(e) => onChange('q', e.target.value)}
          placeholder={t('dashboard.adminTeachers.searchPlaceholder')}
          className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
        />
        {filters.q && (
          <button
            type="button"
            onClick={() => onChange('q', '')}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-line/60 hover:text-ink"
            aria-label="تفريغ"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
