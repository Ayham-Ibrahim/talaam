import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Search, GraduationCap, BookOpen, Bookmark, Users, Building2, History, X } from "lucide-react";
import { useT } from "@/hooks/useT";
import { useSearchSuggestions, useRecentSearches } from "@/hooks/useMeta";

const DEBOUNCE_MS = 250;

const GROUP_META = {
  recent: { icon: History, labelKey: "home.heroSearchRecent" },
  curriculum: { icon: GraduationCap, labelKey: "home.heroSearchCurricula" },
  subject: { icon: BookOpen, labelKey: "home.heroSearchSubjects" },
  grade: { icon: Bookmark, labelKey: "home.heroSearchGrades" },
  teacher: { icon: Users, labelKey: "home.heroSearchTeachers" },
  center: { icon: Building2, labelKey: "home.heroSearchCenters" },
};
const GROUP_ORDER = ["recent", "curriculum", "subject", "grade", "teacher", "center"];

/** يقسّم النص لأجزاء {text, match} — الجزء المطابق لـquery بالترتيب نفسه، لإبرازه بالعرض (bold) */
function splitHighlight(label, query) {
  if (!query) return [{ text: label, match: false }];
  const i = label.toLowerCase().indexOf(query.trim().toLowerCase());
  if (i === -1) return [{ text: label, match: false }];
  return [
    { text: label.slice(0, i), match: false },
    { text: label.slice(i, i + query.trim().length), match: true },
    { text: label.slice(i + query.trim().length), match: false },
  ].filter((part) => part.text !== "");
}

function SuggestionIcon({ type, avatar }) {
  const Icon = GROUP_META[type]?.icon ?? Search;
  if (type === "teacher" && avatar) {
    return (
      <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-surface">
        <img src={avatar} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
      <Icon size={14} />
    </span>
  );
}

/** نافذة البحث المنبثقة — تُركَّب عبر Portal على document.body مباشرة (لا كجزء
    من شجرة الهيرو) لضمان تمركزها بمنتصف الشاشة فعلياً حتى لو كان أحد عناصر
    الهيرو الأب (بطاقة الشرائح القابلة للسحب) يملك transform/overflow-hidden
    يكسر عادةً position:fixed للعناصر الفرعية */
function HeroSearchModal({ placeholder, onClose }) {
  const t = useT();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [value, setValue] = useState("");
  const [debounced, setDebounced] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(-1);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value.trim()), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [value]);

  const { data: suggestions, isLoading } = useSearchSuggestions(debounced, true);
  const matches = suggestions ?? [];

  const { recentSearches, addRecentSearch, clearRecentSearches } = useRecentSearches();
  // آخر عمليات البحث تظهر بس بحالة الفوكس (بلا كتابة)، قبل الاقتراحات الشائعة
  const flatSuggestions = debounced === "" ? [...recentSearches, ...matches] : matches;

  // أول اقتراح يُظلَّل تلقائياً (لا -1) — بدونه كان الضغط على Enter مباشرة
  // بلا تنقّل بالأسهم يتجاهل أي اقتراح مطابق موجود فعلاً (مثلاً "المنهج
  // الأمريكي" ولقطة المنهج ذاته ظاهرة بالقائمة) ويذهب لبحث نصي حر لا يُطابق
  // أي معلم، فيرجع بلا نتائج
  useEffect(() => {
    setHighlightIndex(flatSuggestions.length > 0 ? 0 : -1);
  }, [flatSuggestions]);

  const submitFreeText = () => {
    const trimmed = value.trim();
    if (trimmed) {
      addRecentSearch({ type: "recent", id: `text:${trimmed}`, iconType: "text", label: trimmed, path: `/search?q=${encodeURIComponent(trimmed)}` });
    }
    onClose();
    navigate(`/search${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ""}`);
  };

  const selectSuggestion = (item) => {
    addRecentSearch({
      type: "recent",
      id: item.path,
      iconType: item.iconType ?? item.type,
      label: item.label,
      path: item.path,
      avatar: item.avatar ?? null,
    });
    onClose();
    navigate(item.path);
  };

  // تُستخدَم من زر البحث (أيقونة العدسة) ومن Enter كلاهما — نفس القاعدة
  // بالضبط: فيه اقتراح مظلَّل (الأول تلقائياً إن لم يتنقَّل المستخدم
  // بالأسهم)؟ يُؤخَذ هو وتُطبَّق فلترته (منهج/مادة/معلم)، وإلا بحث نصي حر
  const submitHighlightedOrFreeText = () => {
    const highlighted = flatSuggestions[highlightIndex];
    if (highlighted) selectSuggestion(highlighted);
    else submitFreeText();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((i) => (i + 1 < flatSuggestions.length ? i + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((i) => (i - 1 >= 0 ? i - 1 : flatSuggestions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      submitHighlightedOrFreeText();
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  const groups = GROUP_ORDER
    .map((type) => ({ type, items: flatSuggestions.filter((s) => s.type === type) }))
    .filter((g) => g.items.length > 0);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/25 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div className="relative w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute -top-10 left-0 sm:-top-8 sm:-left-8 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition-colors hover:bg-white/30"
        >
          <X size={22} />
        </button>

        <div className="w-full overflow-hidden rounded-2xl bg-white p-3 text-start shadow-lift">
          <div className="flex items-center gap-2 overflow-hidden rounded-pill border border-line bg-surface">
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              className="flex-1 bg-transparent py-3 pr-5 pl-2 text-sm text-ink outline-none placeholder:text-ink-soft"
            />
            <button
              type="button"
              onClick={submitHighlightedOrFreeText}
              aria-label="بحث"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-hover"
            >
              <Search size={18} />
            </button>
          </div>

          <div className="mt-2 max-h-80 overflow-y-auto">
            {isLoading && flatSuggestions.length === 0 ? (
              <div className="flex items-center justify-center px-4 py-6">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
              </div>
            ) : flatSuggestions.length === 0 ? (
              <p className="px-4 py-3 text-center text-sm text-ink-soft">{t("home.heroSearchEmpty")}</p>
            ) : (
              groups.map((group) => {
                const GroupIcon = GROUP_META[group.type].icon;
                return (
                  <div key={group.type} className="mb-1 last:mb-0">
                    <div className="flex items-center justify-between gap-1.5 px-3 pb-1 pt-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
                        <GroupIcon size={12} />
                        {t(GROUP_META[group.type].labelKey)}
                      </div>
                      {group.type === "recent" && (
                        <button
                          type="button"
                          onClick={clearRecentSearches}
                          className="text-[11px] text-ink-soft transition-colors hover:text-primary"
                        >
                          {t("home.heroSearchClear")}
                        </button>
                      )}
                    </div>
                    <div className={`grid gap-1 ${debounced === "" ? "grid-cols-2" : "grid-cols-1"}`}>
                      {group.items.map((item) => {
                        const flatIndex = flatSuggestions.indexOf(item);
                        const isHighlighted = flatIndex === highlightIndex;
                        return (
                          <button
                            key={`${item.type}-${item.id}`}
                            type="button"
                            onMouseEnter={() => setHighlightIndex(flatIndex)}
                            onClick={() => selectSuggestion(item)}
                            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm transition-colors duration-150 ${
                              isHighlighted ? "bg-primary/10 text-primary" : "text-ink hover:bg-primary/10 hover:text-primary"
                            }`}
                          >
                            <SuggestionIcon type={item.iconType ?? item.type} avatar={item.avatar} />
                            <span className="min-w-0 flex-1 truncate">
                              {splitHighlight(item.label, debounced).map((part, i) => (
                                <span key={i} className={part.match ? "font-bold" : undefined}>
                                  {part.text}
                                </span>
                              ))}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** زر بحث الهيرو — شكله مطابق لحقل بحث عادي، بس هو زر بالفعل: الضغط عليه
    (بأي مكان منه) يفتح نافذة البحث المنبثقة بمنتصف الشاشة بدل فتح قائمة
    منسدلة ملتصقة به */
export function HeroSearchBox({ placeholder, className = "", onOpenChange }) {
  const [open, setOpen] = useState(false);

  const setOpenAndNotify = (next) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenAndNotify(true)}
        className={`flex w-full items-center overflow-hidden rounded-pill border border-line bg-surface text-start transition-colors hover:border-primary/40 ${className}`}
      >
        <span className="flex-1 truncate py-3 pr-5 pl-2 text-sm text-ink-soft">{placeholder}</span>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Search size={18} />
        </span>
      </button>

      {open && <HeroSearchModal placeholder={placeholder} onClose={() => setOpenAndNotify(false)} />}
    </>
  );
}
