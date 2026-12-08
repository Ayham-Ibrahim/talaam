import { useRef, useState } from "react";
import { X } from "lucide-react";
import { ApiErrorList } from "@/components/ui";
import { Drawer } from "@/components/ui/Drawer";
import { SmoothSelect } from "@/components/dashboard/SmoothSelect";
import { useFilters } from "@/hooks/useMeta";
import { useHeroPackagePicker } from "@/hooks/useAdminSettings";

const HERO_WIDGET_TYPE_LABELS = {
  photo: "صورة عادية",
  package_offer: "عرض خاص (باقة)",
  campaign_countdown: "حملة / عدّ تنازلي",
  subject_picker: "اختيار سريع للمواد",
  featured_teachers: "معلمون مميزون",
};

const FILE_INPUT_CLASS =
  "flex-1 text-xs text-ink-soft file:ml-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary";
const FIELD_CLASS = "rounded-btn border border-line bg-white p-2.5 text-xs text-ink focus:border-primary focus:outline-none";

/** ISO -> قيمة محلية لحقل input[type=datetime-local] (الباك يتوقع نفسها عند الحفظ) */
function toDatetimeLocalValue(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** عنوان قسم مرقّم — يفصل الفورم الطويل لخطوات واضحة كي لا يتلبك من يدخل البيانات */
function SectionLabel({ index, text, hint }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
          {index}
        </span>
        <span className="text-xs font-bold text-ink">{text}</span>
      </div>
      {hint && <span className="pr-7 text-[11px] text-ink-soft">{hint}</span>}
    </div>
  );
}

/**
 * دروار إضافة/تعديل عنصر هيرو واحد — مستقل بالكامل عن قائمة العناصر (يملك
 * حالته الخاصة ويستدعي onSave(payload) فقط عند الحفظ، فـHeroImagesManager لا
 * يعرف شيئاً عن تفاصيل الحقول). يُركَّب/يُفكَّك بالكامل من الأب حسب isFormOpen
 * (راجع HeroImagesManager) فتُعاد تهيئة حالته من الصفر بكل فتح. الحقول
 * مقسَّمة لأقسام مرقَّمة (نوع → صورة → بيانات خاصة بالنمط → نص مخصَّص اختياري)
 * بدل فورم طويل غير منظَّم، وتظهر بلوحة جانبية (Drawer) بدل مودال مركزي.
 */
export function HeroImageFormModal({ item, onSave, onClose, isPending, error }) {
  const isEditing = !!item;
  const fileInputRef = useRef(null);
  const backgroundFileInputRef = useRef(null);

  const [newType, setNewType] = useState(item?.type ?? "photo");
  const [newSubjectId, setNewSubjectId] = useState("");
  const [newSortCheapest, setNewSortCheapest] = useState(false);
  const [newPackageId, setNewPackageId] = useState(item?.package?.id ? String(item.package.id) : "");
  const [newFile, setNewFile] = useState(null);
  const [newBackgroundFile, setNewBackgroundFile] = useState(null);

  const [widgetBadgeText, setWidgetBadgeText] = useState(item?.badgeText ?? "");
  const [widgetHeading, setWidgetHeading] = useState(item?.heading ?? "");
  const [widgetSubtitle, setWidgetSubtitle] = useState(item?.subtitle ?? "");

  const [campaignDiscountPercent, setCampaignDiscountPercent] = useState(
    item?.campaign?.discountPercent ? String(item.campaign.discountPercent) : "",
  );
  const [campaignEndsAt, setCampaignEndsAt] = useState(toDatetimeLocalValue(item?.campaign?.endsAt));
  const [campaignCtaLink, setCampaignCtaLink] = useState(item?.campaign?.ctaLink ?? "");

  const [subjectPickerCount, setSubjectPickerCount] = useState(item?.subjectCount ? String(item.subjectCount) : "4");

  const [photoCtas, setPhotoCtas] = useState(
    (item?.ctas ?? []).map((cta) => ({ label: cta.label ?? "", link: cta.link ?? "", color: cta.color ?? "" })),
  );

  // سعر قديم وهمي (نمط "عرض خاص" فقط) — يُعرض مشطوباً فوق سعر الباقة الحقيقي بالواجهة
  const [oldPrice, setOldPrice] = useState(item?.oldPrice != null ? String(item.oldPrice) : "");
  // لون خلفية الوسم/الزر — متاحان لكل الأنماط، فاضي = اللون الافتراضي (هوية العلامة)
  const [tagColor, setTagColor] = useState(item?.tagColor ?? "");
  const [buttonColor, setButtonColor] = useState(item?.buttonColor ?? "");

  const { data: filters } = useFilters();
  const subjects = filters?.subjects ?? [];

  const isPackageOffer = newType === "package_offer";
  const isCampaign = newType === "campaign_countdown";
  const isSubjectPicker = newType === "subject_picker";
  const isPhoto = newType === "photo";
  const hasTypeSpecificSection = isPackageOffer || isCampaign || isSubjectPicker || isPhoto;

  const { data: pickerPackages, isLoading: isPickerLoading } = useHeroPackagePicker({
    subjectId: newSubjectId || undefined,
    sortByCheapest: newSortCheapest,
    enabled: isPackageOffer,
  });

  const addPhotoCta = () => setPhotoCtas((prev) => (prev.length >= 2 ? prev : [...prev, { label: "", link: "", color: "" }]));
  const updatePhotoCta = (index, field, value) =>
    setPhotoCtas((prev) => prev.map((cta, i) => (i === index ? { ...cta, [field]: value } : cta)));
  const removePhotoCta = (index) => setPhotoCtas((prev) => prev.filter((_, i) => i !== index));

  const isCampaignValid = !isCampaign || (campaignDiscountPercent && campaignEndsAt);
  const canSubmit = (isEditing || newFile) && (!isPackageOffer || newPackageId) && isCampaignValid;

  const handleTypeChange = (key) => {
    setNewType(key);
    setNewPackageId("");
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSave({
      file: newFile || undefined,
      backgroundFile: isPackageOffer ? newBackgroundFile || undefined : undefined,
      type: newType,
      packageId: isPackageOffer ? newPackageId : undefined,
      badgeText: widgetBadgeText || undefined,
      heading: widgetHeading || undefined,
      subtitle: widgetSubtitle || undefined,
      campaign: isCampaign
        ? { discountPercent: campaignDiscountPercent, endsAt: campaignEndsAt, ctaLink: campaignCtaLink || undefined }
        : undefined,
      subjectCount: isSubjectPicker ? subjectPickerCount : undefined,
      ctas: isPhoto ? photoCtas.filter((cta) => cta.label || cta.link) : undefined,
      oldPrice: isPackageOffer ? oldPrice || undefined : undefined,
      tagColor: tagColor || undefined,
      buttonColor: buttonColor || undefined,
    });
  };

  return (
    <Drawer open onClose={onClose} title={isEditing ? "تعديل عنصر الهيرو" : "إضافة عنصر هيرو جديد"}>
      <div className="flex flex-col gap-5 text-right">
        {error && <ApiErrorList error={error} />}

        {/* 1. نوع العنصر */}
        <section className="flex flex-col gap-2">
          <SectionLabel index={1} text="نوع العنصر" />
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(HERO_WIDGET_TYPE_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleTypeChange(key)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  newType === key
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-line bg-surface text-ink-soft hover:border-primary/40"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* 2. الصورة/الصور */}
        <section className="flex flex-col gap-2">
          <SectionLabel index={2} text={isPackageOffer ? "صور الباقة" : "الصورة"} />
          <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-ink-soft">
                {isPackageOffer ? "صورة الباقة (تظهر بثمبنيل داخل البطاقة)" : "صورة الهيرو"}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => setNewFile(e.target.files?.[0] ?? null)}
                className={FILE_INPUT_CLASS}
              />
            </label>

            {isPackageOffer && (
              <label className="flex flex-col gap-1">
                <span className="text-xs text-ink-soft">صورة الخلفية (اختياري) — تظهر بملء اللوحة خلف البطاقة</span>
                <input
                  ref={backgroundFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => setNewBackgroundFile(e.target.files?.[0] ?? null)}
                  className={FILE_INPUT_CLASS}
                />
              </label>
            )}

            {isEditing && (
              <span className="text-[11px] text-ink-soft">اترك أي حقل صورة فارغاً للإبقاء على صورته الحالية كما هي</span>
            )}
          </div>
        </section>

        {/* 3. بيانات خاصة بالنمط المختار */}
        {hasTypeSpecificSection && (
          <section className="flex flex-col gap-2">
            <SectionLabel index={3} text="بيانات خاصة بهذا النمط" />

            {isPackageOffer && (
              <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
                <div className="flex flex-wrap items-start gap-3">
                  <SmoothSelect
                    className="flex-1"
                    value={newSubjectId}
                    onChange={(value) => {
                      setNewSubjectId(value);
                      setNewPackageId("");
                    }}
                    placeholder="كل المواد"
                    options={[{ value: "", label: "كل المواد" }, ...subjects]}
                  />
                  <label className="flex h-[46px] items-center gap-1.5 text-xs text-ink-soft">
                    <input type="checkbox" checked={newSortCheapest} onChange={(e) => setNewSortCheapest(e.target.checked)} />
                    الأرخص أولاً
                  </label>
                </div>

                <SmoothSelect
                  value={newPackageId}
                  onChange={setNewPackageId}
                  placeholder={isPickerLoading ? "جارِ التحميل..." : "اختر الباقة..."}
                  options={(pickerPackages ?? []).map((p) => ({
                    value: String(p.id),
                    label: `${p.title} — ${p.teacher?.name} — ${p.subject} — ${p.student_price} ${p.currency} (${p.sessions_count} جلسات)`,
                  }))}
                />

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-ink-soft">
                    السعر القديم (اختياري) — قيمة وهمية تُعرض مشطوبة فوق السعر الحقيقي للباقة
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    placeholder="مثال: 300"
                    className={FIELD_CLASS}
                  />
                </label>
              </div>
            )}

            {isCampaign && (
              <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
                <span className="text-[11px] font-semibold text-ink-soft">الخصم وموعد الانتهاء إلزاميان لهذا النمط</span>
                <div className="flex flex-wrap gap-3">
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={campaignDiscountPercent}
                    onChange={(e) => setCampaignDiscountPercent(e.target.value)}
                    placeholder="نسبة الخصم % (إلزامي)"
                    className={`flex-1 ${FIELD_CLASS}`}
                  />
                  <input
                    type="datetime-local"
                    value={campaignEndsAt}
                    onChange={(e) => setCampaignEndsAt(e.target.value)}
                    className={`flex-1 ${FIELD_CLASS}`}
                  />
                </div>
                <input
                  type="text"
                  value={campaignCtaLink}
                  onChange={(e) => setCampaignCtaLink(e.target.value)}
                  placeholder="رابط زر «احجز الآن بالخصم» (اختياري، افتراضياً /search)"
                  className={FIELD_CLASS}
                />
              </div>
            )}

            {isSubjectPicker && (
              <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
                <label className="text-xs font-semibold text-ink-soft">عدد المواد الظاهرة</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={subjectPickerCount}
                  onChange={(e) => setSubjectPickerCount(e.target.value)}
                  className="w-20 rounded-btn border border-line bg-white p-2 text-xs text-ink focus:border-primary focus:outline-none"
                />
                <span className="text-[11px] text-ink-soft">تُحسب تلقائياً (الأكثر اشتراكاً من الطلاب فعلياً) — بلا اختيار يدوي</span>
              </div>
            )}

            {isPhoto && (
              <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-ink-soft">
                    أزرار CTA (اختياري، حتى زرّين) — فاضي = أزرار البحث/التواصل الافتراضية
                  </span>
                  {photoCtas.length < 2 && (
                    <button type="button" onClick={addPhotoCta} className="text-xs font-semibold text-primary hover:text-primary-hover">
                      + إضافة زر
                    </button>
                  )}
                </div>

                {photoCtas.map((cta, i) => (
                  <div key={i} className="flex flex-col gap-2 rounded-lg border border-line bg-white p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-ink-soft">زر {i + 1}</span>
                      <button type="button" onClick={() => removePhotoCta(i)} aria-label="حذف الزر" className="text-ink-soft hover:text-accent-pink">
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={cta.label}
                        onChange={(e) => updatePhotoCta(i, "label", e.target.value)}
                        placeholder="نص الزر — مثال: ابدأ الآن"
                        className={`${FIELD_CLASS} bg-surface`}
                      />
                      <input
                        type="text"
                        value={cta.link}
                        onChange={(e) => updatePhotoCta(i, "link", e.target.value)}
                        placeholder="الرابط — مثال: /search"
                        className={`${FIELD_CLASS} bg-surface`}
                      />
                      <label className="flex items-center gap-1.5 text-xs text-ink-soft">
                        لون الزر
                        <input
                          type="color"
                          value={cta.color || "#3B5998"}
                          onChange={(e) => updatePhotoCta(i, "color", e.target.value)}
                          className="h-8 w-10 cursor-pointer rounded-md border border-line bg-surface p-0.5"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. ألوان الوسم/الزر — اختياري لكل الأنماط */}
        <section className="flex flex-col gap-2">
          <SectionLabel index={4} text="ألوان العنصر" hint="اختياري — فاضي = لون هويتنا البصرية الافتراضي" />
          <div className="flex flex-wrap gap-5 rounded-xl bg-surface p-3">
            <label className="flex items-center gap-2 text-xs text-ink-soft">
              لون خلفية الوسم/الشارة
              <input
                type="color"
                value={tagColor || "#3B5998"}
                onChange={(e) => setTagColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-md border border-line bg-white p-0.5"
              />
              {tagColor && (
                <button type="button" onClick={() => setTagColor("")} className="text-[11px] text-ink-soft underline hover:text-accent-pink">
                  إعادة الافتراضي
                </button>
              )}
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-soft">
              لون خلفية الزر
              <input
                type="color"
                value={buttonColor || "#3B5998"}
                onChange={(e) => setButtonColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded-md border border-line bg-white p-0.5"
              />
              {buttonColor && (
                <button type="button" onClick={() => setButtonColor("")} className="text-[11px] text-ink-soft underline hover:text-accent-pink">
                  إعادة الافتراضي
                </button>
              )}
            </label>
          </div>
        </section>

        {/* 5. نص الهيرو المخصص — اختياري لكل الأنماط */}
        <section className="flex flex-col gap-2">
          <SectionLabel index={5} text="نص الهيرو المخصص" hint="اختياري — اتركه فارغاً لعرض نص الهيرو الافتراضي" />
          <div className="flex flex-col gap-3 rounded-xl bg-surface p-3">
            <input
              type="text"
              value={widgetBadgeText}
              onChange={(e) => setWidgetBadgeText(e.target.value)}
              placeholder="نص الشارة — مثال: عرض الموسم - لفترة محدودة"
              className={`${FIELD_CLASS} bg-white`}
            />
            <input
              type="text"
              value={widgetHeading}
              onChange={(e) => setWidgetHeading(e.target.value)}
              placeholder="العنوان — يستبدل عنوان الهيرو الافتراضي"
              className={`${FIELD_CLASS} bg-white`}
            />
            <textarea
              rows={2}
              value={widgetSubtitle}
              onChange={(e) => setWidgetSubtitle(e.target.value)}
              placeholder="الوصف الفرعي"
              className={`resize-y ${FIELD_CLASS} bg-white`}
            />
          </div>
        </section>

        <div className="sticky bottom-0 -mx-5 -mb-5 mt-2 flex gap-3 border-t border-line bg-white px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-line py-2.5 text-sm font-medium text-ink-soft transition-colors hover:bg-canvas"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || !canSubmit}
            className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? "جارِ الحفظ..." : isEditing ? "حفظ التعديلات" : "إضافة"}
          </button>
        </div>
      </div>
    </Drawer>
  );
}
