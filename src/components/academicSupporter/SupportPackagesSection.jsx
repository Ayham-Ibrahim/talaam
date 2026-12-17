import { Crown, GraduationCap } from "lucide-react";
import { useT } from "@/hooks/useT";
import { useCurrencyStore } from "@/store";
import { convertPrice } from "@/lib/currency";

const CURRENCY_SYMBOL = { USD: "$", EUR: "€", GBP: "£", AED: "د.إ" };

/** نفس تدرّجات بطاقات باقات المعلم */
const CARD_GRADIENTS = [
  "linear-gradient(135deg, #6498F2E6 0%, #255CB6E6 100%)",
  "linear-gradient(135deg, #C889F7E6 0%, #7B41B0E6 100%)",
  "linear-gradient(135deg, #FEDE99E6 0%, #F37E24E6 100%)",
  "linear-gradient(135deg, #70EADAE6 0%, #15879CE6 100%)",
  "linear-gradient(135deg, #FDBCD6E6 0%, #D5438CE6 100%)",
  "linear-gradient(135deg, #A0DDFDE6 0%, #2F88E3E6 100%)",
  "linear-gradient(135deg, #EA8E9DE6 0%, #CC2A55E6 100%)",
];

/** مساري الموجة الزخرفية بخلفية كل كارد — من التصميم المرجعي بالضبط، بنفس viewBox 0 0 564 392 */
const CARD_WAVE_PATH_1 = "M0 0H360 C326 38 286 78 245 119 C174 188 123 238 0 250Z";
const CARD_WAVE_PATH_2 = "M0 278 C100 273 157 245 229 218 C332 179 421 195 564 244 V392H0Z";

/**
 * إنشاء مفتاح ثابت لمجموعة المواد الموجودة في الباقة.
 * ترتيب المواد لا يؤثر على المفتاح.
 */
function getSubjectKey(pkg) {
  return (pkg.subjects ?? [])
    .map((subject) => String(subject.name ?? "").trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "ar"))
    .join("|")
    .toLowerCase();
}

/**
 * توزيع الألوان على مجموعات المواد بدون Hash.
 * كل مجموعة مواد تحصل على لون ثابت.
 */
function buildSubjectGradientMap(packages = []) {
  const subjectGroups = [
    ...new Set(packages.map(getSubjectKey).filter(Boolean)),
  ].sort((a, b) => a.localeCompare(b, "ar"));

  return Object.fromEntries(
    subjectGroups.map((key, index) => [
      key,
      CARD_GRADIENTS[index % CARD_GRADIENTS.length],
    ]),
  );
}

function priceLabel(amount, code) {
  const value = convertPrice(amount ?? 0, code).toLocaleString("en-US");
  return `${value} ${CURRENCY_SYMBOL[code] ?? code}`;
}

function SupportPackageCard({
  pkg,
  index,
  subjectGradientMap,
  onBookNow,
  onViewDetails,
}) {
  const t = useT();
  const currency = useCurrencyStore((s) => s.currency);

  const subjectKey = getSubjectKey(pkg);

  const gradient =
    subjectGradientMap[subjectKey] ??
    CARD_GRADIENTS[Math.max(index, 0) % CARD_GRADIENTS.length];

  const subjects = pkg.subjects ?? [];

  return (
    <div
      style={{ background: gradient }}
      className="relative z-0 flex min-h-[290px] flex-col overflow-hidden rounded-2xl p-5 text-start shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_26px_rgba(0,0,0,0.2)]"
    >
      {/* موجة زخرفية بخلفية الكارد — من التصميم المرجعي بالضبط، بلا أيقونات */}
      <svg
        viewBox="0 0 564 392"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        aria-hidden="true"
      >
        <path d={CARD_WAVE_PATH_1} fill="white" fillOpacity="0.16" />
        <path d={CARD_WAVE_PATH_2} fill="white" fillOpacity="0.055" />
      </svg>

      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm">
        {pkg.tier === "premium" ? (
          <Crown size={13} className="text-amber-300" />
        ) : (
          <GraduationCap size={13} />
        )}

        {t(
          `academicSupporter.supportPackages.tier${
            pkg.tier === "premium" ? "Premium" : "Basic"
          }`,
        )}
      </span>

      <h4 className="mt-4 text-lg font-bold leading-snug text-white">
        {pkg.title}
      </h4>

      {subjects.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {subjects.slice(0, 3).map((s) => (
            <span
              key={s.id}
              className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white/85"
            >
              {s.name}
            </span>
          ))}

          {subjects.length > 3 && (
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium text-white/85">
              +{subjects.length - 3}
            </span>
          )}
        </div>
      )}

      <p className="mt-2 text-xs font-semibold text-white/75">
        {subjects.length} {t("academicSupporter.supportPackages.subjectsUnit")}
      </p>

      {pkg.description && (
        <p className="mt-3 line-clamp-2 text-sm font-medium leading-relaxed text-white/90">
          {pkg.description}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between pt-4">
        <span dir="ltr" className="text-2xl font-bold leading-none text-white">
          {priceLabel(pkg.price, currency)}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails?.(pkg)}
            className="rounded-xl bg-white/20 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-white/30"
          >
            {t("academicSupporter.supportPackages.fullDetails")}
          </button>

          <button
            type="button"
            onClick={() => onBookNow?.(pkg)}
            className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#1E1E1E] transition hover:bg-white/90"
          >
            {t("academicSupporter.supportPackages.bookNow")}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * باقات الدعم الطلابي.
 * لون كل بطاقة يعتمد على مجموعة المواد الموجودة فيها،
 * وليس على ترتيب البطاقة في القائمة.
 */
export function SupportPackagesSection({
  supportPackages = [],
  onBookNow,
  onViewDetails,
}) {
  const t = useT();

  if (!supportPackages.length) return null;

  // بناء خريطة الألوان مرة واحدة لكل عملية Render للقسم
  const subjectGradientMap = buildSubjectGradientMap(supportPackages);

  return (
    <div className="mt-6">
      <h3 className="mb-1 text-start font-bold text-ink">
        {t("academicSupporter.supportPackages.title")}
      </h3>

      <p className="mb-4 text-start text-sm text-ink-soft">
        {t("academicSupporter.supportPackages.hint")}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {supportPackages.map((sp, i) => (
          <SupportPackageCard
            key={sp.id}
            pkg={sp}
            index={i}
            subjectGradientMap={subjectGradientMap}
            onBookNow={onBookNow}
            onViewDetails={onViewDetails}
          />
        ))}
      </div>
    </div>
  );
}
