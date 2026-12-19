import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useT } from "@/hooks/useT";
import { useCurrencyStore } from "@/store";
import { priceLabel, solidColorForPackage } from "@/components/teacher/PackagesSection";

/**
 * الفيديو التعريفي الرئيسي (أول فيديو فقط — الباقي يظهر بسلايدر منفصل بعد
 * قسم "معلومات المعلم"، عبر TeacherOtherVideosSection) + بطاقة "معلومات
 * المعلم" (ثلثا المساحة، عمود واحد مكدّس) بجانب سكرول مصغّر للباقات (الثلث
 * المتبقي). ارتفاع بطاقة الباقات مربوط بارتفاع صف الفيديو فقط، مش بالعمود
 * الكامل (معلومات المعلم تحته بارتفاعها الطبيعي)؛ وإن ما في فيديو تعريفي
 * بيرتبط ارتفاعها بارتفاع بطاقة معلومات المعلم بدلاً منه. CSS Grid/Flex stretch
 * العادي ما بيكفي لتثبيت ارتفاع الباقات على ارتفاع الفيديو (بيوسّع الصف كله
 * لأطول عنصر بدل العكس)، فبنقيس ارتفاع صف الفيديو فعلياً بالـ JS
 * (ResizeObserver) ونثبّته على بطاقة الباقات — بس على شاشات lg+ حيث
 * العمودين جنب بعض؛ على الموبايل (مكدّسين) بتاخد الباقات ارتفاعها الطبيعي.
 */
export function TeacherVideosAndPackagesRow({ introYoutubeId, packages = [], onSelectPackage, children }) {
  const t = useT();
  const currency = useCurrencyStore((s) => s.currency);
  const [query, setQuery] = useState("");
  const videoRowRef = useRef(null);
  const videoBoxRef = useRef(null);
  const mainColumnRef = useRef(null);
  const [matchedHeight, setMatchedHeight] = useState(null);
  const [videoBoxWidth, setVideoBoxWidth] = useState(null);
  const hasIntroVideo = Boolean(introYoutubeId);

  // تثبيت حجم iframe اليوتيوب بعرض فعلي مُقاس بالبكسل (بدل الاعتماد فقط على
  // CSS بالنِسَب)، ليُعاد تركيبه (remount) عند أي تغيّر حقيقي بالعرض — هذا
  // يلافي خللاً معروفاً حيث يبقى مُشغّل يوتيوب (إطار من نطاق خارجي) مثبّتاً
  // على أول حجم قاسه عند التحميل ولا يعيد احتساب حجمه تلقائياً لاحقاً.
  useEffect(() => {
    const el = videoBoxRef.current;
    if (!el) return undefined;
    const update = () => {
      const width = Math.round(el.offsetWidth / 20) * 20;
      setVideoBoxWidth((prev) => (prev === width ? prev : width));
    };
    update();
    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, [hasIntroVideo]);

  // بوجود فيديو تعريفي رئيسي: ارتفاع الباقات = ارتفاع صف الفيديو. بدونه:
  // ارتفاع الباقات = ارتفاع العمود الأيمن كاملاً (بطاقة معلومات المعلم).
  useLayoutEffect(() => {
    const el = hasIntroVideo ? videoRowRef.current : mainColumnRef.current;
    if (!el || !packages.length) return undefined;

    const update = () => setMatchedHeight(window.matchMedia("(min-width: 1024px)").matches ? el.offsetHeight : null);
    update();

    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);
    window.addEventListener("resize", update);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [hasIntroVideo, packages.length]);

  const filteredPackages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return packages;
    return packages.filter((pkg) => {
      const haystack = [
        pkg.title,
        pkg.subject,
        ...(pkg.curricula ?? []),
        ...(pkg.stages ?? []),
        ...(pkg.grades ?? []).map((g) => `${g}`),
        ...(pkg.grades ?? []).map((g) => `${t("teacher.gradePrefix")} ${g}`),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [packages, query, t]);

  if (!hasIntroVideo && !packages.length && !children) return null;

  return (
    <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
      <div ref={mainColumnRef} className="self-start lg:col-span-2">
        {hasIntroVideo && (
          <div ref={videoRowRef}>
            <p className="mb-2 text-start font-bold text-ink">{t("teacher.introVideoLabel")}</p>

            <div ref={videoBoxRef} className="overflow-hidden rounded-2xl bg-black shadow-card">
              <div className="aspect-video w-full">
                <iframe
                  key={`${introYoutubeId}-${videoBoxWidth ?? "init"}`}
                  className="h-full w-full"
                  src={`https://www.youtube.com/embed/${introYoutubeId}`}
                  title={t("teacher.introVideoLabel")}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        )}

        {children}
      </div>

      {packages.length > 0 && (
        <div className="hidden self-start lg:col-span-1 lg:block">
          <div
            className="flex flex-col"
            style={matchedHeight ? { height: matchedHeight } : undefined}
          >
            <h3 className="mb-3 shrink-0 text-start font-bold text-ink">{t("teacher.packages")}</h3>

            <div className="relative mb-3 shrink-0">
              <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("teacher.packagesSearchPlaceholder")}
                className="w-full rounded-xl border border-line/60 bg-[#FAFAFA] py-2 ps-9 pe-3 text-sm text-ink outline-none transition-colors focus:border-primary/50"
              />
            </div>

            <div className="brand-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pe-2">
              {filteredPackages.length === 0 && (
                <p className="py-6 text-center text-sm text-ink-soft">{t("teacher.packagesNoMatch")}</p>
              )}
              {filteredPackages.map((pkg, index) => {
                const color = solidColorForPackage(pkg, index);
                return (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-2 text-start transition-colors"
                    style={{ borderColor: `${color}55` }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{pkg.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-soft">
                        {pkg.curricula?.length > 0 && <span>{pkg.curricula.join("، ")}</span>}
                        {pkg.subject && <span>{pkg.subject}</span>}
                        {pkg.grades?.length > 0 && (
                          <span>
                            {t("teacher.gradePrefix")} {[...pkg.grades].sort((a, b) => a - b).join("، ")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-center gap-1.5">
                      <p className="font-bold" dir="ltr" style={{ color }}>
                        {pkg.isTrial ? t("teacher.freePackage") : priceLabel(pkg.price, currency)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectPackage?.(pkg)}
                        className="rounded-lg px-2.5 py-1 text-sm font-bold text-white transition-opacity hover:opacity-90"
                        style={{ backgroundColor: color }}
                      >
                        {t("teacher.bookNow")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
