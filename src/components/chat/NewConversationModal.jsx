import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Search, X } from 'lucide-react';
import { Avatar, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useStartConversation } from '@/hooks/useChat';
import { teacherService } from '@/services/teacherService';
import { academicSupporterService } from '@/services/academicSupporterService';
import { useT } from '@/hooks/useT';

/**
 * زر "+" في قائمة المحادثات (للطالب): يبحث بالاسم عن معلم موثّق (بحث السوق العام) أو — للطالب
 * الجامعي فقط، كقسم الدعم الأكاديمي — عن داعم ظاهر للطلاب. الضغط ينشئ المحادثة (أو يعود
 * للقائمة) وينتقل إليها.
 */
const TABS = {
  teachers: {
    labelKey: 'chat.tabTeachers',
    placeholderKey: 'chat.searchTeacherPlaceholder',
    emptyKey: 'chat.noTeachersFound',
    fetch: (q) => teacherService.getTeachers({ q, perPage: 20 }),
    subtitle: (item) => item.typeLabel,
    target: (item) => ({ teacherId: item.id }),
  },
  supporters: {
    labelKey: 'chat.tabSupporters',
    placeholderKey: 'chat.searchSupporterPlaceholder',
    emptyKey: 'chat.noSupportersFound',
    fetch: (q) => academicSupporterService.search({ q: q || undefined, per_page: 20 }),
    subtitle: (item) => item.subjects?.map((s) => s.name).join('، '),
    target: (item) => ({ academicSupporterId: item.id }),
  },
};

export function NewConversationModal({ onClose }) {
  const t = useT();
  const { user } = useAuth();
  const canSeeSupporters = user?.student?.education_type === 'university';
  const [tab, setTab] = useState('teachers');
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const start = useStartConversation();
  const config = TABS[tab];

  useEffect(() => {
    const timer = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['chat', 'newConversationPicker', tab, q],
    queryFn: () => config.fetch(q),
    staleTime: 60_000,
  });
  const items = data?.data ?? [];

  const handlePick = (item) => start.mutate(config.target(item), { onSuccess: onClose });
  const isPendingFor = (item) => {
    const target = config.target(item);
    return start.isPending && Object.keys(target).every((key) => start.variables?.[key] === target[key]);
  };

  const switchTab = (next) => {
    if (next === tab) return;
    setTab(next);
    start.reset();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('chat.newConversation')}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-card"
      >
        <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
          <div className="text-base font-bold text-ink">{t('chat.newConversation')}</div>
          <button type="button" onClick={onClose} aria-label={t('chat.close')} className="text-ink-soft hover:text-ink">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 border-b border-line/60 px-4 py-3">
          {canSeeSupporters && (
            <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F3F8] p-1">
              {Object.entries(TABS).map(([key, tabConfig]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => switchTab(key)}
                  className={`rounded-lg py-1.5 text-sm font-semibold transition-colors ${
                    tab === key ? 'bg-white text-primary shadow-sm' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {t(tabConfig.labelKey)}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft" />
            <input
              type="search"
              autoFocus
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={100}
              placeholder={t(config.placeholderKey)}
              aria-label={t(config.placeholderKey)}
              className="w-full rounded-xl border border-line bg-[#FAFBFD] py-2 pl-3 pr-9 text-sm text-ink outline-none focus:border-primary"
            />
          </div>
          {start.isError && <p className="text-xs text-accent-pink">{start.error?.message}</p>}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-2xl" />
              ))}
            </div>
          ) : !items.length ? (
            <div className="p-4">
              <EmptyState title={t(config.emptyKey)} />
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handlePick(item)}
                    disabled={start.isPending}
                    className="flex w-full items-center gap-3 px-4 py-3 text-right transition-colors hover:bg-line/30 disabled:opacity-60"
                  >
                    <Avatar name={item.name} src={item.avatar} size="sm" className="!h-11 !w-11 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-ink">{item.name}</div>
                      <div className="truncate text-xs text-ink-soft">{config.subtitle(item)}</div>
                    </div>
                    {isPendingFor(item) && <Loader2 size={16} className="shrink-0 animate-spin text-primary" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
