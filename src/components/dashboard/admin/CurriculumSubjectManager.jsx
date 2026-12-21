import { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, X } from 'lucide-react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { MultiSelectChips } from '@/components/dashboard/MultiSelectChips';
import { ApiErrorList, EmptyState, Skeleton } from '@/components/ui';
import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { useGradeOptions } from '@/hooks/useGradeOptions';
import {
  useAdminCurriculumSubjects,
  useCreateCurriculumSubject,
  useDeleteCurriculumSubject,
  useImportCurriculumSubjects,
  useUpdateCurriculumSlot,
} from '@/hooks/useAdminCurriculumSubjects';

const ROLE_OPTIONS = [
  { value: 'core', label: 'أساسية' },
  { value: 'elective', label: 'اختيارية-إثرائية' },
  { value: 'advanced', label: 'متقدمة (AP)' },
  { value: 'specialized', label: 'تخصصية (AS/A-Level)' },
];

/** يجمّع صفوف الخانات الخام (كل مادة صف لحالها بالباك اند) حسب slot_key — بلا
 * slot_key كل صف خانة مستقلة لحالها. */
function groupBySlot(rows) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = row.slot_key ?? `single-${row.id}`;
    if (!groups.has(key)) {
      groups.set(key, { slot_key: row.slot_key, slot_label_ar: row.slot_label_ar, role: row.role, rows: [] });
    }
    groups.get(key).rows.push(row);
  });
  return Array.from(groups.values());
}

export function CurriculumSubjectManager() {
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: subjects = [] } = useTaxonomyList('subjects');
  const [curriculumId, setCurriculumId] = useState('');
  const [grade, setGrade] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [role, setRole] = useState('core');
  const [subjectIds, setSubjectIds] = useState([]);
  const [slotLabel, setSlotLabel] = useState('');
  const [formGrades, setFormGrades] = useState([]);
  // null = فورم إضافة خانة جديدة. غير null = تعديل خانة موجودة (راجع
  // openEditForm/handleSubmit) — التعديل محصور بنفس الصف المعروض حالياً لأن
  // الخانة أصلاً صفوف خام مربوطة لصف واحد بعينه (لا grades متعددة كالإضافة).
  const [editingSlot, setEditingSlot] = useState(null);

  const curriculumOptions = curricula.map((c) => ({ value: c.id, label: c.name_ar }));
  const subjectOptions = subjects.map((s) => ({ value: s.id, label: s.name_ar }));
  // الصف المختار هون (grade) كانوني موحَّد 1-12 دائماً — تسميته المعروضة بس
  // تتبدّل حسب مصطلح المنهج المختار (Year/Grade)، تماشياً مع جدول معادلة
  // الصفوف الرسمي، كي ما يلتبس على الأدمن أي صف فعلي يقابل رقم المنهج الأصلي.
  const gradeOptions = useGradeOptions(curriculumId);

  // أول منهج يُختار، نعرض تلقائياً تاب الصف الأول بدل ما تضل الشاشة فاضية
  // بانتظار اختيار صف يدوياً — التنقل بين الصفوف صار بالتابات تحت، مش دروب داون.
  useEffect(() => {
    if (curriculumId && !grade) setGrade('1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curriculumId]);

  const { data: rows = [], isLoading } = useAdminCurriculumSubjects(curriculumId, grade);
  const createItem = useCreateCurriculumSubject(curriculumId);
  const updateSlot = useUpdateCurriculumSlot(curriculumId, grade);
  const deleteItem = useDeleteCurriculumSubject(curriculumId, grade);
  const saveMutation = editingSlot ? updateSlot : createItem;
  const importItems = useImportCurriculumSubjects(curriculumId, grade);
  const fileInputRef = useRef(null);
  const [importResult, setImportResult] = useState(null);

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // تسمح تختار نفس الملف مرتين متتاليتين بدون تجاهل onChange
    if (!file) return;
    setImportResult(null);
    importItems.mutate(file, { onSuccess: setImportResult });
  };

  const isGroup = subjectIds.length > 1;

  // تحذير/منع تعارض: لو مادة مختارة مصنّفة أصلاً بنفس الصف المعروض حالياً
  // بخانة تانية، الباك اند بيرفض الحفظ (422). الفحص هون تنبيه مبكر لصف العرض
  // الحالي فقط (rows محمّلة إله بس) — باقي formGrades بيفحصها الباك اند وبتظهر
  // رسالته بالنموذج.
  const existingRoleBySubject = new Map(
    rows
      .filter((r) => !editingSlot?.rows.some((er) => er.id === r.id))
      .map((r) => [r.subject_id, r.role]),
  );
  const conflicts =
    formGrades.map(String).includes(String(grade))
      ? subjectIds
          .filter((id) => existingRoleBySubject.has(id))
          .map((id) => ({
            id,
            name: subjectOptions.find((o) => o.value === id)?.label ?? id,
            role: ROLE_OPTIONS.find((r) => r.value === existingRoleBySubject.get(id))?.label ?? existingRoleBySubject.get(id),
          }))
      : [];

  const canSubmit =
    !!curriculumId && formGrades.length > 0 && subjectIds.length > 0 && (!isGroup || slotLabel.trim() !== '') && conflicts.length === 0;

  const resetForm = () => {
    createItem.reset();
    updateSlot.reset();
    setSubjectIds([]);
    setSlotLabel('');
    setRole('core');
    setFormGrades(grade ? [grade] : []);
    setEditingSlot(null);
    setShowAddForm(false);
  };

  const openAddForm = () => {
    // تعبئة أولية بالصف المعروض حالياً (لو موجود) — الأدمن بزيد عليه صفوف
    // تانية بنفس الفورم، بدل ما يرجع يفتحها من الصفر لكل صف.
    setEditingSlot(null);
    setFormGrades(grade ? [grade] : []);
    setRole('core');
    setSubjectIds([]);
    setSlotLabel('');
    setShowAddForm(true);
  };

  const openEditForm = (slot) => {
    setEditingSlot(slot);
    setFormGrades([grade]); // محصور بالصف المعروض — راجع تعليق editingSlot
    setRole(slot.role);
    setSubjectIds(slot.rows.map((r) => r.subject_id));
    setSlotLabel(slot.slot_label_ar || '');
    setShowAddForm(true);
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    // التعديل طلب واحد: إما يُحفظ كاملاً أو تبقى الخانة كما هي، والنموذج يبقى
    // مفتوحاً مع الخطأ. المنهج والصف ثابتان (من صفوف الخانة نفسها بالباك اند).
    if (editingSlot) {
      updateSlot.mutate(
        {
          row_ids: editingSlot.rows.map((row) => row.id),
          subject_ids: subjectIds,
          role,
          slot_label_ar: isGroup ? slotLabel.trim() : null,
        },
        { onSuccess: resetForm },
      );
      return;
    }
    createItem.mutate(
      {
        curriculum_id: Number(curriculumId),
        grades: formGrades.map(Number),
        subject_ids: subjectIds,
        role,
        slot_key: isGroup ? `slot_${Date.now()}` : null,
        slot_label_ar: isGroup ? slotLabel.trim() : null,
      },
      { onSuccess: resetForm },
    );
  };

  const slots = groupBySlot(rows);

  return (
    <div className="flex flex-col gap-6">
      <SmoothSelect label="المنهج" value={curriculumId} onChange={setCurriculumId} options={curriculumOptions} placeholder="اختر منهجاً" />

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-ink">استيراد دفعي من إكسل</p>
            <p className="text-xs text-ink-soft">
              ملف بأعمدة curriculum / grade / role / subject / group_label — بيشتغل على كل المناهج والصفوف المذكورة بالملف دفعة وحدة، مش بس المزيج المختار فوق.
            </p>
          </div>
          <button
            type="button"
            onClick={handleImportClick}
            disabled={importItems.isPending}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/50 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5 disabled:opacity-50"
          >
            <Upload size={16} />
            {importItems.isPending ? 'جارٍ الاستيراد…' : 'استيراد من إكسل'}
          </button>
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileSelected} />
        </div>

        {importItems.isError && (
          <p className="text-sm font-semibold text-accent-pink">
            {importItems.error?.response?.data?.message || 'فشل الاستيراد — تأكد من صيغة الملف'}
          </p>
        )}

        {importResult && (
          <div className="flex flex-col gap-2 rounded-xl bg-[#F7F8FA] p-3">
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-pill bg-[#E7F7EC] px-2.5 py-1 text-[#1E8E3E]">أُضيف: {importResult.imported}</span>
              <span className="rounded-pill bg-[#EEF2FF] px-2.5 py-1 text-[#4338CA]">موجود مسبقاً: {importResult.skipped_existing}</span>
              <span className="rounded-pill bg-[#FDECEC] px-2.5 py-1 text-accent-pink">فشل: {importResult.failed}</span>
            </div>
            {importResult.errors?.length > 0 && (
              <div className="flex max-h-48 flex-col gap-1 overflow-y-auto text-xs text-ink-soft">
                {importResult.errors.map((e) => (
                  <p key={e.row}>
                    صف {e.row}: {Object.values(e.errors).flat().join(' — ')}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* زر الإضافة فوق تابات الصفوف، مستقل عنها تماماً — بيفتح مودال بدل فورم
          مضمَّن بالصفحة، كي ما تضيع مكانه بين طول جدول الخانات لما تتوسّع القائمة. */}
      {curriculumId && (
        <button
          type="button"
          onClick={openAddForm}
          className="flex w-fit items-center gap-1.5 rounded-xl border border-dashed border-primary/50 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
        >
          <Plus size={16} />
          إضافة خانة
        </button>
      )}

      {/* تابات الصفوف بدل دروب داون — تنقّل بكبسة وحدة بدل فتح قائمة كل مرة،
          مناسب أكتر لسير عمل الأدمن (تصنيف منهج كامل صف تلو صف بالتسلسل). */}
      {curriculumId && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {gradeOptions.map((g) => {
            const active = String(grade) === String(g.value);
            return (
              <button
                key={g.value}
                type="button"
                onClick={() => setGrade(String(g.value))}
                className={`shrink-0 rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                  active ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink-soft hover:border-primary/40 hover:text-ink'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      )}

      {showAddForm && (
        // overflow-y-auto على الخلفية (مش على الكارد) عمداً — لو كانت عالكارد
        // (كيف كانت قبل)، أي قائمة منسدلة (MultiSelectChips) بتفتح وبتطول
        // بتنقص/تتقص عند حافة الكارد نفسها بدل ما تظهر كاملة، لأنها absolute
        // جوا container بـoverflow-y-auto. هيك القائمة بتظهر كاملة دايماً،
        // وتمرير الصفحة نفسها (لو الفورم أطول من الشاشة) يصير عالخلفية مش جوا كارد متقطّع.
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4" onClick={resetForm}>
          <div className="flex min-h-full items-center justify-center">
            <div
              className="flex w-full max-w-lg flex-col gap-3 rounded-2xl bg-white p-6 shadow-lift"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-1 flex items-center justify-between">
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="إغلاق"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
                >
                  <X size={18} />
                </button>
                <h3 className="flex-1 text-center text-lg font-bold text-ink">{editingSlot ? 'تعديل خانة' : 'إضافة خانة'}</h3>
                <span className="w-8" />
              </div>

              {editingSlot ? (
                <p className="rounded-lg border border-dashed border-line bg-[#F7F8FA] px-3 py-2.5 text-xs text-ink-soft">
                  التعديل محصور بالصف المعروض حالياً ({gradeOptions.find((g) => String(g.value) === String(grade))?.label ?? grade})
                  — لتطبيق نفس التعديل على صفوف إضافية، استخدمي "إضافة خانة" من جديد بعد الحفظ.
                </p>
              ) : (
                <MultiSelectChips
                  label="الصفوف (تنطبق المادة/النوع على كل الصفوف المختارة دفعة وحدة)"
                  values={formGrades}
                  onChange={setFormGrades}
                  options={gradeOptions}
                  placeholder="اختر صفاً أو أكثر"
                />
              )}
              <SmoothSelect label="نوع الخانة" value={role} onChange={setRole} options={ROLE_OPTIONS} placeholder="اختر" />
              <MultiSelectChips
                label="المواد (أكثر من مادة = مجموعة بدائل)"
                values={subjectIds}
                onChange={setSubjectIds}
                options={subjectOptions}
                placeholder="اختر مادة أو أكثر"
              />
              {conflicts.length > 0 && (
                <div className="rounded-lg border border-dashed border-accent-pink/50 bg-[#FDECEC] px-3 py-2.5 text-xs text-accent-pink">
                  {conflicts.map((c) => (
                    <p key={c.id}>
                      المادة "{c.name}" مصنَّفة بالفعل في هذا الصف كـ"{c.role}" — لن تُحفظ هذه الإضافة. يُرجى تعديل الخانة الموجودة بدلاً من
                      إضافتها من جديد (زر ✏️ في جدول الخانات أدناه).
                    </p>
                  ))}
                </div>
              )}
              {isGroup && (
                <div className="flex flex-col items-start gap-1.5">
                  <label className="text-sm font-semibold text-primary">اسم مجموعة البدائل</label>
                  <input
                    type="text"
                    value={slotLabel}
                    maxLength={120}
                    onChange={(e) => setSlotLabel(e.target.value)}
                    placeholder="مثلاً: علوم متقدمة"
                    className="w-full rounded-lg border border-[#E3E3E3] bg-white px-3 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                  />
                </div>
              )}
              {saveMutation.isError && <ApiErrorList error={saveMutation.error} labelFor={() => null} />}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!canSubmit || saveMutation.isPending || deleteItem.isPending}
                  onClick={handleSubmit}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'جارٍ الحفظ…' : 'حفظ'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink hover:bg-line/30"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {!curriculumId || !grade ? (
        <EmptyState title="اختر منهجاً أولاً لعرض الصفوف والخانات" />
      ) : isLoading ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : (
        <div className="flex flex-col gap-3">
          {slots.length === 0 && <EmptyState title="ما في خانات مُعرَّفة لهاد المزيج بعد" />}

          {slots.map((slot) => (
            <div key={slot.slot_key ?? slot.rows[0].id} className="rounded-2xl border border-line bg-white p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink">
                  {slot.slot_label_ar || (slot.rows.length === 1 ? 'مادة مستقلة' : 'مجموعة بدائل')}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-pill bg-line/40 px-2.5 py-0.5 text-xs font-semibold text-ink-soft">
                    {ROLE_OPTIONS.find((r) => r.value === slot.role)?.label ?? slot.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditForm(slot)}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-ink-soft hover:bg-primary/10 hover:text-primary"
                    aria-label="تعديل الخانة"
                  >
                    <Pencil size={13} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {slot.rows.map((row) => (
                  <span
                    key={row.id}
                    className="flex items-center gap-1.5 rounded-pill border border-line bg-[#F7F8FA] px-3 py-1 text-xs font-medium text-ink"
                  >
                    {row.subject?.name_ar}
                    <button
                      type="button"
                      onClick={() => deleteItem.mutate(row.id)}
                      disabled={deleteItem.isPending}
                      className="text-accent-pink hover:opacity-70 disabled:opacity-40"
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
