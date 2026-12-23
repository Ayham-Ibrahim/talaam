import { useState } from 'react';
import { X } from 'lucide-react';
import { SiblingPasswordField, validateSiblingPassword } from '@/components/dashboard/SiblingPasswordField';
import {
  StudentAcademicProfileFields,
  STUDENT_ACADEMIC_INITIAL,
  buildStudentAcademicPayload,
  isStudentAcademicFormValid,
  hasStudentAcademicFieldError,
} from '@/components/dashboard/StudentAcademicProfileFields';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { ApiErrorList } from '@/components/ui';
import { useT } from '@/hooks/useT';

const FIELD_LABELS = {
  name: 'الاسم',
  password: 'كلمة المرور',
  gender: 'الجنس',
  education_type: 'نوع التعليم',
  curriculum_id: 'المنهج',
  country_id: 'الدولة',
  region_id: 'الولاية',
  stage_id: 'المرحلة',
  grade: 'الصف',
  university_id: 'الجامعة',
  major_id: 'التخصص',
  academic_level: 'المستوى الأكاديمي',
  course_field_id: 'مجال الدورة',
  level: 'المستوى',
};
const errorLabel = (path) => FIELD_LABELS[path] ?? path;

const EMPTY_FORM = { name: '', gender: '', password: '', ...STUDENT_ACADEMIC_INITIAL };

/**
 * نموذج بيانات أخ جديد — مشترك بين قسم "إخوتي" لدى الطالب (SiblingsSection) وقسم الإخوة في
 * صفحة الطالب لدى الأدمن (AdminStudentSiblingsSection). mutation: useAddSibling أو useAdminAddSibling.
 * مع الدخول بالهاتف لا كلمة مرور للأخ — يُختار من حسابات العائلة بعد رمز واتساب.
 */
export function AddSiblingForm({ mutation, phoneLogin, onAdded, onClose }) {
  const t = useT();
  const [form, setForm] = useState(EMPTY_FORM);
  const [touched, setTouched] = useState(false);

  const nameMissing = form.name.trim() === '';
  const passwordInvalid = !phoneLogin && !!validateSiblingPassword(form.password);

  const close = () => {
    mutation.reset();
    onClose();
  };

  const handleSubmit = () => {
    setTouched(true);
    // الموقع اختياري للأخ — بلا اختيار يرث الباك اند موقع الحساب الأساسي
    if (nameMissing || passwordInvalid || !isStudentAcademicFormValid(form, true, false)) return;
    mutation.mutate(
      {
        name: form.name.trim(),
        ...(phoneLogin ? {} : { password: form.password, password_confirmation: form.password }),
        gender: form.gender || null,
        ...buildStudentAcademicPayload(form),
      },
      {
        onSuccess: (sibling) => {
          onAdded?.(sibling);
          close();
        },
      }
    );
  };

  return (
    <div className="mt-2 rounded-xl border border-line p-4">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold text-ink">{t('siblings.formTitle')}</h3>
        <button type="button" onClick={close} aria-label={t('siblings.cancel')} className="text-ink-soft hover:text-ink">
          <X size={18} />
        </button>
      </div>

      {mutation.isError && <ApiErrorList error={mutation.error} labelFor={errorLabel} className="mb-4" />}

      <div className="mb-4 grid grid-cols-1 gap-4 text-right sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-ink">{t('siblings.nameLabel')}</span>
          <input
            type="text"
            maxLength={150}
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            aria-invalid={touched && nameMissing}
            className={`w-full rounded-btn border bg-white p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
              touched && nameMissing
                ? 'border-accent-pink focus:ring-accent-pink/30'
                : 'border-line focus:border-primary focus:ring-primary/20'
            }`}
          />
        </label>
        <SmoothSelect
          label={t('studentSettings.genderLabel')}
          value={form.gender}
          onChange={(v) => setForm((prev) => ({ ...prev, gender: v }))}
          options={[
            { value: 'male', label: t('studentSettings.genderMale') },
            { value: 'female', label: t('studentSettings.genderFemale') },
          ]}
          placeholder="—"
        />
        {!phoneLogin && (
          <div className="sm:col-span-2">
            <SiblingPasswordField
              value={form.password}
              onChange={(v) => setForm((prev) => ({ ...prev, password: v }))}
              showError={touched}
            />
          </div>
        )}
      </div>

      {/* StudentAcademicProfileFields يعيد ضبط النموذج عند تغيير نوع التعليم —
          نحفظ الاسم/الجنس/كلمة المرور من التصفير بتمرير setter يدمجها دوماً */}
      <StudentAcademicProfileFields
        form={form}
        setForm={(updater) =>
          setForm((prev) => {
            const next = typeof updater === 'function' ? updater(prev) : updater;
            return { ...next, name: prev.name, gender: prev.gender, password: prev.password };
          })
        }
        touched={touched}
        requireLocation={false}
      />

      <button
        type="button"
        disabled={mutation.isPending || hasStudentAcademicFieldError(form)}
        onClick={handleSubmit}
        className="mt-4 w-fit rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {mutation.isPending ? t('studentSettings.saving') : t('siblings.submit')}
      </button>
    </div>
  );
}
