import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * عنوان + سهمي تقليب (يمين/يسار) يعرضان عنصرين فقط بكل صفحة من items، مع
 * تفويض شكل الكرت نفسه للمستدعي عبر renderPage (يستلم عنصري الصفحة الحالية).
 * مستخدم بالخبرات السابقة والدورات المتاحة للمركز التدريبي/المدرس الجامعي.
 */
export function PairCarouselSection({ title, icon: Icon, items, renderPage, className = "" }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(items.length / 2));
  const safePage = Math.min(page, pageCount - 1);
  const visible = items.slice(safePage * 2, safePage * 2 + 2);

  return (
    <div className={className}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-bold text-[#1E1E1E]">
          {Icon && <Icon size={18} className="text-primary" />}
          {title}
        </h3>
        {pageCount > 1 && (
          <div dir="ltr" className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F5F7] text-ink-soft transition-colors enabled:hover:bg-[#ECECEF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={safePage === pageCount - 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F5F7] text-ink-soft transition-colors enabled:hover:bg-[#ECECEF] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {renderPage(visible, safePage * 2)}
    </div>
  );
}
