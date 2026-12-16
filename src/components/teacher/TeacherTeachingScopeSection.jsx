import { useState } from "react";
import { Award } from "lucide-react";
import { useT } from "@/hooks/useT";

/** Same neon navy used across the header/philosophy sections — kept for one consistent "identity" family */
const NEON_GRADIENT =
  "linear-gradient(135deg, #0E1A4D 0%, #17237E 60%, #1B2E9C 100%)";

export const NEUTRAL_DOT = "#C7D0DF";

export function Chip({
  label,
  dot,
  dotSize = 14,
  flag,
  textColor = "#1E1E1E",
}) {
  return (
    <span
      className="inline-flex items-center gap-[3px] rounded-2xl bg-[#FAFAFA] px-2 py-2 text-sm font-medium"
      style={{ color: textColor }}
    >
      {flag ? (
        <img
          src={flag}
          alt=""
          className="h-4 w-4 shrink-0 rounded-full object-cover"
        />
      ) : (
        dot && (
          <span
            className="shrink-0 rounded-full"
            style={{ width: dotSize, height: dotSize, background: dot }}
          />
        )
      )}
      <span>{label}</span>
    </span>
  );
}

/** One qualification, styled as a dark "achievement badge" card — decorative ruler ticks, no invented stats */
export function QualificationBadgeCard({ label }) {
  const t = useT();
  const [badgeMissing, setBadgeMissing] = useState(false);

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-4 text-start shadow-[0_8px_20px_rgba(15,23,90,0.25)]"
      style={{ background: NEON_GRADIENT }}
    >
      <div className="relative z-10 max-w-[75%]">
        <span className="text-xs font-medium text-white/55">
          {t("teacher.qualificationBadge")}
        </span>
        <h4 className="mt-0.5 truncate text-base font-bold text-white">
          {label}
        </h4>
      </div>

      {/* Badge icon — opposite corner from the text; falls back to a plain award glyph until the SVG asset exists */}
      <span className="absolute end-3 top-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#5FE4FF] ring-1 ring-white/20">
        {badgeMissing ? (
          <Award size={20} />
        ) : (
          <img
            src="/qualification-badge.svg"
            alt=""
            aria-hidden="true"
            className="h-6 w-6 object-contain"
            onError={() => setBadgeMissing(true)}
          />
        )}
      </span>

      {/* Decorative ruler ticks — pure texture, no data claim */}
      <div
        className="relative z-10 mt-4 flex h-4 items-end gap-[3px]"
        aria-hidden="true"
      >
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="w-[2px] rounded-full bg-[#5FE4FF]/50"
            style={{
              height: i % 4 === 0 ? "100%" : i % 2 === 0 ? "65%" : "40%",
            }}
          />
        ))}
      </div>
    </div>
  );
}

