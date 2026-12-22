import { useEffect, useMemo, useState } from 'react';
import { Pencil } from 'lucide-react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { PhoneNumberField } from '@/components/dashboard/PhoneNumberField';
import { PhoneChangeField } from '@/components/dashboard/PhoneChangeField';
import { MultiSelectChips } from '@/components/dashboard/MultiSelectChips';
import { TagChipsInput } from '@/components/dashboard/TagChipsInput';
import { TeacherExperienceEditor } from '@/components/teacher/TeacherExperienceEditor';
import { ApiErrorList } from '@/components/ui';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { useGradeOptions } from '@/hooks/useGradeOptions';
import {
  useAddExperience,
  useUpdateExperience,
  useRemoveExperience,
  useUpdateMyTeacherProfile,
} from '@/hooks/useTeacherAccount';
import {
  EXPERIENCE_LABELS,
  QUALIFICATION_LABELS,
  TEACHING_MODE_LABELS,
} from '@/services/teacherService';
import { useT } from '@/hooks/useT';
import { useLoginOptions } from '@/hooks/useAuth';

const QUALIFICATION_OPTIONS = Object.entries(QUALIFICATION_LABELS).map(([value, label]) => ({ value, label }));
const EXPERIENCE_OPTIONS = Object.entries(EXPERIENCE_LABELS).map(([value, label]) => ({ value, label }));
const TEACHING_MODE_OPTIONS = Object.entries(TEACHING_MODE_LABELS).map(([value, label]) => ({ value, label }));

const TEACHING_METHOD_SUGGESTIONS = [
  'شرح مباشر', 'حل واجبات', 'تدريب امتحانات', 'تدريب عملي', 'مشاريع', 'مراجعة', 'خطة فردية',
];
const EXAM_PREP_SUGGESTIONS = ['SAT', 'ACT', 'IB', 'IGCSE', 'GCSE', 'A-Level', 'AP', 'TOEFL', 'IELTS', 'EmSAT'];

/** أرقام فقط مع بادئة + اختيارية واحدة — يطابق قاعدة UpdateTeacherProfileRequest في الباك اند */
const PHONE_PATTERN = /^\+?[0-9]{7,24}$/;

function phoneFieldError(value, invalidMessage) {
  if (!value) return null;
  return PHONE_PATTERN.test(value) ? null : invalidMessage;
}

const FIELD_LABELS = {
  name: 'الاسم',
  phone: 'رقم الهاتف',
  bio: 'نبذة عني',
  qualification: 'المؤهل العلمي',
  experience_years: 'سنوات الخبرة',
  country_id: 'الدولة',
  subject_ids: 'المواد',
  curriculum_ids: 'المناهج',
  language_ids: 'اللغات',
  major_ids: 'التخصصات',
  grades: 'الصفوف التي تدرّسها',
  teaching_methods: 'طريقة التدريس',
  teaching_mode: 'نوع التدريس (اونلاين/حضوري)',
  exam_prep: 'التحضير للامتحانات',
};
const errorLabel = (path) => FIELD_LABELS[path.replace(/\.\d+$/, '')] ?? path;

const idsOf = (list) => (list ?? []).map((x) => x.id);

/**
 * Ongoing editor (verified teachers) for the fields that render on the public
 * profile page — bio, qualification, experience, location, subjects, curricula,
 * languages, teaching methods, exam prep. Mirrors CompleteTeacherProfilePage's
 * save payload but lives in Settings so it's editable after verification.
 */
export function TeacherProfileEditorCard({ teacherId, teacher, isTrainingCenter }) {
  const t = useT();
  const update = useUpdateMyTeacherProfile(teacherId);
  const addExperience = useAddExperience(teacherId);
  const updateExperience = useUpdateExperience(teacherId);
  const removeExperience = useRemoveExperience(teacherId);
  // متى فُعّل الدخول بالهاتف صار الرقم وسيلة دخول — يتغير برمز واتساب فقط (PhoneChangeField)
  const phoneLocked = useLoginOptions().data?.phone_login === true;

  const { data: subjects = [] } = useTaxonomyList('subjects');
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: languages = [] } = useTaxonomyList('languages');
  const { data: majors = [] } = useTaxonomyList('majors');
  const { data: countries = [] } = useTaxonomyList('countries');
  // التخصص للمعلم الجامعي فقط — يُفلتَر به في البحث عند اختيار "تعليم جامعي"
  const isUniversity = teacher?.teacher_type === 'university';
  // الصفوف للمعلم المدرسي فقط (الباك يمسحها لغيره — TeacherService::updateProfile)
  const isSchool = teacher?.teacher_type === 'school';

  const [form, setForm] = useState(null);
  const gradeOptions = useGradeOptions(form?.curriculum_ids ?? []);
  const [savedAt, setSavedAt] = useState(0);
  const [phoneTouched, setPhoneTouched] = useState(false);

  useEffect(() => {
    if (teacher && !form) {
      setForm({
        // Unlike every other field here (plain Teacher-table columns, e.g. teacher.bio),
        // name/phone live on the related User — this endpoint (GET /teachers/{id} for the
        // owning teacher) returns the raw Eloquent model, not a Resource, so they only
        // show up nested as teacher.user.name/phone, never flat as teacher.name/phone.
        name: teacher.user?.name ?? '',
        phone: teacher.user?.phone ?? '',
        bio: teacher.bio ?? '',
        qualification: teacher.qualification ?? '',
        experience_years: teacher.experience_years ?? '',
        country_id: teacher.country_id ?? '',
        subject_ids: idsOf(teacher.subjects),
        curriculum_ids: idsOf(teacher.curricula),
        language_ids: idsOf(teacher.languages),
        major_ids: idsOf(teacher.majors),
        grades: teacher.grades ?? [],
        teaching_methods: teacher.teaching_methods ?? [],
        teaching_mode: teacher.teaching_mode ?? '',
        exam_prep: teacher.exam_prep ?? [],
      });
    }
  }, [teacher, form]);

  const set = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));

  const dirty = useMemo(() => {
    if (!form || !teacher) return false;
    return JSON.stringify(form) !== JSON.stringify({
      name: teacher.user?.name ?? '',
      phone: teacher.user?.phone ?? '',
      bio: teacher.bio ?? '',
      qualification: teacher.qualification ?? '',
      experience_years: teacher.experience_years ?? '',
      country_id: teacher.country_id ?? '',
      subject_ids: idsOf(teacher.subjects),
      curriculum_ids: idsOf(teacher.curricula),
      language_ids: idsOf(teacher.languages),
      major_ids: idsOf(teacher.majors),
      grades: teacher.grades ?? [],
      teaching_methods: teacher.teaching_methods ?? [],
      teaching_mode: teacher.teaching_mode ?? '',
      exam_prep: teacher.exam_prep ?? [],
    });
  }, [form, teacher]);

  if (!form) return null;

  const phoneError = phoneLocked ? null : phoneFieldError(form.phone.trim(), t('teacherSettings.phoneInvalid'));
  const showPhoneError = phoneTouched && Boolean(phoneError);

  const handleSave = () => {
    if (phoneError) {
      setPhoneTouched(true);
      return;
    }
    update.mutate(
      {
        name: form.name.trim() || null,
        ...(phoneLocked ? {} : { phone: form.phone.trim() || null }),
        bio: form.bio || null,
        qualification: form.qualification || null,
        experience_years: form.experience_years || null,
        country_id: form.country_id || null,
        subject_ids: form.subject_ids,
        curriculum_ids: form.curriculum_ids,
        language_ids: form.language_ids,
        ...(isUniversity ? { major_ids: form.major_ids } : {}),
        ...(isSchool ? { grades: form.grades } : {}),
        teaching_methods: form.teaching_methods,
        teaching_mode: form.teaching_mode || null,
        exam_prep: form.exam_prep,
        // Backend re-validates the training-center required fields on every PUT
        ...(isTrainingCenter
          ? {
              display_name_en: teacher.display_name_en,
              commercial_register: teacher.commercial_register,
            }
          : {}),
      },
      { onSuccess: () => setSavedAt(Date.now()) },
    );
  };

  return (
    <div className="rounded-2xl bg-white p-6 shadow-card">
      <h2 className="flex items-center gap-2 font-bold text-ink">
        <Pencil size={18} className="text-primary" />
        {t('teacherSettings.profileTitle')}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">{t('teacherSettings.profileHint')}</p>

      {update.isError && <ApiErrorList error={update.error} labelFor={errorLabel} className="mt-4" />}

      <div className="mt-5 flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-primary">{FIELD_LABELS.name}</span>
          <input
            type="text"
            maxLength={150}
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            className="w-full rounded-lg border border-[#E3E3E3] bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </label>

        {phoneLocked ? (
          <PhoneChangeField currentPhone={teacher.user?.phone} onChanged={(v) => set('phone')(v ?? '')} />
        ) : (
          <PhoneNumberField
            label={FIELD_LABELS.phone}
            value={form.phone || null}
            onChange={(v) => set('phone')(v || '')}
            onBlur={() => setPhoneTouched(true)}
            error={showPhoneError}
            errorMessage={phoneError}
          />
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-primary">{FIELD_LABELS.bio}</span>
          <textarea
            rows={4}
            maxLength={500}
            value={form.bio}
            onChange={(e) => set('bio')(e.target.value)}
            className="w-full resize-none rounded-lg border border-[#E3E3E3] bg-white p-3 text-sm leading-7 text-ink focus:border-primary focus:outline-none"
          />
          <span className="text-left text-xs text-ink-soft/70">{form.bio.length}/500</span>
        </label>

        <div className={`grid grid-cols-1 gap-4 ${isTrainingCenter ? '' : 'sm:grid-cols-2'}`}>
          {/* لا مؤهل علمي للمركز التدريبي */}
          {!isTrainingCenter && (
            <SmoothSelect
              label={FIELD_LABELS.qualification}
              value={form.qualification}
              onChange={set('qualification')}
              options={QUALIFICATION_OPTIONS}
              placeholder="—"
            />
          )}
          <SmoothSelect
            label={FIELD_LABELS.experience_years}
            value={form.experience_years}
            onChange={set('experience_years')}
            options={EXPERIENCE_OPTIONS}
            placeholder="—"
          />
        </div>

        <SmoothSelect
          label={FIELD_LABELS.country_id}
          value={form.country_id}
          onChange={set('country_id')}
          options={countries.map((c) => ({ value: c.id, label: c.name_ar }))}
          placeholder="—"
        />

        {isUniversity && (
          <MultiSelectChips
            label={FIELD_LABELS.major_ids}
            values={form.major_ids}
            onChange={set('major_ids')}
            options={majors.map((m) => ({ value: m.id, label: m.name_ar }))}
            placeholder="—"
            max={20}
          />
        )}
        <MultiSelectChips
          label={FIELD_LABELS.subject_ids}
          values={form.subject_ids}
          onChange={set('subject_ids')}
          options={subjects.map((s) => ({ value: s.id, label: s.name_ar }))}
          placeholder="—"
          max={30}
        />
        <MultiSelectChips
          label={FIELD_LABELS.curriculum_ids}
          values={form.curriculum_ids}
          onChange={set('curriculum_ids')}
          options={curricula.map((c) => ({ value: c.id, label: c.name_ar }))}
          placeholder="—"
          max={20}
        />
        {isSchool && (
          <MultiSelectChips
            label={FIELD_LABELS.grades}
            values={form.grades}
            onChange={set('grades')}
            options={gradeOptions}
            placeholder="—"
            max={12}
          />
        )}
        <MultiSelectChips
          label={FIELD_LABELS.language_ids}
          values={form.language_ids}
          onChange={set('language_ids')}
          options={languages.map((l) => ({ value: l.id, label: l.name_ar }))}
          placeholder="—"
          max={20}
        />

        <TagChipsInput
          label={FIELD_LABELS.teaching_methods}
          values={form.teaching_methods}
          onChange={set('teaching_methods')}
          suggestions={TEACHING_METHOD_SUGGESTIONS}
          placeholder={t('teacherSettings.addTagPlaceholder')}
        />
        <SmoothSelect
          label={FIELD_LABELS.teaching_mode}
          value={form.teaching_mode}
          onChange={set('teaching_mode')}
          options={TEACHING_MODE_OPTIONS}
          placeholder="— (اونلاين افتراضياً)"
        />
        <TagChipsInput
          label={FIELD_LABELS.exam_prep}
          values={form.exam_prep}
          onChange={set('exam_prep')}
          suggestions={EXAM_PREP_SUGGESTIONS}
          placeholder={t('teacherSettings.addTagPlaceholder')}
        />

        <TeacherExperienceEditor
          isTrainingCenter={isTrainingCenter}
          experiences={(teacher.experiences ?? []).filter((e) => e.kind !== 'offered_course')}
          onAdd={(payload, opts) => addExperience.mutate(payload, opts)}
          isAdding={addExperience.isPending && addExperience.variables?.kind !== 'offered_course'}
          addError={addExperience.isError && addExperience.variables?.kind !== 'offered_course' ? addExperience.error : null}
          onUpdate={(payload, opts) => updateExperience.mutate(payload, opts)}
          isUpdating={updateExperience.isPending}
          updateError={updateExperience.isError ? updateExperience.error : null}
          updatingId={updateExperience.isPending ? updateExperience.variables?.experienceId : null}
          onRemove={(id) => removeExperience.mutate(id)}
          removingId={removeExperience.isPending ? removeExperience.variables : null}
        />

        {isUniversity && (
          <TeacherExperienceEditor
            offeredCourses
            experiences={(teacher.experiences ?? []).filter((e) => e.kind === 'offered_course')}
            onAdd={(payload, opts) => addExperience.mutate(payload, opts)}
            isAdding={addExperience.isPending && addExperience.variables?.kind === 'offered_course'}
            addError={addExperience.isError && addExperience.variables?.kind === 'offered_course' ? addExperience.error : null}
            onUpdate={(payload, opts) => updateExperience.mutate(payload, opts)}
            isUpdating={updateExperience.isPending}
            updateError={updateExperience.isError ? updateExperience.error : null}
            updatingId={updateExperience.isPending ? updateExperience.variables?.experienceId : null}
            onRemove={(id) => removeExperience.mutate(id)}
            removingId={removeExperience.isPending ? removeExperience.variables : null}
          />
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={update.isPending || !dirty || !form.name.trim() || Boolean(phoneError)}
            onClick={handleSave}
            className="w-fit rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {update.isPending ? t('studentSettings.saving') : t('studentSettings.save')}
          </button>
          {savedAt > 0 && !dirty && !update.isPending && (
            <span className="text-sm font-medium text-success">{t('completeProfile.saveSuccess')}</span>
          )}
        </div>
      </div>
    </div>
  );
}
