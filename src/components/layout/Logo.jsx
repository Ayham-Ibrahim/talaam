/**
 * TAALAM brand logo — نسخة الأعياد مؤقتة (logo-holiday.png) حتى 2 كانون
 * الثاني، بعدها يُرجَّع src لـ"/logo.png" (ما حذفنا الملف الأصلي، لسا موجود
 * بـpublic/logo.png بلا أي تغيير).
 */
export function Logo({ className = "" }) {
  return (
    <div className={`flex items-center ${className}`}>
      <img src="/logo-holiday.png" alt="TAALAM" width="1856" height="881" className="h-9 w-auto lg:h-14" />
    </div>
  );
}
