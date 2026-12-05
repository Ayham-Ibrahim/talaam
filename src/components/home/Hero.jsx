import { useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Search,
  ShieldCheck,
  Video,
  Clock,
  Headphones,
  CheckCircle2,
} from "lucide-react";
import { useT } from "@/hooks/useT";
import { usePageContentText, useHeroImages } from "@/hooks/useMeta";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { BackgroundParticles } from "@/motion/components";

gsap.registerPlugin(ScrollTrigger);

// التصميم القديم الثابت (الصورة والتدرّج الأصليان، بلا قناع SVG) — يظهر
// افتراضياً ما دام الأدمن لم يرفع أي صورة من داشبورد "صور الهيرو" بعد
const DEFAULT_SLIDE = {
  path: "/hero-teacher.webp",
  gradient: ["#4B6898", "#243757", "#35507D"],
};

// قناع SVG بشكل حر (مزوَّد من المستخدم، النسخة الثانية) يُطبَّق على صورة الهيرو بدل القصّ المربّع
const HERO_MASK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 533 475"><path d="M303.442 164.434C306.91 164.919 311.691 165.478 315.291 165.645C317.183 165.732 318.691 165.709 319.517 165.533C319.657 165.503 319.763 165.468 319.842 165.438C319.795 165.392 319.731 165.336 319.643 165.27L319.598 165.235L319.562 165.192C308.232 151.84 305.906 132.757 307.544 114.425C309.183 96.078 314.8 78.3753 319.484 67.6689L320.03 66.4209L320.421 67.7256C326.424 87.7346 335.149 115.633 353.568 136.665C371.951 157.656 400.027 171.848 444.86 164.376C480.9 158.369 503.014 160.938 516.019 166.661C529.046 172.395 532.96 181.32 532.44 187.908L532.376 188.728L531.679 188.294C525.567 184.495 514.937 179.923 502.962 178.591C490.995 177.259 477.722 179.165 466.253 188.261C454.576 197.522 440.249 202.962 427.105 206.006C414.281 208.975 402.55 209.667 395.442 209.388V216.456L436.188 239.434L436.442 239.577V389.153L436.197 389.299L303.197 468.299L302.518 468.703L302.444 467.915L297.516 414.736L217.442 461.157V474.738L216.691 474.302L87.6914 399.302L87.4424 399.157V250.096C63.9598 229.434 44.6685 219.666 30.1152 215.833C15.5109 211.987 5.72554 214.126 1.22168 217.163L0 217.987L0.46875 216.59C1.69778 212.924 6.0408 207.917 14.9346 204.434C23.5629 201.054 36.5072 199.091 55.1787 201.16L57.0029 201.373L57.0205 201.375L57.0381 201.378C71.3633 204.163 83.0089 203.105 92.4258 199.563C101.842 196.022 109.063 189.987 114.519 182.768C125.442 168.314 129.276 149.13 129.442 135.863L129.456 134.768L130.274 135.495C137.58 141.989 141.948 151.772 144.451 161.306C146.828 170.36 147.536 179.249 147.459 185.018L168.442 172.584V78.582L168.69 78.4375L302.69 0.4375L303.442 0V164.434ZM228.441 300.155L228.69 300.3L302.69 343.3L303.441 343.736V312.579L303.192 312.435L229.192 269.435L228.441 268.998V300.155Z" fill="#D9D9D9"/><circle cx="85" cy="164" r="24" fill="#D9D9D9"/><circle cx="387.5" cy="117.5" r="25.5" fill="#D9D9D9"/></svg>`;
const HERO_MASK_URL = `url("data:image/svg+xml,${encodeURIComponent(HERO_MASK_SVG)}")`;
const SLIDE_INTERVAL_MS = 4000;

export function Hero() {
  const t = useT();
  const content = usePageContentText("home");
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const heroRef = useRef(null);
  const titleRef = useRef(null);
  const subtitleRef = useRef(null);
  const contentRef = useRef(null);
  const glow1Ref = useRef(null);
  const glow2Ref = useRef(null);
  const glow3Ref = useRef(null);
  const reducedMotion = useReducedMotion();

  const featureIcons = [ShieldCheck, Video, Clock, Headphones];
  const features = t("home.features");
  const [slideIndex, setSlideIndex] = useState(0);

  // صور الهيرو المرفوعة من داشبورد الأدمن (كل صورة بتدرّجها المحسوَّب وقت
  // الرفع بالسيرفر) — فاضية = التصميم القديم الثابت (صورة وتدرّج أصليان، بلا قناع)
  const { data: heroImages } = useHeroImages();
  const isCustom = (heroImages?.length ?? 0) > 0;
  const slides = isCustom ? heroImages : [DEFAULT_SLIDE];

  const onSearch = () =>
    navigate(`/search${q ? `?q=${encodeURIComponent(q)}` : ""}`);

  // عرض تلقائي بحت — يدور بلا توقف بصرف النظر عن الهوفر، لا تفاعل مع الماوس هنا إطلاقاً
  useEffect(() => {
    if (reducedMotion || slides.length <= 1) return;
    const id = setInterval(
      () => setSlideIndex((i) => (i + 1) % slides.length),
      SLIDE_INTERVAL_MS,
    );
    return () => clearInterval(id);
  }, [reducedMotion, slides.length]);

  // لو صار عدد الصور أقل (حذف أدمن صورة) والمؤشر الحالي صار خارج النطاق
  useEffect(() => {
    if (slideIndex >= slides.length) setSlideIndex(0);
  }, [slideIndex, slides.length]);

  const currentSlide = slides[slideIndex] ?? slides[0];

  useEffect(() => {
    if (reducedMotion || !heroRef.current) return;

    const ctx = gsap.context(() => {
      if (titleRef.current) {
        gsap.set(titleRef.current, { y: 20, opacity: 0 });
        gsap.to(titleRef.current, {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: "power3.out",
          delay: 0.9,
        });
      }

      if (subtitleRef.current) {
        gsap.set(subtitleRef.current, { y: 20, opacity: 0 });
        gsap.to(subtitleRef.current, {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: "power3.out",
          delay: 1.2,
        });
      }

      // Scroll parallax for hero layers
      if (contentRef.current) {
        gsap.to(contentRef.current, {
          y: -40,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1,
          },
        });
      }

      // Mouse parallax via gsap.quickTo
      const layers = [
        {
          ref: glow1Ref,
          xTo: gsap.quickTo(glow1Ref.current, "x", {
            duration: 0.8,
            ease: "power3",
          }),
          yTo: gsap.quickTo(glow1Ref.current, "y", {
            duration: 0.8,
            ease: "power3",
          }),
          factor: 25,
        },
        {
          ref: glow2Ref,
          xTo: gsap.quickTo(glow2Ref.current, "x", {
            duration: 0.8,
            ease: "power3",
          }),
          yTo: gsap.quickTo(glow2Ref.current, "y", {
            duration: 0.8,
            ease: "power3",
          }),
          factor: 15,
        },
        {
          ref: glow3Ref,
          xTo: gsap.quickTo(glow3Ref.current, "x", {
            duration: 0.8,
            ease: "power3",
          }),
          yTo: gsap.quickTo(glow3Ref.current, "y", {
            duration: 0.8,
            ease: "power3",
          }),
          factor: 10,
        },
      ].filter((l) => l.ref.current);

      const handleMouseMove = (e) => {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const nx = (e.clientX - cx) / cx;
        const ny = (e.clientY - cy) / cy;
        layers.forEach((l) => {
          l.xTo(nx * l.factor);
          l.yTo(ny * l.factor);
        });
      };

      window.addEventListener("mousemove", handleMouseMove);
      return () => window.removeEventListener("mousemove", handleMouseMove);
    }, heroRef);

    return () => ctx.revert();
  }, [reducedMotion, t]);

  return (
    <section className="container-app pt-6" ref={heroRef}>
      {/* بحث عائم على الشاشات الصغيرة فقط — فوق البطاقة بالكامل خارج حدودها
          مع مسافة فاصلة، بدل الظهور داخل نص البطاقة كما بالديسكتوب */}
      <div className="relative z-20 mb-4 lg:hidden">
        <div
          className="flex items-center overflow-hidden rounded-card bg-white shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition-all duration-300"
          style={
            focused
              ? { boxShadow: "0 0 0 4px rgba(75,104,152,0.2), 0 10px 30px rgba(0,0,0,0.18)" }
              : undefined
          }
        >
          <button
            onClick={onSearch}
            className="px-4 text-primary"
            aria-label="بحث"
          >
            <Search size={18} />
          </button>
          <input
            value={q}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
            placeholder={t("home.heroSearchPlaceholder")}
            className="flex-1 bg-transparent py-3 pl-4 text-sm text-ink outline-none placeholder:text-ink-soft"
          />
        </div>
      </div>

      <div className="relative flex flex-col justify-center gap-8 overflow-hidden rounded-card px-6 py-10 shadow-soft sm:px-10 lg:flex-row lg:gap-12 lg:py-14">
        {/* Animated gradient background — ألوانها الآن مشتقة من الصورة الحالية بدل الأزرق الثابت.
            AnimatePresence بمفتاح لون الغراديانت تمزج القديم بالجديد (crossfade)
            بدل القفزة المفاجئة بين الألوان عند تبديل الشريحة. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={currentSlide.gradient.join("-")}
            className="absolute inset-0 z-0"
            style={{
              backgroundImage: `linear-gradient(120deg, ${currentSlide.gradient.join(", ")})`,
              backgroundSize: "300% 300%",
            }}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
            }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.1, ease: "easeInOut" },
              backgroundPosition: { duration: 8, repeat: Infinity, ease: "easeInOut" },
            }}
          />
        </AnimatePresence>

        {/* Animated breathing background gradients */}
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(107,206,238,0.15)_0%,transparent_70%)] blur-2xl"
        />

        {/* Premium ambient particles */}
        <BackgroundParticles count={25} color="bg-white/30" />

        {/* Parallax teal glows behind the photo */}
        <div
          ref={glow1Ref}
          className="absolute -right-20 top-56 hidden h-72 w-72 rounded-full bg-[#6BCEEE] opacity-30 lg:block xl:h-[28rem] xl:w-[28rem] blur-[80px]"
        />
        <div
          ref={glow2Ref}
          className="absolute top-36 right-3 hidden h-72 w-72 rounded-full bg-[#6BCEEE] opacity-20 lg:block xl:h-[28rem] xl:w-[28rem] blur-[100px]"
        />
        {/* Soft white glow behind the text for contrast */}
        <div
          ref={glow3Ref}
          className="absolute -left-10 -top-10 h-64 w-[85%] max-w-xl rounded-full bg-white/60 blur-[150px]"
        />

        {/* Teacher photo (right side) — ثابتة بلا أي حركة بكلتا الحالتين.
            افتراضياً (لا صور مرفوعة): التصميم القديم تماماً — نفس الصورة
            والقصّ المربّع الدائري الأصليين، بلا قناع. بعد رفع صورة من
            الداشبورد: قناع SVG حر الشكل (533:475) بدل القصّ العادي. */}
        {isCustom ? (
          <div className="relative z-10 aspect-[533/475] -mx-4 -mt-8 w-[calc(100%+2rem)] shrink-0 self-center overflow-hidden sm:-mx-8 sm:w-[calc(100%+4rem)] lg:mx-0 lg:mt-0 lg:w-[460px] xl:w-[500px]">
            <AnimatePresence initial={false}>
              <motion.img
                key={currentSlide.path}
                src={currentSlide.path}
                alt=""
                fetchpriority={slideIndex === 0 ? "high" : undefined}
                decoding="async"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: "easeInOut" }}
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  objectPosition: "center 65%",
                  WebkitMaskImage: HERO_MASK_URL,
                  maskImage: HERO_MASK_URL,
                  WebkitMaskSize: "100% 100%",
                  maskSize: "100% 100%",
                  WebkitMaskRepeat: "no-repeat",
                  maskRepeat: "no-repeat",
                }}
              />
            </AnimatePresence>
          </div>
        ) : (
          <div className="relative hidden w-[400px] shrink-0 lg:block xl:w-[430px] z-10">
            <img
              src={currentSlide.path}
              alt=""
              fetchpriority="high"
              decoding="async"
              className="absolute -bottom-56 left-0 h-auto w-full rounded-2xl object-cover object-top"
            />
          </div>
        )}

        {/* Text column (left side) */}
        <motion.div
          ref={contentRef}
          initial="hidden"
          animate="visible"
          variants={staggerContainer(0.12)}
          className="relative z-10 flex max-w-xl flex-1 flex-col items-center justify-center gap-5 text-center font-cairo lg:max-w-[65%] lg:items-stretch lg:text-start"
        >
          <motion.span
            variants={fadeUp}
            whileHover={{ scale: 1.05 }}
            className="inline-flex w-fit items-center gap-1.5 rounded-pill bg-white px-3 py-1.5 text-xs font-semibold text-[#34C759] shadow-[0_4px_14px_rgba(0,0,0,0.1)] cursor-default transition-shadow hover:shadow-[0_4px_20px_rgba(52,199,89,0.2)]"
          >
            <CheckCircle2 size={16} /> {content("hero.badge", t("home.heroBadge"))}
          </motion.span>

          <motion.div variants={fadeUp}>
            <h1 ref={titleRef} className="text-2xl font-bold leading-tight text-white lg:text-[48px]">
              <span className="text-white">{content("hero.title1", t("home.heroTitle1"))}</span>
              <br className="lg:hidden" />
              <span className="hidden lg:inline">{"  "}</span>
              <span className="text-[#1E1E1E]">{content("hero.title2", t("home.heroTitle2"))}</span>
            </h1>
          </motion.div>

          <motion.p
            ref={subtitleRef}
            variants={fadeUp}
            className="max-w-2xl text-sm leading-relaxed text-white lg:text-base"
          >
            {content("hero.subtitle", t("home.heroSubtitle"))}
          </motion.p>

          {/* Interactive Search — desktop position (inline, inside the card) */}
          <motion.div variants={fadeUp} className="hidden max-w-md mt-2 lg:flex">
            <motion.div
              animate={{
                boxShadow: focused
                  ? "0 0 0 4px rgba(255,255,255,0.2), 0 10px 30px rgba(0,0,0,0.15)"
                  : "0 4px 14px rgba(0,0,0,0.08)",
              }}
              className="flex flex-1 items-center overflow-hidden rounded-btn bg-white/95 transition-all duration-300 relative group"
            >
              <button
                onClick={onSearch}
                className="px-4 text-primary transition-transform duration-300 group-hover:scale-110 group-active:scale-95"
                aria-label="بحث"
              >
                <Search size={18} />
              </button>
              <input
                value={q}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && onSearch()}
                placeholder={t("home.heroSearchPlaceholder")}
                className="flex-1 bg-transparent py-3 pl-4 text-sm text-ink outline-none placeholder:text-ink-soft placeholder:transition-transform placeholder:duration-300 focus:placeholder:translate-x-1"
              />
            </motion.div>
          </motion.div>

          {/* Feature pills */}
          <motion.div variants={fadeUp} className="flex flex-wrap justify-center gap-4 mt-2 lg:justify-start">
            {features.map((f, i) => {
              const Icon = featureIcons[i];
              return (
                <motion.span
                  key={f}
                  whileHover={{ y: -2, color: "#fff" }}
                  className="inline-flex items-center gap-1.5 text-xs text-white/80 transition-colors cursor-default"
                >
                  <Icon size={14} className="text-[#6BCEEE]" /> {f}
                </motion.span>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
