import { useState } from "react";
import { Play } from "lucide-react";
import { useT } from "@/hooks/useT";
import { YoutubeModal } from "@/components/common/YoutubeModal";

/**
 * سلايدر أفقي لبقية فيديوهات المعلم (عدا الفيديو التعريفي الرئيسي الظاهر أعلى
 * الصفحة) — يظهر بعد قسم "معلومات المعلم" مباشرة. على الشاشات المتوسطة
 * والكبيرة يبين فيديوهين ونص (دعوة بصرية للسحب)، وعلى الموبايل فيديو واحد
 * وطرف من الثاني. الضغط على أي فيديو يفتحه بنافذة منبثقة (YoutubeModal).
 */
export function TeacherOtherVideosSection({ videos = [] }) {
  const t = useT();
  const [activeVideo, setActiveVideo] = useState(null);

  if (!videos.length) return null;

  return (
    <div className="mt-8 border-t border-line/60 pt-6 text-start">
      <h3 className="mb-3 font-bold text-ink">{t("teacher.otherVideos")}</h3>

      <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
        {videos.map((video) => (
          <button
            key={video.id}
            type="button"
            onClick={() => setActiveVideo(video.youtubeId)}
            className="group relative aspect-video w-[82%] shrink-0 snap-start overflow-hidden rounded-2xl md:w-[38%]"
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
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 text-start text-xs font-semibold text-white">
                {video.title}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeVideo && <YoutubeModal youtubeId={activeVideo} onClose={() => setActiveVideo(null)} />}
    </div>
  );
}
