import { Loader2, MessageCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStartConversation } from '@/hooks/useChat';
import { useT } from '@/hooks/useT';

/**
 * زر "محادثة" في بطاقة المعلم/الداعم (variant="icon") وصفحته (variant="neon") — يُمرَّر teacherId
 * أو academicSupporterId. الزائر يُحوَّل لتسجيل الدخول ثم يعود للصفحة، والطالب ينشئ المحادثة
 * (أو يعود للقائمة) ويُنقل إليها. يُخفى عن بقية الأدوار — بدء المحادثة للطلاب فقط.
 */
export function StartChatButton({ teacherId, academicSupporterId, variant = 'icon', className = '', buttonClassName, fullWidth = false, compact = false }) {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const start = useStartConversation();

  if ((!teacherId && !academicSupporterId) || (isAuthenticated && user?.role !== 'student')) return null;

  const label = t('chat.startWithTeacher');
  const neonLabel = t(teacherId ? 'chat.messageTeacher' : 'chat.messageSupporter');

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    start.mutate(teacherId ? { teacherId } : { academicSupporterId });
  };

  const error = start.isError && (
    <span
      role="alert"
      className="absolute left-0 top-full z-30 mt-1 w-48 rounded-lg bg-white p-2 text-[11px] text-accent-pink shadow-lg"
    >
      {start.error?.message}
    </span>
  );

  if (variant === 'neon') {
    return (
      <span className={`relative ${fullWidth ? "flex w-full" : "inline-flex"} ${className}`}>
        <button
          type="button"
          onClick={handleClick}
          disabled={start.isPending}
          aria-label={neonLabel}
          title={neonLabel}
          className={`group/chat flex h-11 items-center gap-2 rounded-full border border-white/25 bg-gradient-to-l from-[#34D399] via-[#10B981] to-[#059669] p-1.5 text-sm font-bold text-white shadow-[0_6px_20px_rgba(16,185,129,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(16,185,129,0.6)] disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${fullWidth ? "w-full justify-center pe-5" : "inline-flex sm:pe-5"}`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#059669] transition-transform duration-200 group-hover/chat:scale-110 motion-reduce:transition-none">
            {start.isPending ? <Loader2 size={16} className="animate-spin" /> : <MessageCircle size={17} strokeWidth={2.4} />}
          </span>
          <span className={`whitespace-nowrap ${fullWidth ? "inline" : "hidden sm:inline"}`}>{neonLabel}</span>
        </button>
        {start.isError && (
          <span role="alert" className="absolute end-0 top-full z-30 mt-2 w-56 rounded-lg bg-white p-2 text-[11px] text-accent-pink shadow-lg">
            {start.error?.message}
          </span>
        )}
      </span>
    );
  }

  if (variant === 'plain') {
    return (
      <span className={`relative ${fullWidth ? "flex w-full" : "inline-flex"} ${className}`}>
        <button
          type="button"
          onClick={handleClick}
          disabled={start.isPending}
          aria-label={neonLabel}
          title={neonLabel}
          className={`inline-flex h-11 min-w-0 items-center justify-center rounded-full bg-white font-bold text-ink shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60 ${compact ? "gap-0.5 px-1.5 text-[11px]" : "gap-2 px-4 text-xs"} ${fullWidth ? "w-full" : ""}`}
        >
          <span className={`flex shrink-0 items-center justify-center rounded-full bg-[#10B981]/10 text-[#059669] ${compact ? "h-6 w-6" : "h-7 w-7"}`}>
            {start.isPending ? <Loader2 size={compact ? 13 : 15} className="animate-spin" /> : <MessageCircle size={compact ? 13 : 15} strokeWidth={2.4} />}
          </span>
          <span className="truncate">{neonLabel}</span>
        </button>
        {start.isError && (
          <span role="alert" className="absolute end-0 top-full z-30 mt-2 w-56 rounded-lg bg-white p-2 text-[11px] text-accent-pink shadow-lg">
            {start.error?.message}
          </span>
        )}
      </span>
    );
  }

  return (
    // className يحدد الموضع (absolute في البطاقة) — وإلا relative كمرجع لرسالة الخطأ المنبثقة
    <span className={className || 'relative'}>
      <button
        type="button"
        onClick={handleClick}
        disabled={start.isPending}
        aria-label={label}
        title={label}
        className={buttonClassName ?? "flex h-10 w-10 items-center justify-center rounded-xl text-[#2D2D2D] transition-transform duration-200 hover:scale-110 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 motion-reduce:transition-none motion-reduce:hover:scale-100"}
      >
        <MessageCircle size={buttonClassName ? 17 : 20} />
      </button>
      {error}
    </span>
  );
}
