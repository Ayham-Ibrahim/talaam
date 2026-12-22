import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { GraduationCap, UploadCloud, FileText, Check, Camera, Clock, XCircle, Ban, Trash2 } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { MultiSelectChips } from '@/components/dashboard/MultiSelectChips';
import { ApiErrorList, Avatar } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { OptionalEmailField, useOptionalEmail } from '@/components/auth/OptionalEmailField';
import {
  useMyTeacher,
  useUpdateMyTeacherProfile,
  useUploadVerificationDocument,
  useSubmitForVerification,
  useAddVideo,
  useRemoveVideo,
} from '@/hooks/useTeacherAccount';
import { TeacherVideosEditor } from '@/components/teacher/TeacherVideosEditor';
import { TeacherAvailabilityEditor } from '@/components/teacher/TeacherAvailabilityEditor';
import { useGradeOptions } from '@/hooks/useGradeOptions';
import { useAvailabilityDays } from '@/hooks/useAvailability';
import { useUploadAvatar, useDeleteAvatar } from '@/hooks/useProfile';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { QUALIFICATION_LABELS, EXPERIENCE_LABELS } from '@/services/teacherService';
import { DOCUMENT_TYPE_LABELS, DOCUMENT_STATUS_STYLES } from '@/mocks/admin.mock';
import { isEditingKey, isNameInputCharacterValid, sanitizeName } from '@/lib/accountFormValidation';
import { useT } from '@/hooks/useT';

const QUALIFICATION_OPTIONS = Object.entries(QUALIFICATION_LABELS).map(([value, label]) => ({ value, label }));
const EXPERIENCE_OPTIONS = Object.entries(EXPERIENCE_LABELS).map(([value, label]) => ({ value, label }));
const DOCUMENT_TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => ({ value, label }));

const PROFILE_FIELD_LABELS = {
  bio: 'نبذة عني',
  qualification: 'المؤهل العلمي',
  experience_years: 'سنوات الخبرة',
  subject_ids: 'المواد',
  curriculum_ids: 'المناهج',
  language_ids: 'اللغات',
  major_ids: 'التخصصات',
  grades: 'الصفوف',
  display_name_en: 'الاسم بالإنجليزية',
  commercial_register: 'السجل التجاري',
  email: 'البريد الإلكتروني',
};
const profileErrorLabel = (path) => PROFILE_FIELD_LABELS[path.replace(/\.\d+$/, '')] ?? path;

/** يطابق TeacherService::REQUIRED_DOCUMENT_TYPES في الباك تماماً */
const REQUIRED_DOCUMENT_TYPES = ['identity', 'academic', 'experience'];

function StatusScreen({ icon: Icon, tone, title, body }) {
  const toneClasses = {
    warning: 'bg-[#FEF3E2] text-[#B7791F]',
    danger: 'bg-accent-pink/10 text-accent-pink',
    neutral: 'bg-[#F2F2F7] text-ink-soft',
  };
  return (
    <PageContainer>
      <div className="container-app flex justify-center py-16">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-surface p-8 text-center shadow-card">
          <div className={`flex h-16 w-16 items-center justify-center rounded-full ${toneClasses[tone]}`}>
            <Icon size={30} />
          </div>
          <h1 className="text-lg font-bold text-ink">{title}</h1>
          <p className="text-sm leading-relaxed text-ink-soft">{body}</p>
        </div>
      </div>
    </PageContainer>
  );
}

export function CompleteTeacherProfilePage() {
  const t = useT();
  const { user, updateUser } = useAuth();
  const isTrainingCenter = user?.teacherType === 'training_center';
  const isUniversity = user?.teacherType === 'university';
  // الصفوف للمدرسي وحده — الجامعي بتخصصات، والمركز التدريبي بلا صفوف ولا أوقات توفّر (لا باقات فردية له)
  const isSchool = !isTrainingCenter && !isUniversity;
  const teacherId = user?.teacher?.id;
  const status = user?.teacher?.status;

  const { data: teacher, isLoading } = useMyTeacher(teacherId);
  const updateProfile = useUpdateMyTeacherProfile(teacherId);
  const uploadDocument = useUploadVerificationDocument(teacherId);
  const submitForVerification = useSubmitForVerification(teacherId);
  const addVideo = useAddVideo(teacherId);
  const removeVideo = useRemoveVideo(teacherId);
  const uploadAvatar = useUploadAvatar();
  const deleteAvatar = useDeleteAvatar();

  const [form, setForm] = useState({
    bio: '',
    qualification: '',
    experience_years: '',
    subject_ids: [],
    curriculum_ids: [],
    language_ids: [],
    major_ids: [],
    grades: [],
    display_name_en: '',
    commercial_register: '',
  });
  const [hydrated, setHydrated] = useState(false);
  const [docType, setDocType] = useState('identity');
  const [docFile, setDocFile] = useState(null);
  const [displayNameHasInvalidChars, setDisplayNameHasInvalidChars] = useState(false);
  const [profileSuccessMessage, setProfileSuccessMessage] = useState('');
  // input[type=file] عنصر غير خاضع للتحكم في عرضه — تصفير state الملف وحده لا
  // يُفرغ ما يعرضه المتصفح فعلياً؛ تغيير key يجبر React على استبدال عنصر الـ
  // DOM بآخر جديد فارغ تماماً بعد كل رفع ناجح.
  const [docInputKey, setDocInputKey] = useState(0);
  const [email, setEmail] = useState('');
  const optionalEmail = useOptionalEmail(email);

  const { data: subjects = [] } = useTaxonomyList('subjects');
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: languages = [] } = useTaxonomyList('languages');
  const { data: majors = [] } = useTaxonomyList('majors');
  // تسمية الصف بمصطلح المناهج المختارة (Year/Grade) — القيمة تبقى الصف الكانوني 1-12
  const gradeOptions = useGradeOptions(form.curriculum_ids);
  // نفس استعلام TeacherAvailabilityEditor (مشترك بالكاش) — لشرط أيام العمل قبل الإرسال
  const { data: availabilityDays } = useAvailabilityDays(isTrainingCenter ? undefined : teacherId);

  useEffect(() => {
    if (teacher && !hydrated) {
      setForm({
        bio: teacher.bio ?? '',
        qualification: teacher.qualification ?? '',
        experience_years: teacher.experience_years ?? '',
        subject_ids: (teacher.subjects ?? []).map((s) => s.id),
        curriculum_ids: (teacher.curricula ?? []).map((c) => c.id),
        language_ids: (teacher.languages ?? []).map((l) => l.id),
        major_ids: (teacher.majors ?? []).map((m) => m.id),
        grades: teacher.grades ?? [],
        display_name_en: teacher.display_name_en ?? '',
        commercial_register: teacher.commercial_register ?? '',
      });
      setHydrated(true);
    }
  }, [teacher, hydrated]);

  if (!user) return <Navigate to="/login" replace />;
  if (!user.teacher) return <Navigate to="/" replace />;

  const documents = teacher?.verification_documents ?? [];
  const uploadedTypes = new Set(documents.map((d) => d.type));
  const missingTypes = REQUIRED_DOCUMENT_TYPES.filter((type) => !uploadedTypes.has(type));
  // نفس شروط TeacherService::missingForVerification — على البيانات المحفوظة لا المكتوبة
  // بلا حفظ، لأن الباك يفحص المحفوظ (أيام العمل تُحفظ فوراً عند الضغط)
  const missingItems = [
    !teacher?.bio && t('completeProfile.bioLabel'),
    !isTrainingCenter && !teacher?.qualification && t('completeProfile.qualificationLabel'),
    !teacher?.experience_years && t('completeProfile.experienceLabel'),
    !(teacher?.subjects ?? []).length && t('completeProfile.subjectsLabel'),
    !(teacher?.languages ?? []).length && t('completeProfile.languagesLabel'),
    isSchool && !(teacher?.curricula ?? []).length && t('completeProfile.curriculumLabel'),
    isSchool && !(teacher?.grades ?? []).length && t('completeProfile.gradesLabel'),
    isUniversity && !(teacher?.majors ?? []).length && t('completeProfile.majorsLabel'),
    !isTrainingCenter && !(availabilityDays ?? []).length && t('completeProfile.workDaysLabel'),
    missingTypes.length > 0 && t('completeProfile.requiredDocumentsLabel'),
  ].filter(Boolean);
  const canSubmit = missingItems.length === 0;
  const required = (label) => (
    <>
      {label} <span className="text-accent-pink">*</span>
    </>
  );

  // آخر وثيقة من كل نوع فقط تمثّل حالته فعلياً — الباك اند يُرجع كل السجل
  // التاريخي (وثيقة رُفضت ثم أُعيد رفعها تبقى في القائمة)، مرتّباً الأحدث
  // أولاً. الاعتماد على .some() على القائمة كاملة كان يُبقي "يحتاج إجراء"
  // فعّالاً للأبد حتى بعد إصلاح الوثيقة ونجاحها، لوجود نسخة قديمة مرفوضة.
  const latestDocsByType = new Map();
  for (const doc of documents) {
    if (!latestDocsByType.has(doc.type)) latestDocsByType.set(doc.type, doc);
  }
  const hasRejectedDocument = [...latestDocsByType.values()].some((d) => d.status === 'rejected');
  const needsDocumentAction = (status === 'pending_verification' || status === 'suspended') && hasRejectedDocument;

  // اعتماد المعلم لا يُنقّل بعيداً عن هذه الصفحة تلقائياً عبر ProtectedRoute
  // إن كان قد فُتح عليها أصلاً وبقي فيها (status المخزَّن يتزامن مع الحقيقي عبر
  // useMyTeacher أثناء بقائه هنا، فيتغير دون أي تنقّل فعلي بين الصفحات).
  if (status === 'verified') {
    return <Navigate to="/dashboard/teacher" replace />;
  }

  // بعد الإرسال، الحساب محجوز عن لوحة التحكم حتى يقرر الأدمن — انظر ProtectedRoute
  if (status === 'pending_verification' && !needsDocumentAction) {
    return (
      <StatusScreen
        icon={Clock}
        tone="warning"
        title={t('completeProfile.pendingTitle')}
        body={t('completeProfile.pendingBody')}
      />
    );
  }
  if (status === 'rejected') {
    return (
      <StatusScreen
        icon={XCircle}
        tone="danger"
        title={t('completeProfile.rejectedTitle')}
        body={teacher?.rejection_reason || t('completeProfile.rejectedBody')}
      />
    );
  }
  if (status === 'suspended' && !needsDocumentAction) {
    return (
      <StatusScreen
        icon={Ban}
        tone="neutral"
        title={t('completeProfile.suspendedTitle')}
        body={t('completeProfile.suspendedBody')}
      />
    );
  }

  const patch = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  // اسم العرض بالإنجليزية: أحرف فقط بلا أرقام — نفس قاعدة حقل الاسم في نافذة
  // "إضافة معلم" عند الأدمن (accountFormValidation مشتركة بين الاثنين).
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
    if (optionalEmail.error) return;
    const addedEmail = optionalEmail.value;

    updateProfile.mutate(
      {
        ...(addedEmail ? { email: addedEmail } : {}),
        bio: form.bio || null,
        qualification: form.qualification || null,
        experience_years: form.experience_years || null,
        subject_ids: form.subject_ids,
        curriculum_ids: form.curriculum_ids,
        language_ids: form.language_ids,
        ...(isUniversity ? { major_ids: form.major_ids } : {}),
        ...(isSchool ? { grades: form.grades } : {}),
        ...(isTrainingCenter
          ? { display_name_en: form.display_name_en, commercial_register: form.commercial_register }
          : {}),
      },
      {
        onSuccess: () => {
          if (addedEmail) updateUser({ email: addedEmail });
          setProfileSuccessMessage(t('completeProfile.saveSuccess'));
          setTimeout(() => setProfileSuccessMessage(''), 4000);
        },
      },
    );
  };

  /**
   * تحديث مستقل عن حفظ الملف الشخصي الرئيسي — يُرسِل حقول المركز التدريبي
   * الإلزامية (display_name_en/commercial_register) بقيمها الحالية دون تغيير
   * حين يكون المعلم مركزاً تدريبياً، وإلا يرفضها الباك اند (UpdateTeacherProfileRequest
   * تشترطهما مهما كان الحقل المُرسَل فعلياً) رغم أنها لم تتغيّر أصلاً.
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

  // بلا تنقّل بعد النجاح عمداً — status يصبح pending_verification فوراً عبر
  // useSubmitForVerification، والصفحة نفسها تعيد العرض تلقائياً بشاشة الانتظار
  const handleSubmitForReview = () => {
    if (!canSubmit) return;
    submitForVerification.mutate();
  };


  return (
    <PageContainer>
      <div className="container-app flex justify-center py-10">
        <div className="w-full max-w-2xl rounded-2xl bg-surface p-6 shadow-card sm:p-8">
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <div className="relative">
              <Avatar name={user.name} src={user.avatar} size="xl" />
              <label className="absolute -bottom-1 -left-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-card hover:bg-primary-hover">
                <Camera size={15} />
                <input type="file" accept="image/png,image/jpeg" onChange={handleAvatarChange} className="hidden" />
              </label>
              {user.avatar && (
                <button
                  type="button"
                  onClick={() => deleteAvatar.mutate()}
                  disabled={deleteAvatar.isPending}
                  title={t('completeProfile.removePhoto')}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-white text-accent-pink shadow-card hover:bg-accent-pink/10 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
            {uploadAvatar.isPending && <span className="text-xs text-ink-soft">{t('completeProfile.uploading')}</span>}
            {deleteAvatar.isPending && <span className="text-xs text-ink-soft">{t('completeProfile.deletingAvatar')}</span>}
            {uploadAvatar.isError && <ApiErrorList error={uploadAvatar.error} labelFor={() => null} className="text-xs" />}
            {deleteAvatar.isError && <ApiErrorList error={deleteAvatar.error} labelFor={() => null} className="text-xs" />}

            <h1 className="text-xl font-bold text-ink">{t('completeProfile.teacherTitle')}</h1>
            <p className="text-sm text-ink-soft">{t('completeProfile.teacherHint')}</p>
          </div>

          {isLoading ? (
            <p className="text-center text-sm text-ink-soft">…</p>
          ) : (
            <>
              {needsDocumentAction && (
                <div className="mb-6 rounded-2xl bg-accent-pink/5 px-4 py-3 text-center text-sm font-medium text-accent-pink">
                  {status === 'suspended'
                    ? t('completeProfile.suspendedDocumentActionBody')
                    : t('completeProfile.pendingDocumentActionBody')}
                </div>
              )}

              {status === 'active_unverified' && updateProfile.isError && (
                <ApiErrorList error={updateProfile.error} labelFor={profileErrorLabel} className="mb-4" />
              )}

              {status === 'active_unverified' && (
              <>
              <div className="flex flex-col gap-4 text-right">
                {optionalEmail.visible && (
                  <OptionalEmailField value={email} onChange={setEmail} error={optionalEmail.error} />
                )}

                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-ink">{required(t('completeProfile.bioLabel'))}</span>
                  <textarea
                    rows={4}
                    value={form.bio}
                    onChange={patch('bio')}
                    maxLength={500}
                    className="w-full resize-none rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <div className="text-left text-xs text-ink-soft/70">{form.bio.length}/500</div>
                </label>

                <div className={`grid grid-cols-1 gap-4 ${isTrainingCenter ? '' : 'sm:grid-cols-2'}`}>
                  {/* لا مؤهل علمي للمركز التدريبي */}
                  {!isTrainingCenter && (
                    <SmoothSelect
                      label={required(t('completeProfile.qualificationLabel'))}
                      value={form.qualification}
                      onChange={(v) => setForm((prev) => ({ ...prev, qualification: v }))}
                      options={QUALIFICATION_OPTIONS}
                      placeholder="—"
                    />
                  )}
                  <SmoothSelect
                    label={required(t('completeProfile.experienceLabel'))}
                    value={form.experience_years}
                    onChange={(v) => setForm((prev) => ({ ...prev, experience_years: v }))}
                    options={EXPERIENCE_OPTIONS}
                    placeholder="—"
                  />
                </div>

                {isUniversity && (
                  <MultiSelectChips
                    label={required(t('completeProfile.majorsLabel'))}
                    values={form.major_ids}
                    onChange={(v) => setForm((prev) => ({ ...prev, major_ids: v }))}
                    options={majors.map((m) => ({ value: m.id, label: m.name_ar }))}
                    placeholder="—"
                    max={20}
                  />
                )}
                <MultiSelectChips
                  label={required(t('completeProfile.subjectsLabel'))}
                  values={form.subject_ids}
                  onChange={(v) => setForm((prev) => ({ ...prev, subject_ids: v }))}
                  options={subjects.map((s) => ({ value: s.id, label: s.name_ar }))}
                  placeholder="—"
                  max={30}
                />
                <MultiSelectChips
                  label={isSchool ? required(t('completeProfile.curriculumLabel')) : t('completeProfile.curriculumLabel')}
                  values={form.curriculum_ids}
                  onChange={(v) => setForm((prev) => ({ ...prev, curriculum_ids: v }))}
                  options={curricula.map((c) => ({ value: c.id, label: c.name_ar }))}
                  placeholder="—"
                  max={20}
                />
                {isSchool && (
                  <MultiSelectChips
                    label={required(t('completeProfile.gradesLabel'))}
                    values={form.grades}
                    onChange={(v) => setForm((prev) => ({ ...prev, grades: v }))}
                    options={gradeOptions}
                    placeholder="—"
                    max={12}
                  />
                )}
                <MultiSelectChips
                  label={required(t('completeProfile.languagesLabel'))}
                  values={form.language_ids}
                  onChange={(v) => setForm((prev) => ({ ...prev, language_ids: v }))}
                  options={languages.map((l) => ({ value: l.id, label: l.name_ar }))}
                  placeholder="—"
                  max={20}
                />

                {isTrainingCenter && (
                  <>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-semibold text-ink">{t('completeProfile.displayNameEnLabel')}</span>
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
                        <span className="text-xs text-accent-pink">{t('completeProfile.displayNameEnInvalid')}</span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-semibold text-ink">{t('completeProfile.commercialRegisterLabel')}</span>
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
                disabled={updateProfile.isPending || Boolean(optionalEmail.error)}
                onClick={handleSaveProfile}
                className="mt-4 w-full rounded-xl border-2 border-primary py-3 text-sm font-medium text-primary transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                {updateProfile.isPending ? t('completeProfile.saving') : t('completeProfile.saveProfile')}
              </button>
              {profileSuccessMessage && (
                <div className="mt-2 rounded-btn bg-success-light px-4 py-2.5 text-xs font-medium text-success">
                  {profileSuccessMessage}
                </div>
              )}

              {/* أيام وساعات التوفّر — تُحفظ فوراً بلا زر الحفظ أعلاه؛ المركز التدريبي بلا باقات فردية */}
              {!isTrainingCenter && teacherId && (
                <TeacherAvailabilityEditor teacherId={teacherId} required className="mt-8 border-t border-line/60 pt-6 text-right" />
              )}

              <div className="mt-8 border-t border-line/60 pt-6">
                <TeacherVideosEditor
                  introYoutubeId={teacher?.intro_youtube_id}
                  videos={(teacher?.videos ?? []).map((v) => ({ id: v.id, youtubeId: v.youtube_id, title: v.title }))}
                  onSaveIntro={handleSaveIntro}
                  isSavingIntro={updateProfile.isPending}
                  onAddVideo={(payload, opts) => addVideo.mutate(payload, opts)}
                  isAddingVideo={addVideo.isPending}
                  addVideoError={addVideo.isError ? addVideo.error : null}
                  onRemoveVideo={(id) => removeVideo.mutate(id)}
                  removingVideoId={removeVideo.isPending ? removeVideo.variables : null}
                />
              </div>
              </>
              )}

              <div className={status === 'active_unverified' ? 'mt-8 border-t border-line/60 pt-6' : ''}>
                <h2 className="text-right text-base font-bold text-ink">{required(t('completeProfile.documentsTitle'))}</h2>
                <p className="mt-1 text-right text-sm text-ink-soft">{t('completeProfile.documentsRequiredHint')}</p>

                <ul className="mt-4 flex flex-col gap-2">
                  {REQUIRED_DOCUMENT_TYPES.map((type) => {
                    // الأحدث فقط يمثّل حالة النوع فعلياً — قد يرفع المعلم أكثر
                    // من مرة لنفس النوع بعد رفض سابق (الباك اند يُرجع الوثائق
                    // بترتيب الأحدث أولاً، فأول تطابق هنا هو الأحدث دائماً).
                    const uploadedDoc = documents.find((d) => d.type === type);
                    const style = uploadedDoc ? DOCUMENT_STATUS_STYLES[uploadedDoc.status] : null;
                    const isRejected = uploadedDoc?.status === 'rejected';
                    return (
                      <li
                        key={type}
                        className={`rounded-xl px-4 py-3 text-right shadow-card ${
                          uploadedDoc ? 'bg-white' : 'bg-accent-pink/5'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          {uploadedDoc ? (
                            <span
                              className="rounded-pill px-3 py-1 text-xs font-bold"
                              style={{ backgroundColor: style?.bg, color: style?.color }}
                            >
                              {style?.label}
                            </span>
                          ) : (
                            <span className="rounded-pill bg-accent-pink/10 px-3 py-1 text-xs font-bold text-accent-pink">
                              {t('completeProfile.documentMissing')}
                            </span>
                          )}
                          <span className="flex items-center gap-2 text-sm font-medium text-ink">
                            {DOCUMENT_TYPE_LABELS[type] ?? type}
                            <FileText size={16} className="text-ink-soft" />
                          </span>
                        </div>

                        {isRejected && (
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-accent-pink/5 px-3 py-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setDocType(type)}
                              className="font-semibold text-primary underline-offset-2 hover:underline"
                            >
                              {t('completeProfile.documentReuploadPrompt')}
                            </button>
                            <span className="text-accent-pink">
                              {t('completeProfile.documentRejectedReason')}: {uploadedDoc.rejection_reason}
                            </span>
                          </div>
                        )}
                      </li>
                    );
                  })}

                  {documents
                    .filter((d) => !REQUIRED_DOCUMENT_TYPES.includes(d.type))
                    .map((doc) => {
                      const style = DOCUMENT_STATUS_STYLES[doc.status];
                      return (
                        <li key={doc.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-right shadow-card">
                          <span className="rounded-pill px-3 py-1 text-xs font-bold" style={{ backgroundColor: style?.bg, color: style?.color }}>
                            {style?.label}
                          </span>
                          <span className="flex items-center gap-2 text-sm font-medium text-ink">
                            {DOCUMENT_TYPE_LABELS[doc.type] ?? doc.type}
                            <FileText size={16} className="text-ink-soft" />
                          </span>
                        </li>
                      );
                    })}
                </ul>

                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-dashed border-line bg-white p-4 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <SmoothSelect
                      label={t('completeProfile.documentTypeLabel')}
                      value={docType}
                      onChange={setDocType}
                      options={DOCUMENT_TYPE_OPTIONS}
                    />
                  </div>
                  <label className="flex flex-1 flex-col gap-1.5">
                    <span className="text-sm font-semibold text-ink">{t('completeProfile.documentFileLabel')}</span>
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
                    {uploadDocument.isPending ? t('completeProfile.uploading') : t('completeProfile.upload')}
                  </button>
                </div>
                <span className="text-xs text-ink-soft">{t('completeProfile.documentFileHint')}</span>
                {uploadDocument.isSuccess && (
                  <div className="mt-2 rounded-btn bg-success-light px-4 py-2.5 text-xs font-medium text-success">
                    {t('completeProfile.documentUploaded')}
                  </div>
                )}
                {uploadDocument.isError && (
                  <ApiErrorList error={uploadDocument.error} labelFor={() => null} className="mt-2 text-xs" />
                )}
              </div>

              {status === 'active_unverified' && (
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
                {submitForVerification.isPending ? t('completeProfile.submitting') : t('completeProfile.submitForReview')}
              </button>
              {!canSubmit && (
                <div className="mt-3 rounded-2xl bg-accent-pink/5 px-4 py-3 text-right text-xs text-ink">
                  <p className="font-bold text-accent-pink">{t('completeProfile.missingTitle')}</p>
                  <ul className="mt-1.5 list-inside list-disc space-y-0.5">
                    {missingItems.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-ink-soft">{t('completeProfile.missingSaveHint')}</p>
                </div>
              )}
              </>
              )}
            </>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
