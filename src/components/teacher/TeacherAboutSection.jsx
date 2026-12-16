import { Quote } from "lucide-react";
import { useProfileT } from "@/hooks/useProfileT";

export function TeacherAboutSection({ teacher }) {
  const t = useProfileT(teacher);

  const bio = teacher.bio?.trim();
  if (!bio) return null;

  return (
    <div className="mt-4 rounded-[28px] bg-white p-6 shadow-[0_10px_30px_rgba(17,24,39,0.06)] ring-1 ring-black/[0.03] sm:p-8">
      <div className="text-start">
        <div className="flex items-center justify-start gap-3">
          <h3 className="text-lg font-bold text-[#1E1E1E] sm:text-xl">{t("teacher.about")}</h3>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#5FE4FF]/15 text-[#1FB8D6]">
            <Quote size={18} className="fill-[#5FE4FF]/25" />
          </span>
        </div>
        <p className="mt-4 whitespace-pre-line text-[15px] leading-[1.9] text-[#5B5B5B] sm:text-base">
          {bio}
        </p>
      </div>
    </div>
  );
}
