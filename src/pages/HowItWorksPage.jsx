import { motion } from "framer-motion";
import { Video, BarChart3, Bell, CalendarClock } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Seo } from "@/components/seo/Seo";
import { faqJsonLd } from "@/lib/seo";
// eslint-disable-next-line no-unused-vars -- محفوظ عمداً لإعادة استخدامه لاحقاً بدل الفيديو (راجع التعليق عند <HowItWorks />)
import { HowItWorks } from "@/components/home/sections";
import { FaqSection } from "@/components/common/FaqAccordion";
import { useT } from "@/hooks/useT";
import { usePageContentText } from "@/hooks/useMeta";

const TOOL_ICONS = { video: Video, chart: BarChart3, bell: Bell };

// أسئلة شائعة افتراضية — نفس النصوص الموجودة كـdefaultValue بـpageContentFields.js
// (صفحة "how-it-works")، الأدمن يعدّلها من لوحة محتوى الصفحات الثابتة
const DEFAULT_FAQS = [
  {
    question: "كم يستغرق إيجاد معلم وحجز أول حصة؟",
    answer: "عادة بضع دقائق فقط: ابحث عن معلمك، اختر الباقة المناسبة، وأكمل الحجز والدفع أونلاين مباشرة.",
  },
  {
    question: "هل أحتاج تثبيت برنامج لحضور الحصة؟",
    answer: "لا، الحصص تُعقَد عبر منصة فيديو مدمجة بالموقع، يكفي رابط الجلسة من لوحة التحكم ومتصفح حديث.",
  },
  {
    question: "كيف أتابع تقدمي بعد كل حصة؟",
    answer: "تصلك تقارير أداء دورية من المعلم عبر لوحة التحكم، بالإضافة لإمكانية تقييم كل حصة بعد انتهائها.",
  },
];

export function HowItWorksPage() {
  const t = useT();
  const tools = t("howItWorksPage.tools");

  // نص الهيرو + الأسئلة الشائعة قابلان للتعديل من لوحة الأدمن (محتوى الصفحات
  // الثابتة → صفحة كيف تعمل المنصة) — فاضٍ = النص الافتراضي كما هو
  const content = usePageContentText("how-it-works");
  const faqs = (content("faqs", DEFAULT_FAQS) || []).filter((faq) => faq.question && faq.answer);

  return (
    <PageContainer>
      <Seo
        title="كيف تعمل المنصة | TAALAM"
        description="خطوات بسيطة لحجز درسك الخصوصي على TAALAM: ابحث عن معلمك، اختر الباقة المناسبة، واحجز حصتك أونلاين بسهولة وأمان."
        path="/how-it-works"
        pageKey="how-it-works"
        jsonLd={faqJsonLd(faqs)}
      />
      {/* Hero */}
      <section className="container-app mt-8">
        <div className="relative overflow-hidden rounded-[24px] px-8 py-6 shadow-[0_1px_5px_rgba(0,0,0,0.1)] lg:px-16 ">
          <motion.div
            className="absolute inset-0 z-0"
            style={{
              backgroundImage:
                "linear-gradient(120deg, #4B6898, #9E074A, #7A3560, #4B6898)",
              backgroundSize: "300% 300%",
            }}
            animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="pointer-events-none absolute -top-8 left-1/4 h-64 w-3/5 rounded-full bg-white/40 blur-[150px]" />

          <div className="relative z-10 flex items-center justify-between gap-8">
            <div className="max-w-2xl ">
              <h1 className="font-cairo text-3xl font-bold text-white lg:text-4xl">
                {content("hero.title", t("howItWorksPage.heroTitle"))}
              </h1>
              <p className="mt-4 font-cairo text-lg font-medium text-white lg:text-xl">
                {content("hero.subtitle", t("howItWorksPage.heroSubtitle"))}
              </p>
              <p className="mt-2 font-cairo text-base leading-loose text-white/90 lg:text-lg">
                {content("hero.desc", t("howItWorksPage.heroDesc"))}
              </p>
            </div>
            <div className="hidden shrink-0 lg:block">
              <img
                src="/how_it_works/heading.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="h-72 w-auto object-cover drop-shadow-[0_12px_30px_rgba(0,0,0,0.25)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Steps (student/teacher toggle + connected timeline) — مستبدَلة مؤقتاً بفيديو يوتيوب،
          الكومبوننت <HowItWorks /> نفسه محفوظ بلا حذف بـcomponents/home/sections.jsx لإعادته لاحقاً */}
      <section className="container-app mt-20">
        <h2 className="text-center font-cairo text-2xl font-bold text-ink">
          {t("home.howItWorksTitle")}
        </h2>
        <p className="mt-2 text-center font-cairo text-lg text-ink-soft">
          {t("home.howItWorksSubtitle")}
        </p>
        <div className="relative mt-8 aspect-video w-full overflow-hidden rounded-2xl bg-black lg:aspect-auto lg:h-[80vh]">
          <iframe
            src="https://www.youtube.com/embed/3c1YCD9_Ttk"
            title={t("home.howItWorksTitle")}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        </div>
      </section>

      {/* All learning tools in one place */}
      <section className="container-app mt-24 mb-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="text-start">
            <h2 className="font-cairo text-2xl font-bold text-ink lg:text-3xl">
              {t("howItWorksPage.toolsTitle")}
            </h2>
            <p className="mt-4  font-cairo text-base leading-loose text-ink-soft lg:mr-0 lg:ml-auto">
              {t("howItWorksPage.toolsDesc")}
            </p>
            <ul className="mt-8 flex flex-col gap-7 ">
              {tools.map((tool, i) => {
                const Icon = TOOL_ICONS[tool.icon] || Video;
                const alignClass =
                  i === 0 ? "self-start" : i === 1 ? "self-center" : "self-end";
                return (
                  <li
                    key={tool.icon}
                    className={`flex items-center gap-3 ${alignClass}`}
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                      style={{ background: "#E7B2C9" }}
                    >
                      <Icon
                        size={20}
                        strokeWidth={1.75}
                        style={{ color: "#B00852" }}
                      />
                    </span>
                    <span className="font-cairo text-lg font-medium text-ink">
                      {tool.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div
            className="relative mx-auto w-full max-w-[600px]"
            style={{ aspectRatio: "600 / 406" }}
          >
            {/* Floating calendar bubble */}
            <div
              className="absolute z-20 flex items-center justify-center rounded-2xl bg-white shadow-lift"
              style={{
                left: "32%",
                top: "0%",
                width: "9.05%",
                height: "13.37%",
              }}
            >
              <CalendarClock size={22} className="text-primary" />
            </div>

            {/* Dashboard preview */}
            <img
              src="/how_it_works/dashboard.png"
              alt=""
              className="absolute object-contain"
              style={{
                left: "6.67%",
                top: "8.37%",
                width: "85.17%",
                height: "79.71%",
              }}
            />

            {/* Video call mockup */}
            <img
              src="/how_it_works/session.webp"
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute z-20 object-contain drop-shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
              style={{
                left: "77.33%",
                top: "36.95%",
                width: "22.72%",
                height: "63.05%",
              }}
            />

            {/* Floating review card */}
            <img
              src="/how_it_works/rating.png"
              alt=""
              className="absolute z-20 object-contain"
              style={{
                left: "0%",
                top: "76.11%",
                width: "38.5%",
                height: "18.97%",
              }}
            />
          </div>
        </div>
      </section>

      <FaqSection title={t("howItWorksPage.faqTitle")} faqs={faqs} />
    </PageContainer>
  );
}
