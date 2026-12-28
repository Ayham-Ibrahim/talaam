import { useState } from "react";
import { Crown, GraduationCap, Check } from "lucide-react";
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

/**
 * اسم باقة الدعم كـslug — نفس منطق slugifyPackageTitle لباقات المعلم العادية
 * (PackagesSection.jsx)، مُصدَّر هون لأن درّج باقة الدعم يُفتح من TeacherProfilePage
 * (مش من هاد الملف نفسه متل الباقات العادية)، فلازم نفس دالة التقطيع بالطرفين.
 */
export function slugifySupportPackageTitle(title) {
  return (title ?? "")
    .trim()
    .replace(/[\s]+/g, "-")
    .replace(/[?#&%/]/g, "");
}

/** أيقونة سهم مشاركة/إعادة توجيه — نفس أيقونة ShareButton بباقات المعلم العادية */
function ShareArrowIcon({ size = 24, className = "", ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M590.3872 924.16a61.44 61.44 0 0 1-61.44-61.44v-174.3872c-161.1776-1.3312-279.4496 62.6176-370.5344 199.3728a64.9216 64.9216 0 0 1-78.1824 25.088 64.9728 64.9728 0 0 1-42.1888-70.5024c25.9584-192.8704 100.7104-338.8928 222.1568-433.9712C351.6416 336.6912 452.5568 307.9168 528.896 296.96V145.6128a61.44 61.44 0 0 1 105.984-42.6496l335.0016 358.7584a61.44 61.44 0 0 1 0 85.0432l-334.4896 358.4a61.44 61.44 0 0 1-45.0048 18.9952z" />
    </svg>
  );
}

/** نسخ رابط مباشر لباقة الدعم — فتحه من أي مكان آخر يفتح صفحة المعلم ودرّج هذه الباقة تلقائياً (راجع useEffect بـTeacherProfilePage) */
function ShareButton({ url, corner = "left-5 top-5" }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const copy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(t("teacher.sharePackage"), url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? t("teacher.sharePackageCopied") : t("teacher.sharePackage")}
      title={copied ? t("teacher.sharePackageCopied") : t("teacher.sharePackage")}
      className={`absolute z-20 flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm transition-colors hover:bg-white/30 ${corner}`}
    >
      {copied ? (
        <Check size={14} strokeWidth={2.75} />
      ) : (
        <ShareArrowIcon size={13} />
      )}
      {copied ? t("teacher.sharePackageCopied") : t("teacher.shareLabel")}
    </button>
  );
}

function SupportPackageCard({
  pkg,
  index,
  subjectGradientMap,
  sharePath,
  onShareUrl,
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

      {(sharePath || onShareUrl) && (
        <ShareButton
          url={
            onShareUrl
              ? onShareUrl(pkg)
              : `${window.location.origin}${sharePath}?supportPackage=${slugifySupportPackageTitle(pkg.title)}#support-packages`
          }
        />
      )}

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
  sharePath,
  onShareUrl,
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
            sharePath={sharePath}
            onShareUrl={onShareUrl}
            onBookNow={onBookNow}
            onViewDetails={onViewDetails}
          />
        ))}
      </div>
    </div>
  );
}
