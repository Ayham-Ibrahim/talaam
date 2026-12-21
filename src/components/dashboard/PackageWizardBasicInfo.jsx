import { useEffect, useState } from "react";
import { Users, User, Gift, Wallet, Check, SlidersHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import { SmoothSelect } from "./SmoothSelect";
import { MultiSelectChips } from "./MultiSelectChips";
import { ApiErrorList } from "@/components/ui";
import { packageErrorLabel, PACKAGE_FIELDS_WITH_INLINE_ERRORS, isScheduleErrorKey } from "@/lib/packageErrorLabel";
import { useTaxonomyList } from "@/hooks/useTaxonomy";
import { useCurriculumSubjectsForSelection } from "@/hooks/useCurriculumSubjects";
import { useGradeOptions } from "@/hooks/useGradeOptions";
import { useStagesForSelection } from "@/hooks/useCurriculumStageGrades";
import { useT } from "@/hooks/useT";

/** نفس المجموعة بغض النظر عن الترتيب */
const sameIds = (a, b) => a.length === b.length && a.every((id) => b.includes(id));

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

export function PackageWizardBasicInfo({
  data,
  onChange,
  onNext,
  serverErrors,
  flexibleQuota,
  ownsFlexibleSlot = false,
  myCurricula = [],
  mySubjects = [],
  isLoadingMyProfile = false,
  isUniversity = false,
  savedPackage = null,
}) {
  const t = useT();
  const [touched, setTouched] = useState(false);

  const { data: stages = [] } = useTaxonomyList("stages");
  const { data: allSubjects = [] } = useTaxonomyList("subjects");

  /**
   * المناهج والمواد المعروضة هون مقتصرة على يلي المعلم حدّدها فعلاً بملفه
   * الشخصي — لا كل قوائم النظام، كي يبقى ملفه وباقاته متسقين. البحث يقدّم من
   * لديه باقة واحدة تحقق كل الفلاتر، ثم من يطابق ملفه (مادة/منهج) بلا باقة.
   */
  const curriculumOptions = myCurricula.map((c) => ({
    value: c.id,
    label: c.name_ar,
  }));
  /**
   * تجاوز منهج الباقة لحدود المرحلة الموحّدة لو لزم (مثلاً الأمريكي: الصف 9 =
   * أول سنة ثانوية، مش آخر سنة إعدادي — راجع useCurriculumStageGrades.js)،
   * عبر كل المناهج المختارة معاً. "المرحلة" ما عادت حقلاً يدوياً — بتتعيّن تلقائياً
   * تحت (useEffect) من الصفوف المختارة مباشرة، بدل ما يدخلها المعلم.
   */
  const { stageIds: derivedStageIds, isLoading: isLoadingStageGrades } = useStagesForSelection(stages, data.curriculum_ids, data.grades);
  // الصف المخزَّن (value) كانوني موحَّد 1-12 دائماً بغض النظر عن المنهج — بس
  // تسميته المعروضة تتبدّل حسب مصطلح كل منهج مختار (Year للبريطاني، Grade
  // للأمريكي) تماشياً مع جدول معادلة الصفوف الرسمي. باقة بعدة مناهج مع بعض
  // (حالة حقيقية موجودة) بتعرض تسمية كل منهج مربوط فيها سوا — عرض فقط بلا أي
  // تأثير على القيمة المحفوظة.
  const gradeOptions = useGradeOptions(data.curriculum_ids);

  /**
   * خانات المواد الصحيحة لكل تركيبة (منهج × صف) مختارة سوا — باقة بمنهجين
   * (أمريكي + بريطاني مثلاً) لازم تشوف خانات الاتنين، لا أول منهج بالمصفوفة
   * بس (كانت هيك سابقاً فعلياً، ومنهج/صف تاني بالباقة كان يُتجاهل كلياً).
   * لو ما في منهج/صف مختار بعد، أو ما في خانات مُعرَّفة لأي تركيبة من هاي، نرجع
   * لعرض مواد المعلم المعلَنة بملفه الشخصي كلها (fallback إجباري — المعلم ما
   * بينحظر أبداً بسبب نقص تصنيف الأدمن). لمّا في خانات مُعرَّفة، نقتصر إضافياً
   * على تقاطعها مع مواد المعلم المعلَنة — مادة ما ضافها لبروفايله ما بتظهر
   * حتى لو كانت ضمن خانة صحيحة منطقياً لهاد المنهج/الصف.
   */
  const { data: filteredSlots, entries: curriculumSubjectEntries } = useCurriculumSubjectsForSelection(data.curriculum_ids, data.grades);
  const hasFilteredOptions = !isUniversity && filteredSlots.length > 0;
  // مادة المسودة المحفوظة تبقى متاحة ولو لم تكن (أو لم تعد) ضمن ملف المعلم
  const draftSubject = allSubjects.find((s) => s.id === savedPackage?.subject_id);
  const allowedSubjects = draftSubject && !mySubjects.some((s) => s.id === draftSubject.id) ? [draftSubject, ...mySubjects] : mySubjects;
  const allowedSubjectIds = new Set(allowedSubjects.map((s) => s.id));
  // ما لم يغيّر المعلم منهج/صفوف المسودة، مادتها تبقى حتى لو خارج خانات التصنيف
  const draftSelectionUnchanged =
    !!savedPackage && sameIds(data.curriculum_ids, savedPackage.curriculum_ids) && sameIds(data.grades, savedPackage.grades);
  const keepDraftSubject = !!draftSubject && draftSelectionUnchanged;

  /**
   * الجامعي بلا هرمية منهج ← صف ← مادة (الصفوف 1-12 والخانات مدرسية حصراً):
   * مواد ملفه، أو كل المواد الجامعية إن كان ملفه بلا مواد. المادة المحفوظة
   * مسبقاً تبقى ضمن الخيارات دائماً كي لا تختفي من مسودة قديمة.
   */
  const universitySubjects = mySubjects.length > 0 ? mySubjects : allSubjects.filter((s) => s.education_type === "university");
  const savedSubject = allSubjects.find((s) => s.id === data.subject_id);
  const universityOptions = (
    savedSubject && !universitySubjects.some((s) => s.id === savedSubject.id) ? [savedSubject, ...universitySubjects] : universitySubjects
  ).map((s) => ({ value: s.id, label: s.name_ar }));

  // نفس المادة ممكن تطلع ضمن أكتر من تركيبة منهج+صف (لمّا الباقة بعدة مناهج) —
  // أول ظهور لها بيحدد التسمية المعروضة، والبقية تُتجاهل بدل تكرار الخيار بالقائمة
  const schoolOptions = hasFilteredOptions
    ? Array.from(
        filteredSlots
          .flatMap((slot) =>
            slot.options
              .filter((o) => allowedSubjectIds.has(o.subject_id))
              .map((o) => ({
                value: o.subject_id,
                label: slot.slot_label_ar ? `${o.name_ar} — ${slot.slot_label_ar}` : o.name_ar,
              })),
          )
          .reduce((map, opt) => (map.has(opt.value) ? map : map.set(opt.value, opt)), new Map())
          .values(),
      )
    : allowedSubjects.map((s) => ({ value: s.id, label: s.name_ar }));
  if (keepDraftSubject && !schoolOptions.some((o) => o.value === draftSubject.id)) {
    schoolOptions.unshift({ value: draftSubject.id, label: draftSubject.name_ar });
  }
  const subjectOptions = isUniversity ? universityOptions : schoolOptions;

  /**
   * تنبيه (غير مانع): المادة المختارة مصنَّفة رسمياً لبعض المناهج المختارة
   * بس مش لكلها — رغم إنو عنا تصنيف فعلي لهاد المنهج الناقص تحديداً (لا نقص
   * بيانات بس). نحسب لكل منهج مختار مجموعة المواد المصنَّفة له عبر كل صفوفه
   * المختارة سوا، ونقارن المادة الحالية فيها — لتفادي إنذار كاذب لمنهج ما في
   * له ولا خانة بعد (الأدمن لسا ما صنّفه).
   */
  const subjectIdsByCurriculum = new Map();
  curriculumSubjectEntries.forEach(({ curriculumId, slots }) => {
    const set = subjectIdsByCurriculum.get(curriculumId) ?? new Set();
    slots.forEach((slot) => slot.options.forEach((o) => set.add(o.subject_id)));
    subjectIdsByCurriculum.set(curriculumId, set);
  });
  const curriculumIdsWithData = data.curriculum_ids.filter((id) => (subjectIdsByCurriculum.get(id)?.size ?? 0) > 0);
  const matchingCurriculumIds = curriculumIdsWithData.filter((id) => subjectIdsByCurriculum.get(id).has(data.subject_id));
  const subjectCurriculumMismatch =
    !isUniversity && data.subject_id !== "" && curriculumIdsWithData.length > 1 && matchingCurriculumIds.length > 0 && matchingCurriculumIds.length < curriculumIdsWithData.length;
  const mismatchSubjectName = subjectCurriculumMismatch ? (allSubjects.find((s) => s.id === data.subject_id)?.name_ar ?? "") : "";
  const mismatchCurriculumNames = subjectCurriculumMismatch
    ? matchingCurriculumIds
        .map((id) => myCurricula.find((c) => c.id === id)?.name_ar)
        .filter(Boolean)
        .join("، ")
    : "";

  // قبل وصول ملف المعلم وقائمة المواد الخيارات ناقصة — لا يُحكم على المادة بعدها
  const subjectOptionsReady = !isLoadingMyProfile && allSubjects.length > 0;

  /**
   * تبديل المنهج/الصف ممكن يضيّق subjectOptions ويستبعد مادة كانت مختارة
   * مسبقاً — بدون هاد التصحيح كانت القيمة تضل محفوظة بـdata.subject_id
   * "بالخفاء" بينما الحقل بيظهر فاضي بصرياً (SmoothSelect ما بيلاقي قيمتها
   * بالخيارات الجديدة)، فتنحفظ الباقة بمادة ما عاد ظاهرة للمعلم أصلاً.
   */
  useEffect(() => {
    if (isUniversity || !subjectOptionsReady || data.subject_id === "") return;
    const stillValid = subjectOptions.some((o) => o.value === data.subject_id);
    if (!stillValid) onChange({ subject_id: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectOptionsReady, keepDraftSubject, hasFilteredOptions, filteredSlots]);

  /**
   * المرحلة (stage_ids) ما عادت حقلاً يدوياً — بتتعيّن تلقائياً من الصفوف
   * المختارة فعلياً (نفس منطق إخفاء المراحل الفارغة بفلتر البحث، بس بالاتجاه
   * المعاكس: صفوف ← مراحل). لسا لازم تنحفظ على الباقة لمستهلكين تانيين
   * (تقارير الأدمن، صفوف المعلم المشتقة بـPublicTeacherResource...).
   */
  useEffect(() => {
    if (isUniversity) {
      // بلا صفوف تُشتق منها — المرحلة الجامعية تلقائياً، دون المساس بمراحل محفوظة أصلاً
      const universityStageIds = stages.filter((s) => s.education_type === "university").map((s) => s.id);
      if (data.stage_ids.length === 0 && universityStageIds.length > 0) onChange({ stage_ids: universityStageIds });
      return;
    }
    // بلا صفوف لا شيء يُشتق — لا نمسح مراحل مسودة محفوظة
    if (data.grades.length === 0 || isLoadingStageGrades) return;
    // مسودة لم تتغير صفوفها ولا مناهجها تحتفظ بمراحلها المحفوظة (نفس قاعدة الباك اند)
    const computed = draftSelectionUnchanged ? savedPackage.stage_ids : derivedStageIds;
    if (!sameIds(computed, data.stage_ids)) onChange({ stage_ids: computed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.grades, stages, derivedStageIds.join(), isLoadingStageGrades, draftSelectionUnchanged]);

  // المعلم يلي ملفه الشخصي فاضي من مناهج أو مواد ما بقدر ينشئ باقة مدفوعة
  // أصلاً (كل مادة/منهج بالويزارد لازم يكون من يلي أعلنه بملفه) — لازم يكمل
  // ملفه أولاً بدل ما يشوف قوائم فاضية بلا تفسير.
  const profileIncomplete = !isUniversity && !isLoadingMyProfile && (myCurricula.length === 0 || mySubjects.length === 0);

  // هرمية إجبارية بنفس منطق فلتر البحث: منهج ← صف ← مادة — كل حقل معطَّل مع
  // تلميح لحد ما يُختار أبوه. المرحلة انحذفت كحقل يدوي (تتعيّن تلقائياً أعلاه).
  // بما إنها حقول متعددة الاختيار (مش single-select متل الفلتر)، "تغيّر الأب"
  // هون بيعني تحديداً تفريغه بالكامل (المعلم شال كل عناصره) — إضافة/حذف عنصر
  // واحد وبقاء الباقي ما بيصفّر توابعه، لتفادي مسح اختيارات شرعية لمجرد تعديل
  // بسيط (باقة بمنهجين مع بعض مثلاً).
  const curriculumChosen = data.curriculum_ids.length > 0;
  const gradeChosen = data.grades.length > 0;
  // للجامعي: المنهج اختياري، والصف يظهر فقط لو مسودة قديمة محفوظة بصفوف (كي يقدر يزيلها)
  const showCurriculum = !isUniversity || curriculumOptions.length > 0;
  const showGrades = !isUniversity || gradeChosen;

  const handleCurriculumChange = (v) =>
    onChange(!isUniversity && v.length === 0 ? { curriculum_ids: v, grades: [], subject_id: "" } : { curriculum_ids: v });
  const handleGradeChange = (v) => onChange(!isUniversity && v.length === 0 ? { grades: v, subject_id: "" } : { grades: v });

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
    (isTrial || (!profileIncomplete && data.subject_id !== "" && Number(data.sessions_count) > 0 && capacityValid && maxSessionsValid)) &&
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

          {profileIncomplete && (
            <div className="w-full rounded-2xl border border-dashed border-line p-5 text-center text-sm text-ink-soft">
              {t("dashboard.addPackage.profileIncomplete")}{" "}
              <Link to="/complete-profile" className="font-bold text-primary hover:underline">
                {t("dashboard.addPackage.completeProfileCta")}
              </Link>
            </div>
          )}

          {(showCurriculum || showGrades) && (
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {showCurriculum && (
                <MultiSelectChips
                  label={t("dashboard.addPackage.curriculumLabel")}
                  values={data.curriculum_ids}
                  onChange={handleCurriculumChange}
                  options={curriculumOptions}
                  placeholder={t("dashboard.addPackage.selectPlaceholder")}
                  max={20}
                />
              )}
              {showGrades && (
                <MultiSelectChips
                  label={t("dashboard.addPackage.gradeLabel")}
                  values={data.grades}
                  onChange={handleGradeChange}
                  options={gradeOptions}
                  placeholder={t("dashboard.addPackage.selectPlaceholder")}
                  max={12}
                  disabled={!isUniversity && !curriculumChosen}
                  disabledHint={t("dashboard.addPackage.pickCurriculumFirst")}
                />
              )}
            </div>
          )}

          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {isUniversity || gradeChosen ? (
              <SmoothSelect
                label={t("dashboard.addPackage.subjectLabel")}
                value={data.subject_id}
                onChange={(v) => onChange({ subject_id: v })}
                options={subjectOptions}
                placeholder={t("dashboard.addPackage.selectPlaceholder")}
                error={!!subjectError}
                errorMessage={subjectError}
              />
            ) : (
              <div className="flex flex-col items-start gap-1.5">
                <label className="text-sm font-semibold text-primary">{t("dashboard.addPackage.subjectLabel")}</label>
                <div className="w-full rounded-lg border border-dashed border-[#E3E3E3] bg-[#F7F8FA] px-3 py-3 text-xs text-ink-soft">
                  {t("dashboard.addPackage.pickGradeFirst")}
                </div>
              </div>
            )}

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

          {subjectCurriculumMismatch && (
            <div className="w-full rounded-2xl border border-[#FBE8B9] bg-[#FFF8E8] p-3 text-right text-xs text-[#8A6116]">
              {t("dashboard.addPackage.subjectCurriculumMismatch")
                .replace("{subject}", mismatchSubjectName)
                .replace("{curricula}", mismatchCurriculumNames)}
            </div>
          )}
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
