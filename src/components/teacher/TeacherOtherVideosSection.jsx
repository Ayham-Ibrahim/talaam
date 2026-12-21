import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useT } from "@/hooks/useT";
import { YoutubeModal } from "@/components/common/YoutubeModal";

/**
 * سلايدر أفقي لبقية فيديوهات المعلم (عدا الفيديو التعريفي الرئيسي الظاهر أعلى
 * الصفحة) — يظهر بعد قسم "معلومات المعلم" مباشرة. على اللابتوب يبين 4 فيديوهات
 * ونص (مع سهم سكرول)، وعلى الموبايل فيديوهين وربع. الضغط على أي فيديو يفتحه
 * بنافذة منبثقة (YoutubeModal).
 */
export function TeacherOtherVideosSection({ videos = [] }) {
  const t = useT();
  const [activeVideo, setActiveVideo] = useState(null);
  const scrollRef = useRef(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const scrolled = Math.abs(el.scrollLeft);
    setCanScrollPrev(scrolled > 4);
    setCanScrollNext(scrolled < maxScroll - 4);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [videos]);

  const scrollByOne = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const item = el.firstElementChild;
    const amount = item ? item.getBoundingClientRect().width + 12 : el.clientWidth * 0.3;
    el.scrollBy({ left: direction * -amount, behavior: "smooth" });
  };

  if (!videos.length) return null;

  return (
    <div className="mt-8 border-t border-line/60 pt-6 text-start">
      <h3 className="mb-3 font-bold text-ink">{t("teacher.otherVideos")}</h3>

      <div className="relative md:px-10">
        {canScrollPrev && (
          <button
            type="button"
            onClick={() => scrollByOne(-1)}
            aria-label="السابق"
            className="absolute start-0 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line/60 bg-white text-primary shadow-md transition-colors hover:border-primary/40 md:flex"
          >
            <ChevronRight size={22} strokeWidth={3} />
          </button>
        )}

        <div
          ref={scrollRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1"
        >
          {videos.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() => setActiveVideo(video.youtubeId)}
              className="group relative aspect-video w-[42%] shrink-0 snap-start overflow-hidden rounded-2xl md:w-[21%]"
            >
              <img
                src={`https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
                alt={video.title || ""}
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/35">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
                  <Play size={16} className="fill-primary text-primary" />
                </span>
              </span>
              {video.title && (
                <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/70 to-transparent p-1.5 text-start text-[10px] font-semibold leading-tight text-white md:p-2 md:text-xs">
                  {video.title}
                </span>
              )}
            </button>
          ))}
        </div>

        {canScrollNext && (
          <button
            type="button"
            onClick={() => scrollByOne(1)}
            aria-label="التالي"
            className="absolute end-0 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line/60 bg-white text-primary shadow-md transition-colors hover:border-primary/40 md:flex"
          >
            <ChevronLeft size={22} strokeWidth={3} />
          </button>
        )}
      </div>

      {activeVideo && <YoutubeModal youtubeId={activeVideo} onClose={() => setActiveVideo(null)} />}
    </div>
  );
}
