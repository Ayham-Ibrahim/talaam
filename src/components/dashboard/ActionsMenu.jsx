import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';

const ACTION_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-xl border border-primary bg-[#EDF0F5] px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10';

const MENU_ITEM_CLASS = 'flex w-full items-center gap-2 px-4 py-2.5 text-right text-sm text-ink hover:bg-[#EDF0F5] hover:text-primary';

const MENU_WIDTH = 210;

/**
 * قائمة إجراءات منسدلة لصف جدول — items: {key, icon, label, onClick | href}.
 * الجدول داخل overflow-x-auto فيقصّ أي قائمة مطلقة الموضع داخله — تُرسم القائمة في body
 * (portal) بموضع fixed محسوب من الزر، وتفتح للأعلى إن لم يتسع ما تحته، وتُغلق بالتمرير.
 */
export function ActionsMenu({ items, label }) {
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [position, setPosition] = useState(null);

  useEffect(() => {
    if (!position) return undefined;
    const close = () => setPosition(null);
    const handleClickOutside = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close();
    };
    const handleKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [position]);

  const toggle = () => {
    if (position) {
      setPosition(null);
      return;
    }
    const rect = buttonRef.current.getBoundingClientRect();
    const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
    const estimatedHeight = items.length * 42 + 12;
    setPosition(
      window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight
        ? { left, bottom: window.innerHeight - rect.top + 4 }
        : { left, top: rect.bottom + 4 },
    );
  };

  return (
    <>
      <button ref={buttonRef} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={Boolean(position)} className={ACTION_BUTTON_CLASS}>
        {label}
        <ChevronDown size={14} className={position ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>
      {position &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            dir="rtl"
            style={{ ...position, width: MENU_WIDTH }}
            className="fixed z-50 overflow-hidden rounded-xl border border-line bg-white py-1.5 shadow-lift"
          >
            {items.map(({ key, icon: Icon, label: itemLabel, onClick, href }) =>
              href ? (
                <a key={key} role="menuitem" href={href} target="_blank" rel="noopener noreferrer" onClick={() => setPosition(null)} className={MENU_ITEM_CLASS}>
                  <Icon size={16} className="shrink-0 text-primary" />
                  {itemLabel}
                </a>
              ) : (
                <button
                  key={key}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPosition(null);
                    onClick();
                  }}
                  className={MENU_ITEM_CLASS}
                >
                  <Icon size={16} className="shrink-0 text-primary" />
                  {itemLabel}
                </button>
              ),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
