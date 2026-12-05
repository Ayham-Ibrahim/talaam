import { motion } from "framer-motion";
import { WhatsAppIcon } from "@/components/icons/SocialIcons";
import { WHATSAPP_DIGITS } from "@/lib/contactNumbers";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/hooks/useT";

/**
 * بطاقة تواصل عائمة دائمة الظهور — بديلنا الخاص لودجة Elfsight الخارجية،
 * بهوية المنصة (ألوان primary، شعارها بدل صورة شخص، نفس نمط بطاقاتنا
 * card/border/radius) بدل أيقونة دائرية مجرّدة لا تحمل أي هوية. الزاوية
 * المقابلة لتوست إشعارات المحادثة (ChatRealtimeBridge، أسفل يسار) كي لا يتصادما.
 *
 * رسالة مُعبَّأة مسبقاً عبر ?text= (ميزة حقيقية بروابط wa.me) — تتضمن اسم
 * المستخدم وبريده إن كان مسجّل دخوله. الزائر المجهول ليس له اسم ولا بريد
 * تقدر الواجهة تلتقطهما: لا متصفح يكشف بريد المستخدم أو اسمه الحقيقي لأي
 * موقع عبر JS لأسباب خصوصية — فتبقى رسالته عامة بلا تخصيص.
 */
function buildPrefillMessage(t, user) {
  if (!user?.name) return t("whatsappWidget.prefillGeneric");
  const contact = user.email ? `${user.name} (${user.email})` : user.name;
  return t("whatsappWidget.prefillWithUser").replace("{contact}", contact);
}

export function WhatsAppWidget() {
  const t = useT();
  const reducedMotion = useReducedMotion();
  const { user, isAuthenticated } = useAuth();

  const prefillText = isAuthenticated ? buildPrefillMessage(t, user) : t("whatsappWidget.prefillGeneric");
  const href = `https://wa.me/${WHATSAPP_DIGITS}?text=${encodeURIComponent(prefillText)}`;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("whatsappWidget.ariaLabel")}
      initial={reducedMotion ? false : { scale: 0.9, opacity: 0, y: 20 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 20, delay: 0.6 }}
      whileHover={reducedMotion ? undefined : { y: -2 }}
      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
      className="fixed bottom-6 right-6 z-[60] flex items-center gap-3 rounded-2xl sm:w-[min(360px,calc(100vw-2rem))] sm:border sm:border-primary/20 sm:bg-primary/5 sm:p-3 sm:shadow-lift sm:backdrop-blur-sm"
    >
      {/* شعار المنصة بدل صورة شخص — أول عنصر بالـDOM كي يبقى أقصى اليمين
          بتخطيط rtl الافتراضي للموقع (طبق الأصل عن موضع الصورة بالمرجع)،
          مع مؤشر "متاح الآن" الأخضر */}
      <span className="relative hidden h-11 w-11 shrink-0 sm:block">
        <span className="flex h-full w-full items-center justify-center rounded-full bg-white p-1.5 shadow-md">
          <img src="/favicon.png" alt="" className="h-full w-full object-contain" />
        </span>
        <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-success" />
      </span>

      {/* نص عام — بلا اسم أو دور شخص بعينه */}
      <span className="hidden min-w-0 flex-1 flex-col text-start sm:flex">
        <span className="truncate font-cairo text-sm font-bold text-ink">
          {t("whatsappWidget.cardTitle")}
        </span>
        <span className="truncate font-cairo text-xs text-ink-soft">
          {t("whatsappWidget.tooltip")}
        </span>
      </span>

      {/* زر واتساب — آخر عنصر فيبقى أقصى اليسار، بلون واتساب الأخضر وشكل مربّع مدوّر كبقية أزرار الموقع */}
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#25D366] shadow-md">
        <WhatsAppIcon size={22} className="text-white" />
      </span>
    </motion.a>
  );
}
