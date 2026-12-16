import { motion } from "framer-motion";
import { School, GraduationCap, BookOpen } from "lucide-react";
import { useT } from "@/hooks/useT";
import { usePageContentText } from "@/hooks/useMeta";

const CATEGORY_ICONS = [School, GraduationCap, BookOpen];
const CATEGORY_TYPES = ["school", "university", "training"];

export function SearchHero({ activeType, onSelectType }) {
  const t = useT();
  const categories = t("search.categories");
  // نص مخصَّص اختياري من لوحة الأدمن (محتوى الصفحات الثابتة → صفحة البحث عن معلم)
  const content = usePageContentText("search");

  return (
    <div className="relative overflow-hidden rounded-card px-5 py-8 shadow-soft sm:px-10 sm:py-10">
      <motion.div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: "linear-gradient(120deg, #8B5CF6, #7E57C2, #A78BDA, #8B5CF6)",
          backgroundSize: "300% 300%",
        }}
        animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Soft white glow behind the text */}
      <div className="absolute -left-16 top-2 h-64 w-[75%] max-w-md rounded-full bg-white/70 blur-[120px]" />

      {/* Hero illustration */}
      <img
        src="/search-hero-illustration.webp"
        alt=""
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute -bottom-6 left-2 hidden w-56 sm:block lg:w-72"
      />

      <div className="relative z-10 max-w-lg font-cairo sm:ml-auto">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">
          {content("hero.title", t("search.heroTitle"))}
        </h2>
        <p className="mt-3 text-sm text-white/90 sm:text-base">
          {content("hero.subtitle", t("search.heroSubtitle"))}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          {categories.map((label, i) => {
            const Icon = CATEGORY_ICONS[i];
            const type = CATEGORY_TYPES[i];
            const active = activeType === type;
            return (
              <button
                key={label}
                onClick={() => onSelectType(type)}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-white text-[#4B6898] shadow-md ring-2 ring-white"
                    : "bg-white/10 text-white ring-1 ring-inset ring-white/40 hover:bg-white/20"
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
