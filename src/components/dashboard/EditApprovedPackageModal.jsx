import { useEffect, useState } from 'react';
import { Info, Pencil, X } from 'lucide-react';
import { ApiErrorList, Skeleton } from '@/components/ui';
import { GroupSessionDatesPicker } from './GroupSessionDatesPicker';
import { SmoothSelect } from './SmoothSelect';
import { MultiSelectChips } from './MultiSelectChips';
import { useTeacherPackage, useUpdateApprovedTeacherPackage } from '@/hooks/useDashboard';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { useStagesForSelection } from '@/hooks/useCurriculumStageGrades';
import { useT } from '@/hooks/useT';

/** نفس المجموعة بغض النظر عن الترتيب — لإرسال المناهج/المراحل/الصفوف فقط إن تغيّرت */
const sameIds = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

const inputClass = (hasError) =>
  `w-full rounded-lg border bg-white px-3 py-3 text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
    hasError ? 'border-accent-pink' : 'border-[#E3E3E3] focus:border-primary'
  }`;

/**
 * تعديل باقة معتمدة (PUT /packages/{id}/details) — يُرسل ما تغيّر فقط. العنوان والوصف والمادة
 * والمناهج والمراحل والصفوف وعدد الجلسات تسري فوراً، والسعر الجديد ينتظر موافقة الإدارة وتبقى الباقة بسعرها الحالي حتى ذلك.
 * المجانية: العنوان والوصف فقط. الجماعية: تغيير عدد الجلسات يتطلب تواريخ جديدة، والباك يرفضه
 * إن كان عليها أي حجز (جلساتها مشتركة بين المنضمين).
 */
export function EditApprovedPackageModal({ packageId, onClose }) {
  const t = useT();
  const { data: pkg, isLoading } = useTeacherPackage(packageId);
  const update = useUpdateApprovedTeacherPackage();
  const [form, setForm] = useState(null);
  const [touched, setTouched] = useState(false);
  const { data: subjects = [] } = useTaxonomyList('subjects');
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: stages = [], isLoading: isLoadingStages } = useTaxonomyList('stages');
  // المرحلة ما عادت حقلاً يدوياً هون — بتتعيّن تلقائياً من الصفوف المختارة (راجع stageIds تحت)
  const { stageIds: derivedStageIds, isLoading: isLoadingOverrides } = useStagesForSelection(stages, form?.curriculum_ids ?? [], form?.grades ?? []);

  // نفس قراءة AddPackageModal: الباقة قد تحمل *_ids مباشرة أو العلاقات كاملة
  const initialCurriculumIds = pkg ? (Array.isArray(pkg.curriculum_ids) ? pkg.curriculum_ids : (pkg.curricula ?? []).map((c) => c.id)) : [];
  const initialStageIds = pkg ? (Array.isArray(pkg.stage_ids) ? pkg.stage_ids : (pkg.stages ?? []).map((s) => s.id)) : [];
  const initialGrades = pkg && Array.isArray(pkg.grades) ? pkg.grades : [];

  useEffect(() => {
    if (pkg && form === null) {
      setForm({
        title: pkg.title ?? '',
        description: pkg.description ?? '',
        subject_id: pkg.subject_id ?? '',
        curriculum_ids: initialCurriculumIds,
        grades: initialGrades,
        // طلب سعر معلّق يظهر في الحقل كي يعدّله المعلم أو يعيده للسعر الحالي فيُلغى الطلب
        teacher_price: String(pkg.pending_teacher_price ?? pkg.teacher_price ?? ''),
        sessions_count: String(pkg.sessions_count ?? ''),
        max_sessions: String(pkg.max_sessions ?? ''),
        schedules: (pkg.schedules ?? []).map((s) => ({ date: s.date, start_time: s.start_time?.slice(0, 5) })),
      });
    }
  }, [pkg, form]);

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const k = 'dashboard.teacherPackages.editApproved';

  if (isLoading || !form) {
    return (
      <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="mt-3 h-40 rounded-2xl" />
      </div>
    );
  }

  // المراحل المحفوظة تبقى كما هي ما لم يغيّر المعلم الصفوف/المناهج فعلاً وبقيت صفوف
  // تُشتق منها — وإلا كان تعديل العنوان وحده يمسح مراحل باقة بلا صفوف
  const gradesOrCurriculaChanged = !sameIds(form.grades, initialGrades) || !sameIds(form.curriculum_ids, initialCurriculumIds);
  const needsStages = gradesOrCurriculaChanged && form.grades.length > 0;
  const stageIds = needsStages ? derivedStageIds : initialStageIds;
  const stagesPending = needsStages && (isLoadingStages || isLoadingOverrides);

  const isTrial = !!pkg.is_trial;
  const isGroup = pkg.session_format === 'group';
  // الحرة: عدد الجلسات حدها الأدنى، وحدها الأعلى يسري فوراً بلا مساس بالسعر
  const isFlexible = !!pkg.is_flexible;
  const sessionsCount = Number(form.sessions_count);
  const maxSessions = Number(form.max_sessions);
  const countChanged = !isTrial && sessionsCount !== pkg.sessions_count;
  const maxChanged = isFlexible && maxSessions !== pkg.max_sessions;
  const currentPrice = Number(pkg.pending_teacher_price ?? pkg.teacher_price);
  const priceChanged = !isTrial && Number(form.teacher_price) !== currentPrice;
  const needsDates = isGroup && countChanged;

  const errors = {
    title: !form.title.trim() ? t('dashboard.addPackage.titleRequired') : null,
    subject_id: !isTrial && form.subject_id === '' ? t('dashboard.addPackage.subjectRequired') : null,
    description: !form.description.trim() ? t(`${k}.descriptionRequired`) : null,
    teacher_price: !isTrial && !(Number(form.teacher_price) > 0) ? t('dashboard.addPackage.priceRequired') : null,
    sessions_count: !isTrial && !(Number.isInteger(sessionsCount) && sessionsCount >= 1 && sessionsCount <= 200) ? t(`${k}.sessionsCountRequired`) : null,
    max_sessions:
      isFlexible && !(Number.isInteger(maxSessions) && maxSessions >= Math.max(1, sessionsCount || 1) && maxSessions <= 200)
        ? t(`${k}.maxSessionsRequired`)
        : null,
    schedules:
      needsDates && !(form.schedules.length === sessionsCount && form.schedules.every((s) => s.date && s.start_time))
        ? t('dashboard.addPackage.scheduleRequired')
        : null,
  };
  const isValid = Object.values(errors).every((e) => !e);

  const handleSave = () => {
    setTouched(true);
    if (!isValid || stagesPending) return;

    const payload = {};
    if (form.title.trim() !== pkg.title) payload.title = form.title.trim();
    if (form.description.trim() !== (pkg.description ?? '')) payload.description = form.description.trim();
    if (!isTrial) {
      if (Number(form.subject_id) !== pkg.subject_id) payload.subject_id = Number(form.subject_id);
      if (!sameIds(form.curriculum_ids, initialCurriculumIds)) payload.curriculum_ids = form.curriculum_ids;
      if (stageIds.length > 0 && !sameIds(stageIds, initialStageIds)) payload.stage_ids = stageIds;
      if (!sameIds(form.grades, initialGrades)) payload.grades = form.grades;
    }
    if (priceChanged) payload.teacher_price = Number(form.teacher_price);
    if (countChanged) payload.sessions_count = sessionsCount;
    if (maxChanged) payload.max_sessions = maxSessions;
    if (needsDates) payload.schedules = form.schedules;

    if (Object.keys(payload).length === 0) {
      onClose?.();
      return;
    }

    update.mutate({ id: packageId, payload }, { onSuccess: () => onClose?.() });
  };

  const showError = (key) => touched && errors[key] && <p className="text-xs text-accent-pink">{errors[key]}</p>;

  return (
    <div className="relative rounded-2xl bg-white p-6 shadow-card sm:p-8">
      <button
        type="button"
        onClick={onClose}
        aria-label={t('dashboard.teacherPackages.close')}
        className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
      >
        <X size={18} />
      </button>

      <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
        <Pencil size={20} className="text-primary" />
        {t(`${k}.title`)}
      </h2>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-primary/5 px-3 py-2.5 text-sm text-primary">
        <Info size={16} className="mt-0.5 shrink-0" />
        {t(isTrial ? `${k}.trialNote` : `${k}.note`)}
      </p>

      {pkg.price_change_rejection_reason && !pkg.pending_teacher_price && (
        <p className="mt-3 rounded-xl bg-accent-pink/5 px-3 py-2.5 text-sm text-accent-pink">
          {t(`${k}.lastRejected`)}: {pkg.price_change_rejection_reason}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-primary">{t('dashboard.addPackage.titleLabel')}</span>
          <input value={form.title} maxLength={180} onChange={(e) => set({ title: e.target.value })} className={inputClass(touched && errors.title)} />
          {showError('title')}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-primary">{t('dashboard.addPackage.descriptionLabel')}</span>
          <textarea
            rows={4}
            maxLength={2000}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            className={`${inputClass(touched && errors.description)} resize-none`}
          />
          {showError('description')}
        </label>

        {/* التصنيف يسري فوراً — المجانية بلا مادة ولا مناهج ولا صفوف */}
        {!isTrial && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <SmoothSelect
                label={t('dashboard.addPackage.subjectLabel')}
                value={form.subject_id}
                onChange={(v) => set({ subject_id: v })}
                options={subjects.map((s) => ({ value: s.id, label: s.name_ar }))}
                placeholder={t('dashboard.addPackage.selectPlaceholder')}
                error={!!(touched && errors.subject_id)}
                errorMessage={touched ? errors.subject_id : null}
              />
              <MultiSelectChips
                label={t('dashboard.addPackage.curriculumLabel')}
                values={form.curriculum_ids}
                onChange={(v) => set({ curriculum_ids: v })}
                options={curricula.map((c) => ({ value: c.id, label: c.name_ar }))}
                placeholder={t('dashboard.addPackage.selectPlaceholder')}
                max={20}
              />
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <MultiSelectChips
                label={t('dashboard.addPackage.gradeLabel')}
                values={form.grades}
                onChange={(v) => set({ grades: v })}
                options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${t('dashboard.addPackage.gradeOptionLabel')} ${i + 1}` }))}
                placeholder={t('dashboard.addPackage.selectPlaceholder')}
                max={12}
              />
            </div>
          </>
        )}

        {!isTrial && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-primary">
                {t(isFlexible ? 'dashboard.addPackage.flexible.minLabel' : 'dashboard.teacherPackages.sessionsCount')}
              </span>
              <input
                type="number"
                min="1"
                max="200"
                dir="ltr"
                value={form.sessions_count}
                onChange={(e) => set({ sessions_count: e.target.value })}
                className={`${inputClass(touched && errors.sessions_count)} text-left`}
              />
              {showError('sessions_count')}
              <span className="text-xs text-ink-soft">
                {t(isGroup ? `${k}.groupSessionsNote` : isFlexible ? `${k}.flexibleSessionsNote` : `${k}.sessionsNote`)}
              </span>
            </label>

            {isFlexible && (
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-primary">{t(`${k}.maxSessionsLabel`)}</span>
                <input
                  type="number"
                  min="1"
                  max="200"
                  dir="ltr"
                  value={form.max_sessions}
                  onChange={(e) => set({ max_sessions: e.target.value })}
                  className={`${inputClass(touched && errors.max_sessions)} text-left`}
                />
                {showError('max_sessions')}
                <span className="text-xs text-ink-soft">{t(`${k}.maxSessionsNote`)}</span>
              </label>
            )}

            {/* السعر أخيراً — بعد عدد الجلسات (وحدّيها في الحرة) */}
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-primary">{t('dashboard.addPackage.priceLabel')}</span>
              <input
                type="number"
                min="0"
                max="100000"
                dir="ltr"
                value={form.teacher_price}
                onChange={(e) => set({ teacher_price: e.target.value })}
                className={`${inputClass(touched && errors.teacher_price)} text-left`}
              />
              {showError('teacher_price')}
              {pkg.pending_teacher_price != null ? (
                <span className="text-xs text-[#FF8D28]">
                  {t(`${k}.pendingPrice`)} — {t(`${k}.currentPrice`)}: {pkg.teacher_price} د.إ
                </span>
              ) : (
                priceChanged && <span className="text-xs text-[#FF8D28]">{t(`${k}.priceNeedsApproval`)}</span>
              )}
            </label>
          </div>
        )}

        {needsDates && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-primary">{t('dashboard.addPackage.groupScheduleHint')}</span>
            <GroupSessionDatesPicker schedules={form.schedules} onChange={(schedules) => set({ schedules })} sessionsCount={sessionsCount} />
            {showError('schedules')}
          </div>
        )}
      </div>

      {update.error && <ApiErrorList error={update.error} labelFor={() => null} className="mt-4" />}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-line px-8 py-3 text-sm font-medium text-ink-soft hover:bg-line/30"
        >
          {t('dashboard.addPackage.back')}
        </button>
        <button
          type="button"
          disabled={update.isPending || stagesPending}
          onClick={handleSave}
          className="rounded-xl border-2 border-primary bg-primary px-8 py-3 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {update.isPending ? t('dashboard.addPackage.saving') : t(`${k}.save`)}
        </button>
      </div>
    </div>
  );
}
