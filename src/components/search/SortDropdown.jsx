import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

/** زر ترتيب النتائج المضغوط فوق شبكة البحث — كان قبلاً <span> زخرفياً بلا أي تفاعل */
export function SortDropdown({ value, onChange, options }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3 py-1.5 text-sm text-ink transition-colors hover:border-primary/40"
      >
        {selected?.label}
        <ChevronDown
          size={14}
          className={`text-ink-soft transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute end-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-white py-2 shadow-lift">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-4 py-2.5 text-start text-sm transition-colors duration-150 ${
                  isSelected ? "bg-primary/10 font-semibold text-primary" : "text-ink hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
