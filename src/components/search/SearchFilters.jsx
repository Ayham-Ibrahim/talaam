import { SlidersHorizontal, Layers, Bookmark, BookOpen, GraduationCap, Globe, RotateCcw, Star, School, Library, Briefcase, Shapes } from 'lucide-react';
import { Button } from '@/components/ui';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { PriceRangeInputs } from '@/components/search/PriceRangeInputs';
import { useT } from '@/hooks/useT';
import { useCurriculumSubjects } from '@/hooks/useCurriculumSubjects';
import { gradeNumberById, gradePrefixById } from '@/lib/curriculumGradeConvert';

const EDUCATION_TYPES = [
  { value: 'school', icon: School },
  { value: 'university', icon: GraduationCap },
  { value: 'training', icon: BookOpen },
];
// كل درجات التقييم الممكنة كحدّ أدنى — 5 تعني 5 تماماً لذا تُعرض بلا "+"
const RATING_VALUES = [5, 4, 3, 2, 1];

function FieldLabel({ icon: Icon, children }) {
  return (
    <span className="mb-2 flex items-center gap-1.5 text-sm font-bold text-ink">
      <Icon size={15} className="text-ink-soft" /> {children}
    </span>
  );
}

function Chip({ active, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        active ? 'border-primary bg-primary text-white' : 'border-line bg-white text-ink-soft hover:border-primary/50 hover:text-ink'
      } ${className}`}
    >
      {children}
    </button>
  );
}

function DisabledHint({ children }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-canvas px-3 py-2.5 text-xs text-ink-soft">{children}</div>
  );
}

function FilterSelect({ icon, label, options = [], value, onChange, placeholder, disabledHint = null }) {
  return (
    <div>
      <FieldLabel icon={icon}>{label}</FieldLabel>
      {disabledHint ? (
        <DisabledHint>{disabledHint}</DisabledHint>
      ) : (
        <SmoothSelect value={value ?? ''} onChange={(v) => onChange(v || null)} placeholder={placeholder} options={options} />
      )}
    </div>
  );
}

function Group({ title, children }) {
  return (
    <section className="space-y-4">
      <h4 className="text-xs font-bold text-ink-soft">{title}</h4>
      {children}
    </section>
  );
}

/**
 * الفلاتر مرتّبة هرمياً إجبارياً: المنهاج ← المرحلة ← الصف ← المادة — كل حقل
 * معطَّل مع تلميح حتى يُختار أبوه (راجع disabledHint بكل FilterSelect). مادة
 * التعليم غير المدرسي (المنهاج/المرحلة/الصف لا معنى لها بجامعي أو دورات) ليست
 * جزءاً من هاد التسلسل، تضل بسلوكها القديم. مسح الحقول التابعة عند تغيير
 * الأب يعيش بـ SearchPage (handleChange) لا هنا.
 *
 * التغييرات تُطبَّق فوراً — لا زر "تطبيق". `onDone` (الموبايل فقط) يغلق
 * الدرج ليعرض النتائج.
 */
export function SearchFilters({ meta, value, onChange, onReset, onDone, resultsCount, hideHeading = false }) {
  const t = useT();
  const typeLabels = t('search.categories');

  // الصف/المرحلة/المنهاج مفاهيم مدرسية بحتة (لا توجد مراحل university بالبيانات،
  // والمناهج كلها مدرسية: وطني/بريطاني/أمريكي/IGCSE/A-Level) — تظهر أيضاً قبل
  // اختيار أي نوع لأن معظم البحث مدرسي، لكن تختفي صراحة مع جامعي أو دورات.
  const showGrade = !value.level || value.level === 'school';
  const showCurriculum = !value.level || value.level === 'school';

  // "المرحلة" انشالت من هالفلتر (كانت بس وسيطة لتضييق "الصف" — تصنيفها غير
  // متطابق دائماً بين المناهج، وبتربك أكتر مما تفيد مقارنة بالصف المباشر).
  // الهرمية هلأ: المنهج ← الصف ← المادة.
  const rawGradeOptions = meta?.grades ?? [];

  // ليبل الصف يتبدّل حسب مصطلح المنهج المختار (Year بريطاني، Grade أمريكي)
  // تماماً متل فورم إنشاء الباقة — القيمة المرسَلة بالفلتر تبقى الصف الكانوني
  // بغض النظر عن الليبل المعروض.
  const defaultGradePrefix = t('search.grade');
  const gradeOptions = rawGradeOptions.map((g) => ({
    value: g.value,
    label: value.curriculum
      ? `${gradePrefixById(value.curriculum, defaultGradePrefix)} ${gradeNumberById(value.curriculum, Number(g.value))}`
      : g.label,
  }));

  // المادة مقتصرة على خانات المنهج+الصف المُعرَّفة بالأدمن (نفس منطق فورم
  // إنشاء الباقة) — وإن لم تكن معرَّفة بعد لهاد المزيج، تُعرض كل المواد
  // (fallback) كي لا يُحظر البحث بسبب نقص بيانات التصنيف.
  const { data: filteredSlots } = useCurriculumSubjects(value.curriculum, value.grade);
  const hasFilteredSubjects = showCurriculum && Array.isArray(filteredSlots) && filteredSlots.length > 0;
  const subjectOptions = hasFilteredSubjects
    ? filteredSlots.flatMap((slot) =>
        slot.options.map((o) => ({
          value: o.subject_id,
          label: slot.slot_label_ar ? `${o.name_ar} — ${slot.slot_label_ar}` : o.name_ar,
        })),
      )
    : meta?.subjects ?? [];

  const hasActiveFilter = Object.values(value).some((v) => v != null);

  return (
    <aside className="w-full shrink-0 lg:w-72">
      {!hideHeading && (
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-bold text-ink">
            <SlidersHorizontal size={18} /> {t('search.filterTitle')}
          </h3>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 text-xs font-medium text-ink-soft transition-colors hover:text-ink"
            >
              {t('search.reset')} <RotateCcw size={13} />
            </button>
          )}
        </div>
      )}

      <div className="space-y-6">
        <Group title={t('search.groupWhat')}>
          <div>
            <FieldLabel icon={Layers}>{t('search.educationType')}</FieldLabel>
            <div className="grid grid-cols-3 gap-2">
              {EDUCATION_TYPES.map(({ value: type, icon: Icon }, i) => (
                <Chip
                  key={type}
                  active={value.level === type}
                  onClick={() => onChange('level', type)}
                  className="flex-col px-1 py-2 text-xs"
                >
                  <Icon size={16} />
                  {typeLabels[i]}
                </Chip>
              ))}
            </div>
          </div>

          {showCurriculum && (
            <FilterSelect
              icon={Library}
              label={t('search.curriculum')}
              placeholder={t('search.all')}
              options={meta?.curricula}
              value={value.curriculum}
              onChange={(v) => onChange('curriculum', v)}
            />
          )}

          {showGrade && (
            <FilterSelect
              icon={Bookmark}
              label={t('search.grade')}
              placeholder={t('search.all')}
              options={gradeOptions}
              value={value.grade}
              onChange={(v) => onChange('grade', v)}
              disabledHint={
                !value.level
                  ? t('search.pickTypeFirst')
                  : showCurriculum && !value.curriculum
                    ? t('search.pickCurriculumFirst')
                    : null
              }
            />
          )}

          {value.level === 'university' && (
            <FilterSelect
              icon={Briefcase}
              label={t('search.major')}
              placeholder={t('search.all')}
              options={meta?.majors}
              value={value.major}
              onChange={(v) => onChange('major', v)}
            />
          )}

          {value.level === 'training' && (
            <FilterSelect
              icon={Shapes}
              label={t('search.courseField')}
              placeholder={t('search.all')}
              options={meta?.courseFields}
              value={value.courseField}
              onChange={(v) => onChange('courseField', v)}
            />
          )}

          {/* الدورات تُصنَّف بمجال الدورة بدل المادة */}
          {value.level !== 'training' && (
            <FilterSelect
              icon={BookOpen}
              label={t('search.subject')}
              placeholder={t('search.all')}
              options={subjectOptions}
              value={value.subject}
              onChange={(v) => onChange('subject', v)}
              disabledHint={showCurriculum && !value.grade ? t('search.pickGradeFirst') : null}
            />
          )}
        </Group>

        <div className="border-t border-line" />

        <Group title={t('search.groupTeacher')}>
          <FilterSelect
            icon={Globe}
            label={t('search.language')}
            placeholder={t('search.all')}
            options={meta?.languages}
            value={value.language}
            onChange={(v) => onChange('language', v)}
          />

          <div>
            <FieldLabel icon={Star}>{t('search.rating')}</FieldLabel>
            <div className="grid grid-cols-3 gap-1.5">
              <Chip active={value.minRating == null} onClick={() => onChange('minRating', null)} className="px-1 text-xs">
                {t('search.all')}
              </Chip>
              {RATING_VALUES.map((r) => {
                const active = value.minRating === r;
                return (
                  <Chip key={r} active={active} onClick={() => onChange('minRating', active ? null : r)} className="gap-1 px-1 text-xs">
                    {r}{r < 5 && '+'} <Star size={12} className={active ? 'fill-white text-white' : 'fill-star text-star'} />
                  </Chip>
                );
              })}
            </div>
          </div>

          <PriceRangeInputs
            minPrice={value.minPrice}
            maxPrice={value.maxPrice}
            onChangeMin={(v) => onChange('minPrice', v)}
            onChangeMax={(v) => onChange('maxPrice', v)}
          />
        </Group>

        {onDone && (
          <div className="space-y-2">
            <Button className="w-full justify-center" onClick={onDone}>
              {t('search.showResults')}
              {resultsCount != null && ` (${resultsCount})`}
            </Button>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onReset}
                className="flex w-full items-center justify-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
              >
                {t('search.reset')} <RotateCcw size={14} />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
