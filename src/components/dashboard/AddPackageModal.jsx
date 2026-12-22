import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WizardStepIndicator } from './WizardStepIndicator';
import { PackageWizardBasicInfo } from './PackageWizardBasicInfo';
import { PackageWizardScheduling } from './PackageWizardScheduling';
import { PackageWizardPricing } from './PackageWizardPricing';
import { PackageWizardReview } from './PackageWizardReview';
import { Skeleton } from '@/components/ui';
import { useCreateTeacherPackage, useFlexiblePackageQuota, useTeacherPackage, useUpdateTeacherPackage } from '@/hooks/useDashboard';
import { useMyTeacher } from '@/hooks/useTeacherAccount';
import { useAuth } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';

const INITIAL_DATA = {
  is_trial: false,
  title: '',
  session_format: 'individual',
  capacity: '1',
  subject_id: '',
  curriculum_ids: [],
  stage_ids: [],
  grades: [],
  sessions_count: '',
  // باقة حرة (فردية فقط): sessions_count حدها الأدنى وmax_sessions حدها الأعلى
  is_flexible: false,
  max_sessions: '',
  discount_percent: '',
  description: '',
  schedules: [],
  teacher_price: '',
};

const STEPS = [
  { no: 4, key: 'review' },
  { no: 3, key: 'pricing' },
  { no: 2, key: 'scheduling' },
  { no: 1, key: 'basicInfo' },
];

/** سطر قائمة الباقات لا يحمل curricula/stages (index() لا يحمّلها) — لذا نحتاج جلب الباقة كاملة قبل ملء نموذج التعديل/العرض */
function mapPackageToWizardData(pkg) {
  const curriculumIds = Array.isArray(pkg.curriculum_ids) ? pkg.curriculum_ids : (pkg.curricula ?? []).map((c) => c.id);
  const stageIds = Array.isArray(pkg.stage_ids) ? pkg.stage_ids : (pkg.stages ?? []).map((s) => s.id);
  const grades = Array.isArray(pkg.grades) ? pkg.grades : [];
  // الباقة الفردية القديمة (أيام فقط بلا ساعات) تظهر صفوفاً بلا وقت فيُطلب إكمالها قبل الحفظ
  const schedules = (pkg.schedules ?? []).map((s) =>
    pkg.session_format === 'individual'
      ? {
          day_of_week: s.day_of_week,
          type: s.type ?? (s.end_time ? 'range' : 'fixed'),
          start_time: s.start_time?.slice(0, 5) ?? '',
          end_time: s.end_time?.slice(0, 5) ?? '',
        }
      : { date: s.date, start_time: s.start_time }
  );

  return {
    is_trial: !!pkg.is_trial,
    title: pkg.title ?? '',
    session_format: pkg.session_format ?? 'individual',
    capacity: pkg.capacity ?? '1',
    subject_id: pkg.subject_id ?? '',
    curriculum_ids: curriculumIds,
    stage_ids: stageIds,
    grades,
    sessions_count: pkg.sessions_count ?? '',
    is_flexible: !!pkg.is_flexible,
    max_sessions: pkg.max_sessions ?? '',
    discount_percent: pkg.discount_percent ?? '',
    description: pkg.description ?? '',
    schedules,
    teacher_price: pkg.teacher_price ?? '',
  };
}

/**
 * ثلاثة أوضاع: إنشاء (بلا packageId) دائماً مسودة جديدة، تعديل (packageId فقط)
 * يملأ النموذج من الباقة الحالية ويستدعي update، وعرض (packageId + readOnly)
 * يقفز مباشرة لخطوة المراجعة كملخّص للقراءة فقط بلا أي استدعاء تعديل.
 */
/**
 * أي مفتاح خطأ من الباك اند (title, subject_id, schedules.0.date...) يعود
 * لخطوة معينة في المعالج — يُستخدم لإعادة المستخدم تلقائياً لأول خطوة فيها
 * حقل ناقص بعد فشل الحفظ في خطوة المراجعة (حيث لا تظهر هذه الحقول أصلاً).
 */
function fieldStepOf(key) {
  if (key === 'teacher_price') return 3;
  if (key === 'schedules' || key.startsWith('schedules.')) return 2;
  return 1; // title, subject_id, session_format, capacity, curriculum_ids*, stage_ids*, sessions_count, max_sessions, discount_percent, description
}

export function AddPackageModal({ onClose, packageId, readOnly = false }) {
  const t = useT();
  const isEditing = !!packageId;
  const { data: existingPackage, isLoading: isLoadingPackage } = useTeacherPackage(packageId);
  const createPackage = useCreateTeacherPackage();
  const { data: flexibleQuota } = useFlexiblePackageQuota(!readOnly);
  const updatePackage = useUpdateTeacherPackage();

  // المناهج والمواد المعروضة بالويزارد مقتصرة على يلي المعلم حدّدها فعلاً بملفه
  // الشخصي (لا كل القوائم) كي يبقى ملفه وباقاته متسقين — البحث يقدّم من لديه
  // باقة تحقق الفلاتر، ثم من يطابق ملفه (TeacherSearchController::packageFilter).
  const { user } = useAuth();
  const teacherId = user?.teacher?.id;
  const { data: myTeacher } = useMyTeacher(teacherId);
  const myCurricula = myTeacher?.curricula ?? [];
  const mySubjects = myTeacher?.subjects ?? [];

  const [step, setStep] = useState(readOnly ? 4 : 1);
  const [data, setData] = useState(INITIAL_DATA);
  const [hydrated, setHydrated] = useState(!isEditing);

  const isPending = isEditing ? updatePackage.isPending : createPackage.isPending;
  const activeMutation = isEditing ? updatePackage : createPackage;
  const submitError = activeMutation.isError ? activeMutation.error : null;
  const serverErrors = submitError?.errors ?? null;

  useEffect(() => {
    if (existingPackage && !hydrated) {
      setData(mapPackageToWizardData(existingPackage));
      setHydrated(true);
    }
  }, [existingPackage, hydrated]);

  // فشل الحفظ يحدث دوماً من خطوة المراجعة (الأخيرة) — بلا هذا، يبقى المستخدم
  // على شاشة المراجعة يرى ملخصاً عاماً للأخطاء بلا أي حقل فعلي ليصلحه.
  useEffect(() => {
    if (!serverErrors) return;
    const earliestStep = Math.min(...Object.keys(serverErrors).map(fieldStepOf));
    setStep(earliestStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitError]);

  const patchData = (patch) => {
    setData((prev) => ({ ...prev, ...patch }));
    // خطأ الباك اند يبقى معروضاً بصرف النظر عن التعديل ما لم نُصفّه صراحة —
    // بمجرد أن يعدّل المستخدم أي حقل، الفحص المحلي (touched) يتولى الإبراز
    // بدلاً منه، فتصفيته هنا تمنع بقاء إطار أحمر لحقل أُصلح فعلاً.
    if (activeMutation.isError) activeMutation.reset();
  };

  const handleSaveDraft = () => {
    const isFlexible = data.session_format === 'individual' && !!data.is_flexible;
    // المجانية: الباك اند يفرض قيمها الثابتة (فردية، جلسة واحدة، سعر صفر) ويرفض أي مادة/مناهج/مراحل/صفوف/خصم
    const payload = data.is_trial
      ? {
          is_trial: true,
          title: data.title.trim(),
          description: data.description.trim(),
          session_format: 'individual',
          currency: 'AED',
          schedules: data.schedules,
        }
      : {
          is_trial: false,
          title: data.title.trim(),
          description: data.description.trim(),
          subject_id: Number(data.subject_id),
          session_format: data.session_format,
          capacity: Number(data.capacity),
          sessions_count: Number(data.sessions_count),
          is_flexible: isFlexible,
          max_sessions: isFlexible ? Number(data.max_sessions) : null,
          teacher_price: Number(data.teacher_price),
          currency: 'AED',
          discount_percent: data.discount_percent ? Number(data.discount_percent) : null,
          curriculum_ids: data.curriculum_ids,
          stage_ids: data.stage_ids,
          grades: data.grades,
          schedules: data.schedules,
        };

    if (isEditing) {
      updatePackage.mutate({ id: packageId, payload }, { onSuccess: () => onClose?.() });
    } else {
      createPackage.mutate(payload, { onSuccess: () => onClose?.() });
    }
  };

  return (
    <div className="relative rounded-2xl bg-white p-6 shadow-card sm:p-8">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('dashboard.teacherPackages.close')}
          className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
        >
          <X size={18} />
        </button>
      )}

      {isEditing && !hydrated ? (
        <div className="mt-8 flex flex-col gap-3">
          {isLoadingPackage ? (
            <>
              <Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-40 rounded-2xl" />
            </>
          ) : (
            <p className="text-center text-sm text-accent-pink">{t('dashboard.teacherPackages.empty')}</p>
          )}
        </div>
      ) : (
        <>
          {/* سبب رفض الأدمن — يبقى ظاهراً بعد تعديل المرفوضة (تعود مسودة) حتى إعادة إرسالها */}
          {existingPackage?.rejection_reason && ['rejected', 'draft'].includes(existingPackage.status) && (
            <div className="mt-8 rounded-2xl border border-accent-pink/30 bg-accent-pink/10 p-4 text-right">
              <div className="text-xs font-bold text-accent-pink">{t('dashboard.teacherPackages.rejectionReason')}</div>
              <p className="mt-1 whitespace-pre-line text-sm text-ink">{existingPackage.rejection_reason}</p>
            </div>
          )}

          {!readOnly && <WizardStepIndicator steps={STEPS} currentStep={step} translationPrefix="dashboard.addPackage.steps" />}

          {step === 1 && (
            <PackageWizardBasicInfo
              data={data}
              onChange={patchData}
              onNext={() => setStep(2)}
              serverErrors={serverErrors}
              flexibleQuota={flexibleQuota}
              // مسودة حرة أصلاً لا تستهلك من السقف (PackageService::applyFlexibleValues) — المرفوضة خارجه فتستهلك
              ownsFlexibleSlot={!!existingPackage?.is_flexible && existingPackage.status !== 'rejected'}
              myCurricula={myCurricula}
              mySubjects={mySubjects}
              // لا isLoading: فشل الجلب ليس "ملفاً فارغاً"، ويجب ألا يُفرّغ مادة المسودة
              isLoadingMyProfile={!myTeacher}
              savedPackage={existingPackage ? mapPackageToWizardData(existingPackage) : null}
              isUniversity={user?.teacherType === 'university'}
            />
          )}
          {step === 2 && (
            <PackageWizardScheduling
              data={data}
              onChange={patchData}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
              serverErrors={serverErrors}
            />
          )}
          {step === 3 && (
            <PackageWizardPricing
              data={data}
              onChange={patchData}
              onNext={() => setStep(4)}
              onBack={() => setStep(2)}
              serverErrors={serverErrors}
            />
          )}
          {step === 4 && (
            <PackageWizardReview
              data={data}
              isPending={isPending}
              error={submitError}
              onSubmit={handleSaveDraft}
              onBack={() => setStep(3)}
              readOnly={readOnly}
              onClose={onClose}
            />
          )}
        </>
      )}
    </div>
  );
}
