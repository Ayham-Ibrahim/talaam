const DIVIDER_IMAGES = [
  "/holiday/divider-trees.png",
  "/holiday/divider-snowman.png",
  "/holiday/divider-village.png",
  "/holiday/divider-snowflake-chain.png",
];

/**
 * فاصل زخرفي موسمي بين سكاشن الصفحة الرئيسية — مؤقت لفترة الأعياد حتى 2
 * كانون الثاني، بعدها يُزال هالمكوّن واستدعاؤه من HomePage.jsx.
 */
export function SeasonalDivider({ index = 0 }) {
  const src = DIVIDER_IMAGES[index % DIVIDER_IMAGES.length];
  return (
    <div aria-hidden="true" className="container-app flex justify-center py-2 sm:py-4">
      <img
        src={src}
        alt=""
        className="h-auto w-full max-w-3xl opacity-90"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
