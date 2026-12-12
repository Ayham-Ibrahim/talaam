import { useState } from "react";
import { Users, User, Gift, Wallet, Check, SlidersHorizontal } from "lucide-react";
import { SmoothSelect } from "./SmoothSelect";
import { MultiSelectChips } from "./MultiSelectChips";
import { ApiErrorList } from "@/components/ui";
import { packageErrorLabel, PACKAGE_FIELDS_WITH_INLINE_ERRORS, isScheduleErrorKey } from "@/lib/packageErrorLabel";
import { useTaxonomyList } from "@/hooks/useTaxonomy";
import { useT } from "@/hooks/useT";

/** ما تبقّى من أخطاء الباك اند بعد استبعاد ما يُعرض أصلاً كإطار أحمر تحت حقله مباشرة (curriculum_ids, stage_ids, discount_percent, description...) */
function remainingErrors(serverErrors) {
  if (!serverErrors) return null;
  const entries = Object.entries(serverErrors).filter(
    ([key]) => !PACKAGE_FIELDS_WITH_INLINE_ERRORS.has(key) && key !== "teacher_price" && !isScheduleErrorKey(key)
  );
  return entries.length > 0 ? { errors: Object.fromEntries(entries) } : null;
}

/* Training centers never reach this wizard at all (they get their own course wizard) —
   so the only two real session_format values the backend accepts apply here. */
/* نوع العرض أولاً — يحدد شكل بقية النموذج: المدفوعة كما هي، والمجانية قيمها ثابتة */
const OFFER_TYPES = [
  { key: "paid", trial: false, icon: Wallet, bg: "#F0F4FF", color: "#4A6FE0" },
  { key: "trial", trial: true, icon: Gift, bg: "#EAF8EF", color: "#34C759" },
];

const TRIAL_FACTS = ["factIndividual", "factOneSession", "factFree", "factNoSubject"];

const SESSION_TYPES = [
  { key: "individual", icon: User, bg: "#F0FAFD", color: "#6BCEEE" },
  { key: "group", icon: Users, bg: "#FEEDEA", color: "#F74E28" },
];

export function PackageWizardBasicInfo({ data, onChange, onNext, serverErrors, flexibleQuota, ownsFlexibleSlot = false }) {
  const t = useT();
  const [touched, setTouched] = useState(false);

  const { data: subjects = [] } = useTaxonomyList("subjects");
  const { data: curricula = [] } = useTaxonomyList("curricula");
  const { data: stages = [] } = useTaxonomyList("stages");

  const subjectOptions = subjects.map((s) => ({
    value: s.id,
    label: s.name_ar,
  }));
  const curriculumOptions = curricula.map((c) => ({
    value: c.id,
    label: c.name_ar,
  }));
  const stageOptions = stages.map((s) => ({ value: s.id, label: s.name_ar }));
  // لا جدول تصنيف للصفوف (بعكس المراحل) — أرقام صِرفة 1-12 ذاتية الوضوح، تماماً
  // مثل حقل الصف عند تسجيل الطالب (Meta::filters().grades على نفس النمط).
  const gradeOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${t("dashboard.addPackage.gradeOptionLabel")} ${i + 1}`,
  }));

  const isTrial = !!data.is_trial;
  const isGroup = data.session_format === "group";
  // باقة حرة: فردية مدفوعة فقط — الطالب يختار عدد جلساته بين sessions_count (الأدنى) وmax_sessions (الأعلى)
  const isFlexible = !isTrial && !isGroup && !!data.is_flexible;
  const maxSessions = Number(data.max_sessions);
  const maxSessionsValid =
    !isFlexible || (Number.isInteger(maxSessions) && maxSessions >= Math.max(1, Number(data.sessions_count) || 1) && maxSessions <= 200);
  const capacityValid = isGroup ? Number(data.capacity) >= 2 : true;
  // مسافات فقط تُعتبر فارغة — نفس معيار الباك اند (CreatePackageRequest يقلّمها قبل الفحص)
  const descriptionValid = data.description.trim() !== "";
  // المجانية بلا مادة ولا عدد جلسات يحدده المعلم — قيمها ثابتة (جلسة فردية واحدة)
  const isValid =
    data.title.trim() !== "" &&
    (isTrial || (data.subject_id !== "" && Number(data.sessions_count) > 0 && capacityValid && maxSessionsValid)) &&
    descriptionValid;

  // خطأ الباك اند (بعد محاولة حفظ فعلية) له الأولوية دوماً على فحص الفرونت
  // إند المحلي (قبل أي محاولة) — كلاهما يُعرَض بنفس الإطار الأحمر والرسالة
  // أسفل الحقل، فلا يعرف المستخدم أبداً أين الخطأ تحديداً بدون ذلك.
  const titleError = serverErrors?.title?.[0] ?? (touched && data.title.trim() === "" ? t("dashboard.addPackage.titleRequired") : null);
  const subjectError = serverErrors?.subject_id?.[0] ?? (touched && data.subject_id === "" ? t("dashboard.addPackage.subjectRequired") : null);
  const capacityError = serverErrors?.capacity?.[0] ?? (touched && !capacityValid ? t("dashboard.addPackage.capacityInvalid") : null);
  const sessionsCountError =
    serverErrors?.sessions_count?.[0] ?? (touched && !(Number(data.sessions_count) > 0) ? t("dashboard.addPackage.sessionsCountRequired") : null);
  // سقف الأدمن لعدد الباقات الحرة (max_flexible_packages_per_teacher) — الباك اند يفرضه، وهنا يُعرض
  // مسبقاً ويُمنع تفعيل الخيار عند اكتماله (إلغاء تفعيله يبقى متاحاً دائماً)
  const flexibleError = serverErrors?.is_flexible?.[0] ?? null;
  const quotaFull = !!flexibleQuota && flexibleQuota.remaining === 0 && !ownsFlexibleSlot;
  const flexibleLocked = quotaFull && !data.is_flexible;
  const quotaText = !flexibleQuota
    ? null
    : t(
        flexibleQuota.limit === 0
          ? "dashboard.addPackage.flexible.quotaDisabled"
          : ownsFlexibleSlot
            ? "dashboard.addPackage.flexible.quotaOwned"
            : quotaFull
              ? "dashboard.addPackage.flexible.quotaFull"
              : "dashboard.addPackage.flexible.quotaAvailable",
      )
        .replace("{remaining}", flexibleQuota.remaining)
        .replace("{used}", flexibleQuota.used)
        .replace("{limit}", flexibleQuota.limit);
  const maxSessionsError =
    serverErrors?.max_sessions?.[0] ?? (touched && !maxSessionsValid ? t("dashboard.addPackage.flexible.maxRequired") : null);
  const descriptionError =
    serverErrors?.description?.[0] ?? (touched && !descriptionValid ? t("dashboard.addPackage.descriptionRequired") : null);

  const handleNext = () => {
    setTouched(true);
    if (!isValid) return;
    onNext();
  };

  const selectSessionFormat = (format) => {
    if (format === data.session_format) return;
    // الجدول له شكل مختلف تماماً بين الفردية (day_of_week فقط) والجماعية (date+start_time) — لا يصح نقله بين الاثنين
    onChange({
      session_format: format,
      capacity:
        format === "individual"
          ? "1"
          : data.capacity === "1"
            ? ""
            : data.capacity,
      // الجماعية جدولها تواريخ يحددها المعلم — لا تكون حرة
      ...(format === "group" ? { is_flexible: false, max_sessions: "" } : {}),
      schedules: [],
    });
  };

  /** المجانية فردية بجلسة واحدة وسعر صفر، بلا مادة/مناهج/مراحل/صفوف/خصم — الباك اند يفرض ذلك ويرفض غيره */
  const selectOfferType = (trial) => {
    if (trial === isTrial) return;
    if (!trial) {
      onChange({ is_trial: false, sessions_count: "", teacher_price: "" });
      return;
    }
    onChange({
      is_trial: true,
      session_format: "individual",
      capacity: "1",
      sessions_count: "1",
      is_flexible: false,
      max_sessions: "",
      teacher_price: "0",
      subject_id: "",
      curriculum_ids: [],
      stage_ids: [],
      grades: [],
      discount_percent: "",
      // الجدول يختلف شكله بين الفردية والجماعية — لا يصح نقله من جماعية
      schedules: data.session_format === "individual" ? data.schedules : [],
    });
  };

  const otherErrors = remainingErrors(serverErrors);

  return (
    <div className="mt-8 flex flex-col items-end gap-6">
      {otherErrors && <ApiErrorList error={otherErrors} labelFor={packageErrorLabel} className="w-full" />}

      <h3 className="w-full text-right text-base font-bold text-ink">
        {t("dashboard.addPackage.trial.offerTypeLabel")}
      </h3>

      <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
        {OFFER_TYPES.map((type) => {
          const Icon = type.icon;
          const selected = isTrial === type.trial;
          return (
            <button
              key={type.key}
              type="button"
              onClick={() => selectOfferType(type.trial)}
              aria-pressed={selected}
              className={`relative flex flex-col items-center gap-2 rounded-2xl border-2 bg-white p-4 pt-8 text-center shadow-card transition-colors ${
                selected ? "border-primary" : "border-[#F2F2F7] hover:border-primary/30"
              }`}
            >
              <span
                className={`absolute left-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  selected ? "border-primary" : "border-[#626262]"
                }`}
              >
                {selected && <span className="h-3 w-3 rounded-full bg-primary" />}
              </span>

              <div className="flex h-[60px] w-[60px] items-center justify-center rounded-xl" style={{ background: type.bg }}>
                <Icon size={30} style={{ color: type.color }} />
              </div>

              <h4 className="font-bold text-[#2D2D2D]">{t(`dashboard.addPackage.trial.offerTypes.${type.key}.title`)}</h4>
              <p className="text-sm text-ink-soft">{t(`dashboard.addPackage.trial.offerTypes.${type.key}.desc`)}</p>
              <span className="rounded-pill px-3 py-1 text-sm" style={{ background: type.bg, color: type.color }}>
                {t(`dashboard.addPackage.trial.offerTypes.${type.key}.badge`)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex w-full flex-col items-start gap-1.5">
        <label className="text-sm font-semibold text-primary">
          {t("dashboard.addPackage.titleLabel")}
        </label>
        <input
          type="text"
          value={data.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder={t("dashboard.addPackage.titlePlaceholder")}
          aria-invalid={!!titleError}
          className={`w-full rounded-lg border bg-white px-3 py-3 text-right text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
            titleError ? "border-accent-pink" : "border-[#E3E3E3] focus:border-primary"
          }`}
        />
        {titleError && <p className="text-xs text-accent-pink">{titleError}</p>}
      </div>

      {isTrial && (
        <div className="w-full rounded-2xl border border-[#D6F2DF] bg-[#F4FCF6] p-4 text-right">
          <p className="text-sm font-semibold text-[#2D2D2D]">{t("dashboard.addPackage.trial.factsTitle")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TRIAL_FACTS.map((fact) => (
              <span
                key={fact}
                className="inline-flex items-center gap-1.5 rounded-pill bg-white px-3 py-1.5 text-xs font-semibold text-[#2E9E4F] ring-1 ring-[#D6F2DF]"
              >
                <Check size={13} strokeWidth={3} />
                {t(`dashboard.addPackage.trial.${fact}`)}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-soft">{t("dashboard.addPackage.trial.factsHint")}</p>
        </div>
      )}

      {!isTrial && (
        <>
          <h3 className="w-full text-right text-base font-bold text-ink">
            {t("dashboard.addPackage.sessionTypeLabel")}
          </h3>

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {SESSION_TYPES.map((type) => {
              const Icon = type.icon;
              const selected = data.session_format === type.key;
              return (
                <button
                  key={type.key}
                  type="button"
                  onClick={() => selectSessionFormat(type.key)}
                  className="relative flex flex-col items-center gap-2 rounded-2xl border border-[#F2F2F7] bg-white p-4 pt-8 text-center shadow-card transition-colors"
                >
                  <span
                    className={`absolute left-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      selected ? "border-primary" : "border-[#626262]"
                    }`}
                  >
                    {selected && (
                      <span className="h-3 w-3 rounded-full bg-primary" />
                    )}
                  </span>

                  <div
                    className="flex h-[60px] w-[60px] items-center justify-center rounded-xl"
                    style={{ background: type.bg }}
                  >
                    <Icon size={30} style={{ color: type.color }} />
                  </div>

                  <h4 className="font-bold text-[#2D2D2D]">
                    {t(`dashboard.addPackage.sessionTypes.${type.key}.title`)}
                  </h4>
                  <p className="text-sm text-ink-soft">
                    {t(`dashboard.addPackage.sessionTypes.${type.key}.desc`)}
                  </p>
                  <span
                    className="rounded-pill px-3 py-1 text-sm"
                    style={{ background: type.bg, color: type.color }}
                  >
                    {t(`dashboard.addPackage.sessionTypes.${type.key}.badge`)}
                  </span>
                </button>
              );
            })}
          </div>

          {!isGroup && (
            <button
              type="button"
              disabled={flexibleLocked}
              onClick={() => onChange({ is_flexible: !data.is_flexible, max_sessions: data.is_flexible ? "" : data.max_sessions })}
              aria-pressed={isFlexible}
              className={`flex w-full items-start gap-3 rounded-2xl border-2 bg-white p-4 text-right transition-colors disabled:cursor-not-allowed disabled:bg-[#F7F8FA] ${
                isFlexible ? "border-primary" : flexibleLocked ? "border-[#F2F2F7]" : "border-[#F2F2F7] hover:border-primary/30"
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${
                  isFlexible ? "border-primary bg-primary" : "border-[#626262]"
                }`}
              >
                {isFlexible && <Check size={13} strokeWidth={3} className="text-white" />}
              </span>
              <span className="flex flex-col gap-1">
                <span className="flex items-center gap-1.5 font-bold text-[#2D2D2D]">
                  <SlidersHorizontal size={16} className="text-primary" />
                  {t("dashboard.addPackage.flexible.toggleTitle")}
                </span>
                <span className="text-sm text-ink-soft">{t("dashboard.addPackage.flexible.toggleDesc")}</span>
                {quotaText && (
                  <span
                    className={`w-fit rounded-pill px-2.5 py-0.5 text-xs font-semibold ${
                      quotaFull && !ownsFlexibleSlot ? "bg-accent-pink/10 text-accent-pink" : "bg-[#F1EBFF] text-[#6D28D9]"
                    }`}
                  >
                    {quotaText}
                  </span>
                )}
                {flexibleError && <span className="text-xs font-semibold text-accent-pink">{flexibleError}</span>}
              </span>
            </button>
          )}

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <SmoothSelect
              label={t("dashboard.addPackage.subjectLabel")}
              value={data.subject_id}
              onChange={(v) => onChange({ subject_id: v })}
              options={subjectOptions}
              placeholder={t("dashboard.addPackage.selectPlaceholder")}
              error={!!subjectError}
              errorMessage={subjectError}
            />

            <div className="flex flex-col items-start gap-1.5">
              <label className="text-sm font-semibold text-primary">
                {t("dashboard.addPackage.capacityLabel")}
              </label>
              <input
                type="number"
                min={isGroup ? 2 : 1}
                max="100"
                disabled={!isGroup}
                value={data.capacity}
                onChange={(e) => onChange({ capacity: e.target.value })}
                aria-invalid={!!capacityError}
                className={`w-full rounded-lg border bg-white px-3 py-3 text-right text-sm text-ink disabled:bg-[#F7F8FA] disabled:text-ink-soft focus:outline-none ${
                  capacityError ? "border-accent-pink" : "border-[#E3E3E3] focus:border-primary"
                }`}
              />
              {capacityError && <p className="text-xs text-accent-pink">{capacityError}</p>}
            </div>
          </div>

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <MultiSelectChips
              label={t("dashboard.addPackage.curriculumLabel")}
              values={data.curriculum_ids}
              onChange={(v) => onChange({ curriculum_ids: v })}
              options={curriculumOptions}
              placeholder={t("dashboard.addPackage.selectPlaceholder")}
              max={20}
            />
            <MultiSelectChips
              label={t("dashboard.addPackage.stageLabel")}
              values={data.stage_ids}
              onChange={(v) => onChange({ stage_ids: v })}
              options={stageOptions}
              placeholder={t("dashboard.addPackage.selectPlaceholder")}
              max={20}
            />
          </div>
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            <MultiSelectChips
              label={t("dashboard.addPackage.gradeLabel")}
              values={data.grades}
              onChange={(v) => onChange({ grades: v })}
              options={gradeOptions}
              placeholder={t("dashboard.addPackage.selectPlaceholder")}
              max={12}
            />
          </div>
        </>
      )}
      <div className={`grid w-full grid-cols-1 gap-4 ${isTrial ? "" : "sm:grid-cols-2"}`}>
        {!isTrial && (
          <div className="flex w-full flex-col items-start gap-1.5">
            <label className="text-sm font-semibold text-primary">
              {t(isFlexible ? "dashboard.addPackage.flexible.minLabel" : "dashboard.addPackage.sessionsCountLabel")}
            </label>
            <input
              type="number"
              min="1"
              max="200"
              value={data.sessions_count}
              onChange={(e) => onChange({ sessions_count: e.target.value })}
              placeholder={t("dashboard.addPackage.sessionsCountPlaceholder")}
              aria-invalid={!!sessionsCountError}
              className={`w-full   rounded-lg border bg-white px-3 py-3 text-right text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none  ${
                sessionsCountError ? "border-accent-pink" : "border-[#E3E3E3] focus:border-primary"
              }`}
            />
            {sessionsCountError && <p className="text-xs text-accent-pink">{sessionsCountError}</p>}

            {isFlexible && (
              <>
                <label className="mt-2 text-sm font-semibold text-primary">
                  {t("dashboard.addPackage.flexible.maxLabel")}
                </label>
                <input
                  type="number"
                  min={Math.max(1, Number(data.sessions_count) || 1)}
                  max="200"
                  value={data.max_sessions}
                  onChange={(e) => onChange({ max_sessions: e.target.value })}
                  placeholder={t("dashboard.addPackage.flexible.maxPlaceholder")}
                  aria-invalid={!!maxSessionsError}
                  className={`w-full rounded-lg border bg-white px-3 py-3 text-right text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
                    maxSessionsError ? "border-accent-pink" : "border-[#E3E3E3] focus:border-primary"
                  }`}
                />
                {maxSessionsError && <p className="text-xs text-accent-pink">{maxSessionsError}</p>}
              </>
            )}
          </div>
        )}

        <div className="flex w-full flex-col items-start gap-1.5">
          <label className="text-sm font-semibold text-primary">
            {t("dashboard.addPackage.descriptionLabel")}
          </label>

          <textarea
            value={data.description}
            onChange={(e) =>
              onChange({ description: e.target.value.slice(0, 2000) })
            }
            placeholder={t("dashboard.addPackage.descriptionPlaceholder")}
            rows={4}
            aria-invalid={!!descriptionError}
            className={`w-full rounded-lg border px-3 py-2.5 resize-none bg-transparent text-right text-sm text-ink outline-none placeholder:text-[#AEAEB2] ${
              descriptionError ? "border-accent-pink" : "border-[#E3E3E3]"
            }`}
          />
          {descriptionError && <p className="text-xs text-accent-pink">{descriptionError}</p>}
          <div className="text-left text-xs text-[#AEAEB2]">
            {data.description.length}/2000
          </div>
        </div>
      </div>
      <div className="flex w-full">
        <button
          type="button"
          onClick={handleNext}
          className="ml-auto rounded-xl border-2 border-primary bg-primary px-8 py-3 text-sm font-medium text-white hover:bg-primary-hover"
        >
          {t("dashboard.addPackage.next")}
        </button>
      </div>
    </div>
  );
}
