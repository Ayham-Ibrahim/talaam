import { useEffect, useState } from 'react';
import { UploadCloud, Check, FileText, UserCog, Camera, Trash2, AlertTriangle } from 'lucide-react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { PhoneNumberField } from '@/components/dashboard/PhoneNumberField';
import { MultiSelectChips } from '@/components/dashboard/MultiSelectChips';
import { TagChipsInput } from '@/components/dashboard/TagChipsInput';
import { TeacherVideosEditor } from '@/components/teacher/TeacherVideosEditor';
import { TeacherFaqEditor } from '@/components/teacher/TeacherFaqEditor';
import { TeacherExperienceEditor } from '@/components/teacher/TeacherExperienceEditor';
import { ApiErrorList, Avatar } from '@/components/ui';
import {
  useAdminUpdateTeacherProfile,
  useAdminUploadDocument,
  useAdminSubmitForVerification,
  useAdminUploadTeacherAvatar,
  useAdminDeleteTeacherAvatar,
  useAdminAddVideo,
  useAdminRemoveVideo,
  useAdminAddFaq,
  useAdminRemoveFaq,
  useAdminAddExperience,
  useAdminUpdateExperience,
  useAdminRemoveExperience,
} from '@/hooks/useAdmin';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { QUALIFICATION_LABELS, EXPERIENCE_LABELS, TEACHING_MODE_LABELS } from '@/services/teacherService';
import { DOCUMENT_TYPE_LABELS, DOCUMENT_STATUS_STYLES } from '@/mocks/admin.mock';
import { isEditingKey, isNameInputCharacterValid, sanitizeName } from '@/lib/accountFormValidation';
import { useT } from '@/hooks/useT';

const QUALIFICATION_OPTIONS = Object.entries(QUALIFICATION_LABELS).map(([value, label]) => ({ value, label }));
const EXPERIENCE_OPTIONS = Object.entries(EXPERIENCE_LABELS).map(([value, label]) => ({ value, label }));
const TEACHING_MODE_OPTIONS = Object.entries(TEACHING_MODE_LABELS).map(([value, label]) => ({ value, label }));
const DOCUMENT_TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }));

/** يطابق Teacher::REQUIRED_DOCUMENT_TYPES في الباك تماماً (نفس ثابت CompleteTeacherProfilePage) */
const REQUIRED_DOCUMENT_TYPES = ['identity', 'academic', 'experience'];

// نفس الاقتراحات تماماً المستخدَمة في TeacherProfileEditorCard (تحرير المعلم لنفسه)
// — تكرار مقصود مؤقتاً حتى تُستخرَج لملف مشترك.
const TEACHING_METHOD_SUGGESTIONS = [
  'شرح مباشر', 'حل واجبات', 'تدريب امتحانات', 'تدريب عملي', 'مشاريع', 'مراجعة', 'خطة فردية',
];
const EXAM_PREP_SUGGESTIONS = ['SAT', 'ACT', 'IB', 'IGCSE', 'GCSE', 'A-Level', 'AP', 'TOEFL', 'IELTS', 'EmSAT'];

const TEACHER_TYPE_LABELS = {
  school: 'مدرسي',
  university: 'جامعي',
  training_center: 'مركز تدريب',
};
const TEACHER_TYPE_OPTIONS = Object.entries(TEACHER_TYPE_LABELS).map(([value, label]) => ({ value, label }));
// نفس الحقول التي يمسحها/يُلزمها الباك اند بحسب النوع — راجع TeacherService::updateProfile و UpdateTeacherProfileRequest
const TYPE_SPECIFIC_FIELD_KEYS = {
  school: ['curriculum_ids'],
  university: ['major_ids'],
  training_center: ['display_name_en', 'commercial_register'],
};
// القيمة الفارغة لكل حقل خاص بنوع — تُستخدم لتفريغ حقول النوع القديم فوراً بالنموذج
// عند تبديل النوع، فلا تبقى قيمه السابقة ظاهرة زوراً لنوع لم تعد تخصه (تطابق مسح الباك
// اند لها عند الحفظ في TeacherService::updateProfile).
const TYPE_SPECIFIC_FIELD_DEFAULTS = {
  curriculum_ids: [],
  major_ids: [],
  display_name_en: '',
  commercial_register: '',
};

/** أرقام فقط مع بادئة + اختيارية واحدة — يطابق قاعدة UpdateTeacherProfileRequest في الباك اند */
const PHONE_PATTERN = /^\+?[0-9]{7,24}$/;

function phoneFieldError(value, invalidMessage) {
  if (!value) return null;
  return PHONE_PATTERN.test(value) ? null : invalidMessage;
}

const PROFILE_FIELD_LABELS = {
  name: 'الاسم',
  email: 'البريد الإلكتروني',
  phone: 'رقم الهاتف',
  teacher_type: 'نوع المعلم',
  bio: 'نبذة عن المعلم',
  teaching_philosophy_quote: 'مقولة عن فلسفته في التدريس',
  teaching_philosophy_text: 'فلسفته في التدريس',
  thank_you_message: 'رسالة الشكر في نهاية الملف الشخصي',
  qualification: 'المؤهل العلمي',
  experience_years: 'سنوات الخبرة',
  city: 'الموقع',
  country_id: 'الدولة',
  subject_ids: 'المواد',
  curriculum_ids: 'المناهج',
  language_ids: 'اللغات',
  major_ids: 'التخصصات',
  teaching_methods: 'طريقة التدريس',
  teaching_mode: 'نوع التدريس (اونلاين/حضوري)',
  exam_prep: 'التحضير للامتحانات',
  display_name_en: 'الاسم بالإنجليزية',
  commercial_register: 'السجل التجاري',
};
const profileErrorLabel = (path) => PROFILE_FIELD_LABELS[path.replace(/\.\d+$/, '')] ?? path;

/** شارة مؤقتة بجانب ليبل الحقل — تظهر فقط للحقول الخاصة بالنوع الجديد بعد تبديله، تختفي بعد الحفظ (typeChanged يعود false) */
function NewFieldBadge({ t }) {
  return (
    <span className="rounded-pill bg-[#FFF6E5] px-2 py-0.5 text-[10px] font-bold text-[#B7791F]">
      {t('dashboard.adminTeacherDetail.profileEditor.newFieldBadge')}
    </span>
  );
}

/**
 * يتيح للأدمن إكمال ملف معلم لم يُكمله بنفسه بعد (دُعي أو استُورد ولم يدخل
 * حسابه أصلاً) ثم إرساله للتوثيق واعتماده — دون انتظار المعلم. يعيد استخدام
 * نفس مسارات الباك التي يستخدمها المعلم لنفسه بالضبط (PUT teachers/{id}،
 * POST verification-documents، POST submit-for-verification)؛ التوسيع الوحيد
 * كان في TeacherPolicy::submitForVerification وVerificationDocumentPolicy::create
 * للسماح للأدمن بهما أيضاً (TeacherPolicy::update كانت مفتوحة للأدمن أصلاً).
 *
 * rawStatus (لا status المُبسَّط لأربع حالات في AdminTeacherResource) هو ما
 * يحدّد ما يُعرَض هنا تحديداً — active_unverified/pending_verification كلاهما
 * "pending" في status لكنهما يسمحان بإجراءات مختلفة تماماً هنا.
 */
/**
 * teacherId يُمرَّر صراحة (بدل الاعتماد على teacher.id القادم من الـ API) —
 * يجب أن يطابق نوعاً وقيمةً الـ id نفسه الذي بُني به queryKeys.admin.teacherDetail
 * في الصفحة الأم (سلسلة نصية من useParams)، وإلا فإن invalidateQueries هنا
 * يستهدف مفتاح كاش مختلف (رقم لا سلسلة) فلا يحدَّث شيء ظاهرياً رغم نجاح
 * الطلب فعلياً (كان هذا هو العطل: "تم الرفع بنجاح" يظهر، لكن قائمة الوثائق
 * تبقى على "لم تُرفع بعد").
 */
export function AdminTeacherProfileEditor({ teacherId, teacher, documents }) {
  const t = useT();
  const rawStatus = teacher.rawStatus;

  // كان مقصوراً سابقاً على invited/active_unverified فقط (إكمال ملف لم يُكمله
  // المعلم بعد) — الآن يظهر دوماً، فالأدمن يحتاج تعديل بيانات معلم موثَّق
  // بالفعل أيضاً تماماً كما يستطيع المعلم نفسه عبر TeacherProfileEditorCard.
  const showProfileForm = true;
  const showDocumentUpload = rawStatus !== 'verified' && rawStatus !== 'rejected';
  // "invited" مقبولة أيضاً — معلم مستورَد/مدعوّ لم يقبل دعوته بعد (بلا كلمة
  // مرور، لا طريق له ليصل إلى active_unverified بنفسه)؛ الباك اند
  // (TeacherService::submitForVerification) يقبل الحالتين معاً لهذا السبب تحديداً.
  const showSubmitButton = rawStatus === 'invited' || rawStatus === 'active_unverified';
  // الصورة والفيديوهات ليست جزءاً من متطلبات التوثيق — تُعرَض دوماً بصرف
  // النظر عن حالة المعلم (خلافاً لبقية أقسام هذا المكوّن)، فالتبويب لا يبقى
  // فارغاً تماماً لمعلم موثَّق بالفعل.
  const showMediaSection = true;

  const updateProfile = useAdminUpdateTeacherProfile(teacherId);
  const uploadDocument = useAdminUploadDocument(teacherId);
  const submitForVerification = useAdminSubmitForVerification(teacherId);
  const uploadAvatar = useAdminUploadTeacherAvatar(teacherId);
  const deleteAvatar = useAdminDeleteTeacherAvatar(teacherId);
  const addVideo = useAdminAddVideo(teacherId);
  const removeVideo = useAdminRemoveVideo(teacherId);
  const addFaq = useAdminAddFaq(teacherId);
  const removeFaq = useAdminRemoveFaq(teacherId);
  const addExperience = useAdminAddExperience(teacherId);
  const updateExperience = useAdminUpdateExperience(teacherId);
  const removeExperience = useAdminRemoveExperience(teacherId);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    teacher_type: teacher.type,
    bio: '',
    teaching_philosophy_quote: '',
    teaching_philosophy_text: '',
    thank_you_message: '',
    qualification: '',
    experience_years: '',
    city: '',
    country_id: '',
    subject_ids: [],
    curriculum_ids: [],
    language_ids: [],
    major_ids: [],
    teaching_methods: [],
    teaching_mode: '',
    exam_prep: [],
    display_name_en: '',
    commercial_register: '',
  });
  const [hydrated, setHydrated] = useState(false);
  const [docType, setDocType] = useState('identity');
  const [docFile, setDocFile] = useState(null);
  const [docInputKey, setDocInputKey] = useState(0);
  const [displayNameHasInvalidChars, setDisplayNameHasInvalidChars] = useState(false);
  const [profileSuccessMessage, setProfileSuccessMessage] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);

  const { data: subjects = [] } = useTaxonomyList('subjects');
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: languages = [] } = useTaxonomyList('languages');
  const { data: majors = [] } = useTaxonomyList('majors');
  const { data: countries = [] } = useTaxonomyList('countries');

  // مشتقة من النوع المختار بالنموذج (form.teacher_type) لا نوع المعلم المحفوظ فعلياً
  // (teacher.type) — كي تتغيّر الحقول الظاهرة فوراً لحظة تبديل الأدمن القيمة، قبل
  // الحفظ، بدل انتظار استجابة الخادم.
  const isTrainingCenter = form.teacher_type === 'training_center';
  const isUniversity = form.teacher_type === 'university';
  const isSchool = form.teacher_type === 'school';
  const typeChanged = form.teacher_type !== teacher.type;
  // حقول النوع الجديد التي يلزم تعبئتها — نفس الحقول التي يمسحها الباك اند تلقائياً
  // للنوع القديم (TeacherService::updateProfile: المناهج للمدرسي فقط، التخصصات
  // للجامعي فقط)، أو إلزامية أصلاً لمركز التدريب (UpdateTeacherProfileRequest).
  const newTypeFieldLabels = (TYPE_SPECIFIC_FIELD_KEYS[form.teacher_type] ?? [])
    .map((key) => PROFILE_FIELD_LABELS[key])
    .join('، ');
  // شارة "حقل جديد" بجانب ليبل الحقل نفسه — فقط للحقول الخاصة بالنوع الجديد المختار الآن وطالما لم يُحفظ بعد
  const isNewField = (key) => typeChanged && (TYPE_SPECIFIC_FIELD_KEYS[form.teacher_type] ?? []).includes(key);

  useEffect(() => {
    if (teacher && !hydrated) {
      setForm({
        name: teacher.name ?? '',
        email: teacher.email ?? '',
        phone: teacher.phone ?? '',
        teacher_type: teacher.type,
        bio: teacher.bio ?? '',
        teaching_philosophy_quote: teacher.teachingPhilosophyQuote ?? '',
        teaching_philosophy_text: teacher.teachingPhilosophyText ?? '',
        thank_you_message: teacher.thankYouMessage ?? '',
        qualification: teacher.qualification ?? '',
        experience_years: teacher.experienceYears ?? '',
        city: teacher.city ?? '',
        country_id: teacher.country?.id ?? '',
        subject_ids: (teacher.subjects ?? []).map((s) => s.id),
        curriculum_ids: (teacher.curricula ?? []).map((c) => c.id),
        language_ids: (teacher.languages ?? []).map((l) => l.id),
        major_ids: (teacher.majors ?? []).map((m) => m.id),
        teaching_methods: teacher.teachingMethods ?? [],
        teaching_mode: teacher.teachingMode ?? '',
        exam_prep: teacher.examPrep ?? [],
        display_name_en: teacher.displayNameEn ?? '',
        commercial_register: teacher.commercialRegister ?? '',
      });
      setHydrated(true);
    }
  }, [teacher, hydrated]);

  if (!showProfileForm && !showDocumentUpload && !showMediaSection) return null;

  const uploadedTypes = new Set(documents.map((d) => d.type));
  const missingTypes = REQUIRED_DOCUMENT_TYPES.filter((type) => !uploadedTypes.has(type));
  const canSubmit = form.bio.trim() !== '' && missingTypes.length === 0;
  const phoneError = phoneFieldError(form.phone.trim(), t('dashboard.adminTeacherDetail.profileEditor.phoneInvalid'));
  const showPhoneError = phoneTouched && Boolean(phoneError);

  const patch = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleDisplayNameChange = (e) => {
    const nextValue = e.target.value;
    setDisplayNameHasInvalidChars(!isNameInputCharacterValid(nextValue));
    setForm((prev) => ({ ...prev, display_name_en: sanitizeName(nextValue) }));
  };

  const handleDisplayNameKeyDown = (e) => {
    if (isEditingKey(e) || isNameInputCharacterValid(e.key)) {
      setDisplayNameHasInvalidChars(false);
      return;
    }
    e.preventDefault();
    setDisplayNameHasInvalidChars(true);
  };

  const handleDisplayNamePaste = (e) => {
    const pastedText = e.clipboardData.getData('text');
    if (!isNameInputCharacterValid(pastedText)) {
      e.preventDefault();
      setDisplayNameHasInvalidChars(true);
      return;
    }
    setDisplayNameHasInvalidChars(false);
  };

  const handleSaveProfile = () => {
    if (phoneError) {
      setPhoneTouched(true);
      return;
    }
    updateProfile.mutate(
      {
        // الصفحة بأكملها للأدمن حصراً (AdminTeacherDetailPage) — الباك اند يتجاهل هذا
        // الحقل بصمت لو أُرسل من غير الأدمن، لكنه هنا دوماً مسموح.
        teacher_type: form.teacher_type,
        name: form.name.trim() || null,
        // بريد الدخول — حقل حساس، يُرسَل فقط بقيمته الفعلية بلا احتمال null (خلافاً
        // لباقي الحقول الاختيارية أعلاه)، فالباك اند يرفض تحديثه إلى قيمة فارغة أصلاً.
        // معلم سجّل برقمه بلا بريد: فارغ = لا يُرسَل ويبقى بلا بريد.
        ...(form.email.trim() ? { email: form.email.trim() } : {}),
        phone: form.phone.trim() || null,
        bio: form.bio || null,
        // المدرس الجامعي بلا قسم "فلسفتي في التدريس" — لا يُرسَل (تبقى أي قيمة قديمة كما هي)
        ...(isUniversity
          ? {}
          : {
              teaching_philosophy_quote: form.teaching_philosophy_quote || null,
              teaching_philosophy_text: form.teaching_philosophy_text || null,
            }),
        thank_you_message: form.thank_you_message || null,
        qualification: form.qualification || null,
        experience_years: form.experience_years || null,
        city: form.city || null,
        country_id: form.country_id || null,
        subject_ids: form.subject_ids,
        language_ids: form.language_ids,
        ...(isSchool ? { curriculum_ids: form.curriculum_ids } : {}),
        ...(isUniversity ? { major_ids: form.major_ids } : {}),
        teaching_methods: form.teaching_methods,
        teaching_mode: form.teaching_mode || null,
        exam_prep: form.exam_prep,
        ...(isTrainingCenter
          ? { display_name_en: form.display_name_en, commercial_register: form.commercial_register }
          : {}),
      },
      {
        onSuccess: () => {
          setProfileSuccessMessage(t('dashboard.adminTeacherDetail.profileEditor.saveSuccess'));
          setTimeout(() => setProfileSuccessMessage(''), 4000);
        },
      },
    );
  };

  const handleUpload = () => {
    if (!docFile) return;
    uploadDocument.mutate(
      { type: docType, file: docFile },
      {
        onSuccess: () => {
          setDocFile(null);
          setDocInputKey((k) => k + 1);
        },
      },
    );
  };

  const handleSubmitForReview = () => {
    if (!canSubmit) return;
    submitForVerification.mutate();
  };

  /**
   * تحديث مستقل عن حفظ الملف الشخصي الرئيسي — يُرسِل حقول المركز التدريبي
   * الإلزامية بقيمها الحالية دون تغيير حين يكون المعلم مركزاً تدريبياً (form
   * مُهيَّأة دوماً من teacher أعلاه بصرف النظر عن ظهور نموذج البروفايل نفسه)،
   * وإلا يرفضها الباك اند رغم أنها لم تتغيّر أصلاً.
   */
  const handleSaveIntro = (value) => {
    updateProfile.mutate({
      intro_youtube_id: value || null,
      ...(isTrainingCenter
        ? { display_name_en: form.display_name_en, commercial_register: form.commercial_register }
        : {}),
    });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadAvatar.mutate(file);
  };

  return (
    <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card sm:p-6">
      <div className="mb-5 flex items-center justify-end gap-2 border-b border-line/60 pb-4 text-right">
        <div>
          <h3 className="text-base font-bold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.title')}</h3>
          <p className="mt-0.5 text-sm text-ink-soft">{t('dashboard.adminTeacherDetail.profileEditor.subtitle')}</p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <UserCog size={18} />
        </div>
      </div>

      {showMediaSection && (
        <div className="mb-6 flex flex-col items-center gap-3 border-b border-line/60 pb-6 text-center">
          <div className="relative">
            <Avatar name={teacher.name} src={teacher.avatar} size="lg" />
            <label className="absolute -bottom-1 -left-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-card hover:bg-primary-hover">
              <Camera size={13} />
              <input type="file" accept="image/png,image/jpeg" onChange={handleAvatarChange} className="hidden" />
            </label>
            {teacher.avatar && (
              <button
                type="button"
                onClick={() => deleteAvatar.mutate()}
                disabled={deleteAvatar.isPending}
                title={t('dashboard.adminTeacherDetail.profileEditor.removePhoto')}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-accent-pink shadow-card hover:bg-accent-pink/10 disabled:opacity-50"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
          {uploadAvatar.isPending && <span className="text-xs text-ink-soft">{t('dashboard.adminTeacherDetail.profileEditor.uploadingPhoto')}</span>}
          {uploadAvatar.isError && <ApiErrorList error={uploadAvatar.error} labelFor={() => null} className="text-xs" />}
          {deleteAvatar.isError && <ApiErrorList error={deleteAvatar.error} labelFor={() => null} className="text-xs" />}
        </div>
      )}

      {showProfileForm && (
        <>
          {updateProfile.isError && <ApiErrorList error={updateProfile.error} labelFor={profileErrorLabel} className="mb-4" />}

          <div className="flex flex-col gap-4 text-right">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.nameLabel')}</span>
              <input
                type="text"
                maxLength={150}
                value={form.name}
                onChange={patch('name')}
                className="w-full rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.emailLabel')}</span>
              <input
                type="email"
                dir="ltr"
                maxLength={150}
                value={form.email}
                onChange={patch('email')}
                className="w-full rounded-btn border border-line bg-white p-3 text-end text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <PhoneNumberField
                label={t('dashboard.adminTeacherDetail.profileEditor.phoneLabel')}
                value={form.phone || null}
                onChange={(v) => setForm((prev) => ({ ...prev, phone: v || '' }))}
                onBlur={() => setPhoneTouched(true)}
                error={showPhoneError}
                errorMessage={phoneError}
              />
              {!showPhoneError && (
                <span className="text-xs text-ink-soft">{t('dashboard.adminTeacherDetail.profileEditor.phoneHint')}</span>
              )}
            </div>

            <SmoothSelect
              label={t('dashboard.adminTeacherDetail.profileEditor.teacherTypeLabel')}
              value={form.teacher_type}
              onChange={(v) => {
                const keptKeys = TYPE_SPECIFIC_FIELD_KEYS[v] ?? [];
                const resetFields = Object.fromEntries(
                  Object.entries(TYPE_SPECIFIC_FIELD_DEFAULTS).filter(([key]) => !keptKeys.includes(key)),
                );
                setForm((prev) => ({ ...prev, ...resetFields, teacher_type: v }));
              }}
              options={TEACHER_TYPE_OPTIONS}
            />
            {typeChanged && (
              <div className="flex items-start gap-2 rounded-xl bg-[#FFF6E5] px-4 py-3 text-xs font-medium text-[#B7791F]">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  {t('dashboard.adminTeacherDetail.profileEditor.typeChangeWarning').replace('{fields}', newTypeFieldLabels)}
                </span>
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.bioLabel')}</span>
              <textarea
                rows={4}
                value={form.bio}
                onChange={patch('bio')}
                maxLength={500}
                className="w-full resize-none rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="text-left text-xs text-ink-soft/70">{form.bio.length}/500</div>
            </label>

            {!isUniversity && (
            <>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.philosophyQuoteLabel')}</span>
              <input
                type="text"
                maxLength={200}
                value={form.teaching_philosophy_quote}
                placeholder={t('teacherSettings.philosophyQuotePlaceholder')}
                onChange={patch('teaching_philosophy_quote')}
                className="w-full rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.philosophyTextLabel')}</span>
              <textarea
                rows={3}
                maxLength={600}
                value={form.teaching_philosophy_text}
                placeholder={t('teacherSettings.philosophyTextPlaceholder')}
                onChange={patch('teaching_philosophy_text')}
                className="w-full resize-none rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="text-left text-xs text-ink-soft/70">{form.teaching_philosophy_text.length}/600</div>
            </label>
            </>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.thankYouMessageLabel')}</span>
              <textarea
                rows={3}
                maxLength={600}
                value={form.thank_you_message}
                placeholder={`${t('teacher.defaultThankYouLine1')} ${t('teacher.defaultThankYouLine2')}`}
                onChange={patch('thank_you_message')}
                className="w-full resize-none rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <span className="text-xs text-ink-soft/70">{t('teacherSettings.thankYouHint')}</span>
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SmoothSelect
                label={t('dashboard.adminTeacherDetail.profileEditor.qualificationLabel')}
                value={form.qualification}
                onChange={(v) => setForm((prev) => ({ ...prev, qualification: v }))}
                options={QUALIFICATION_OPTIONS}
                placeholder="—"
              />
              <SmoothSelect
                label={t('dashboard.adminTeacherDetail.profileEditor.experienceLabel')}
                value={form.experience_years}
                onChange={(v) => setForm((prev) => ({ ...prev, experience_years: v }))}
                options={EXPERIENCE_OPTIONS}
                placeholder="—"
              />
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">
                {t('dashboard.adminTeacherDetail.profileEditor.cityLabel')}
              </span>
              <input
                type="text"
                maxLength={80}
                value={form.city}
                onChange={patch('city')}
                className="w-full rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <SmoothSelect
              label={t('dashboard.adminTeacherDetail.profileEditor.countryLabel')}
              value={form.country_id}
              onChange={(v) => setForm((prev) => ({ ...prev, country_id: v }))}
              options={countries.map((c) => ({ value: c.id, label: c.name_ar }))}
              placeholder="—"
            />

            {isUniversity && (
              <MultiSelectChips
                label={
                  <span className="flex items-center gap-2">
                    {t('dashboard.adminTeacherDetail.profileEditor.majorsLabel')}
                    {isNewField('major_ids') && <NewFieldBadge t={t} />}
                  </span>
                }
                values={form.major_ids}
                onChange={(v) => setForm((prev) => ({ ...prev, major_ids: v }))}
                options={majors.map((m) => ({ value: m.id, label: m.name_ar }))}
                placeholder="—"
                max={20}
              />
            )}
            <MultiSelectChips
              label={t('dashboard.adminTeacherDetail.profileEditor.subjectsLabel')}
              values={form.subject_ids}
              onChange={(v) => setForm((prev) => ({ ...prev, subject_ids: v }))}
              options={subjects.map((s) => ({ value: s.id, label: s.name_ar }))}
              placeholder="—"
              max={30}
            />
            {isSchool && (
              <MultiSelectChips
                label={
                  <span className="flex items-center gap-2">
                    {t('dashboard.adminTeacherDetail.profileEditor.curriculumLabel')}
                    {isNewField('curriculum_ids') && <NewFieldBadge t={t} />}
                  </span>
                }
                values={form.curriculum_ids}
                onChange={(v) => setForm((prev) => ({ ...prev, curriculum_ids: v }))}
                options={curricula.map((c) => ({ value: c.id, label: c.name_ar }))}
                placeholder="—"
                max={20}
              />
            )}
            <MultiSelectChips
              label={t('dashboard.adminTeacherDetail.profileEditor.languagesLabel')}
              values={form.language_ids}
              onChange={(v) => setForm((prev) => ({ ...prev, language_ids: v }))}
              options={languages.map((l) => ({ value: l.id, label: l.name_ar }))}
              placeholder="—"
              max={20}
            />

            <TagChipsInput
              label={t('dashboard.adminTeacherDetail.profileEditor.teachingMethodsLabel')}
              values={form.teaching_methods}
              onChange={(v) => setForm((prev) => ({ ...prev, teaching_methods: v }))}
              suggestions={TEACHING_METHOD_SUGGESTIONS}
              placeholder={t('teacherSettings.addTagPlaceholder')}
            />
            <SmoothSelect
              label={PROFILE_FIELD_LABELS.teaching_mode}
              value={form.teaching_mode}
              onChange={(v) => setForm((prev) => ({ ...prev, teaching_mode: v }))}
              options={TEACHING_MODE_OPTIONS}
              placeholder="— (اونلاين افتراضياً)"
            />
            <TagChipsInput
              label={t('dashboard.adminTeacherDetail.profileEditor.examPrepLabel')}
              values={form.exam_prep}
              onChange={(v) => setForm((prev) => ({ ...prev, exam_prep: v }))}
              suggestions={EXAM_PREP_SUGGESTIONS}
              placeholder={t('teacherSettings.addTagPlaceholder')}
            />

            {isTrainingCenter && (
              <>
                <label className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    {t('dashboard.adminTeacherDetail.profileEditor.displayNameEnLabel')}
                    {isNewField('display_name_en') && <NewFieldBadge t={t} />}
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={180}
                    value={form.display_name_en}
                    onKeyDown={handleDisplayNameKeyDown}
                    onPaste={handleDisplayNamePaste}
                    onChange={handleDisplayNameChange}
                    aria-invalid={displayNameHasInvalidChars}
                    className={`w-full rounded-btn border bg-white p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
                      displayNameHasInvalidChars
                        ? 'border-accent-pink focus:ring-accent-pink/30'
                        : 'border-line focus:border-primary focus:ring-primary/20'
                    }`}
                  />
                  {displayNameHasInvalidChars && (
                    <span className="text-xs text-accent-pink">
                      {t('dashboard.adminTeacherDetail.profileEditor.displayNameEnInvalid')}
                    </span>
                  )}
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    {t('dashboard.adminTeacherDetail.profileEditor.commercialRegisterLabel')}
                    {isNewField('commercial_register') && <NewFieldBadge t={t} />}
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.commercial_register}
                    onChange={patch('commercial_register')}
                    className="w-full rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </label>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={updateProfile.isPending || !form.name.trim() || (!!teacher.email && !form.email.trim()) || Boolean(phoneError)}
            onClick={handleSaveProfile}
            className="mt-4 w-full rounded-xl border-2 border-primary py-3 text-sm font-medium text-primary transition-opacity hover:opacity-80 disabled:opacity-50"
          >
            {updateProfile.isPending
              ? t('dashboard.adminTeacherDetail.profileEditor.saving')
              : t('dashboard.adminTeacherDetail.profileEditor.saveProfile')}
          </button>
          {profileSuccessMessage && (
            <div className="mt-2 rounded-btn bg-success-light px-4 py-2.5 text-xs font-medium text-success">
              {profileSuccessMessage}
            </div>
          )}
        </>
      )}

      {showDocumentUpload && (
        <div className={showProfileForm ? 'mt-8 border-t border-line/60 pt-6' : ''}>
          <h4 className="text-right text-sm font-bold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.documentsTitle')}</h4>

          <ul className="mt-3 flex flex-col gap-2">
            {REQUIRED_DOCUMENT_TYPES.map((type) => {
              const uploadedDoc = documents.find((d) => d.type === type);
              const style = uploadedDoc ? DOCUMENT_STATUS_STYLES[uploadedDoc.status] : null;
              return (
                <li
                  key={type}
                  className={`flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-right ${
                    uploadedDoc ? 'bg-[#F8F9FB]' : 'bg-accent-pink/5'
                  }`}
                >
                  {uploadedDoc ? (
                    <span className="rounded-pill px-3 py-1 text-xs font-bold" style={{ backgroundColor: style?.bg, color: style?.color }}>
                      {style?.label}
                    </span>
                  ) : (
                    <span className="rounded-pill bg-accent-pink/10 px-3 py-1 text-xs font-bold text-accent-pink">
                      {t('dashboard.adminTeacherDetail.profileEditor.documentMissing')}
                    </span>
                  )}
                  <span className="flex items-center gap-2 text-sm font-medium text-ink">
                    {DOCUMENT_TYPE_LABELS[type] ?? type}
                    <FileText size={15} className="text-ink-soft" />
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-dashed border-line bg-white p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <SmoothSelect
                label={t('dashboard.adminTeacherDetail.profileEditor.documentTypeLabel')}
                value={docType}
                onChange={setDocType}
                options={DOCUMENT_TYPE_OPTIONS}
              />
            </div>
            <label className="flex flex-1 flex-col gap-1.5">
              <span className="text-sm font-semibold text-ink">{t('dashboard.adminTeacherDetail.profileEditor.documentFileLabel')}</span>
              <input
                key={docInputKey}
                type="file"
                accept="image/png,image/jpeg,application/pdf"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-btn border border-line bg-white p-2.5 text-sm text-ink"
              />
            </label>
            <button
              type="button"
              disabled={!docFile || uploadDocument.isPending}
              onClick={handleUpload}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <UploadCloud size={16} />
              {uploadDocument.isPending
                ? t('dashboard.adminTeacherDetail.profileEditor.uploading')
                : t('dashboard.adminTeacherDetail.profileEditor.upload')}
            </button>
          </div>
          {uploadDocument.isSuccess && (
            <div className="mt-2 rounded-btn bg-success-light px-4 py-2.5 text-xs font-medium text-success">
              {t('dashboard.adminTeacherDetail.profileEditor.documentUploaded')}
            </div>
          )}
          {uploadDocument.isError && <ApiErrorList error={uploadDocument.error} labelFor={() => null} className="mt-2 text-xs" />}
        </div>
      )}

      {showMediaSection && (
        <div className={showProfileForm || showDocumentUpload ? 'mt-8 border-t border-line/60 pt-6' : ''}>
          <h4 className="text-right text-sm font-bold text-ink">{t('teacherVideos.sectionTitle')}</h4>
          <p className="mt-1 text-right text-xs text-ink-soft">{t('teacherVideos.sectionHint')}</p>
          <div className="mt-3">
            <TeacherVideosEditor
              introYoutubeId={teacher.introYoutubeId}
              videos={teacher.videos ?? []}
              onSaveIntro={handleSaveIntro}
              isSavingIntro={updateProfile.isPending}
              onAddVideo={(payload, opts) => addVideo.mutate(payload, opts)}
              isAddingVideo={addVideo.isPending}
              addVideoError={addVideo.isError ? addVideo.error : null}
              onRemoveVideo={(id) => removeVideo.mutate(id)}
              removingVideoId={removeVideo.isPending ? removeVideo.variables : null}
            />
          </div>
        </div>
      )}

      {showMediaSection && (
        <div className="mt-8 border-t border-line/60 pt-6">
          <h4 className="text-right text-sm font-bold text-ink">{t('teacherFaqs.listLabel')}</h4>
          <p className="mt-1 text-right text-xs text-ink-soft">{t('teacherFaqs.sectionHint')}</p>
          <div className="mt-3">
            <TeacherFaqEditor
              faqs={teacher.faqs ?? []}
              onAdd={(payload, opts) => addFaq.mutate(payload, opts)}
              isAdding={addFaq.isPending}
              addError={addFaq.isError ? addFaq.error : null}
              onRemove={(id) => removeFaq.mutate(id)}
              removingId={removeFaq.isPending ? removeFaq.variables : null}
            />
          </div>
        </div>
      )}

      {showMediaSection && (
        <div className="mt-8 border-t border-line/60 pt-6">
          <h4 className="text-right text-sm font-bold text-ink">
            {t(isTrainingCenter ? 'centerExperiences.listLabel' : 'teacherExperiences.listLabel')}
          </h4>
          <p className="mt-1 text-right text-xs text-ink-soft">
            {t(isTrainingCenter ? 'centerExperiences.sectionHint' : 'teacherExperiences.sectionHint')}
          </p>
          <div className="mt-3">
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
          </div>

          {isUniversity && (
            <div className="mt-6 border-t border-line/60 pt-6">
              <h4 className="text-right text-sm font-bold text-ink">{t('universityOfferedCourses.listLabel')}</h4>
              <p className="mt-1 text-right text-xs text-ink-soft">{t('universityOfferedCourses.sectionHint')}</p>
              <div className="mt-3">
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
              </div>
            </div>
          )}
        </div>
      )}

      {showSubmitButton && (
        <>
          {submitForVerification.isError && (
            <ApiErrorList error={submitForVerification.error} labelFor={() => null} className="mt-4" />
          )}
          <button
            type="button"
            disabled={!canSubmit || submitForVerification.isPending}
            onClick={handleSubmitForReview}
            className="mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl bg-success py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Check size={16} />
            {submitForVerification.isPending
              ? t('dashboard.adminTeacherDetail.profileEditor.submitting')
              : t('dashboard.adminTeacherDetail.profileEditor.submitForReview')}
          </button>
          {!canSubmit && (
            <p className="mt-2 text-center text-xs text-ink-soft">{t('dashboard.adminTeacherDetail.profileEditor.submitHint')}</p>
          )}
        </>
      )}
    </div>
  );
}
