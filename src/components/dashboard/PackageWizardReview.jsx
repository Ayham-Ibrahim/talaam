import { useTaxonomyList } from '@/hooks/useTaxonomy';
import { ApiErrorList } from '@/components/ui';
import { packageErrorLabel } from '@/lib/packageErrorLabel';
import { useT } from '@/hooks/useT';

const SESSION_FORMAT_LABELS = { individual: 'فردية', group: 'جماعية' };
const WEEKDAY_LABELS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function SummaryField({ label, value }) {
  return (
    <div className="text-center">
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="mt-1 font-bold text-ink">{value}</div>
    </div>
  );
}

export function PackageWizardReview({ data, isPending, error, onSubmit, onBack, readOnly, onClose }) {
  const t = useT();
  const { data: subjects = [] } = useTaxonomyList('subjects');
  const { data: curricula = [] } = useTaxonomyList('curricula');
  const { data: stages = [] } = useTaxonomyList('stages');

  const subjectLabel = subjects.find((s) => s.id === Number(data.subject_id))?.name_ar ?? '—';
  const curriculumLabels = curricula.filter((c) => data.curriculum_ids.includes(c.id)).map((c) => c.name_ar);
  const stageLabels = stages.filter((s) => data.stage_ids.includes(s.id)).map((s) => s.name_ar);
  const isTrial = !!data.is_trial;
  const gradeLabels = [...data.grades].sort((a, b) => a - b).map((g) => `${t('dashboard.addPackage.gradeOptionLabel')} ${g}`);

  return (
    <div className="mt-8 flex flex-col gap-6">
      {error && <ApiErrorList error={error} labelFor={packageErrorLabel} />}

      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card sm:grid-cols-3">
        <SummaryField
          label={t('dashboard.addPackage.review.typeLabel')}
          value={isTrial ? t('dashboard.addPackage.trial.reviewType') : SESSION_FORMAT_LABELS[data.session_format]}
        />
        <SummaryField label={t('dashboard.addPackage.review.subjectLabel')} value={isTrial ? '—' : subjectLabel} />
        <SummaryField
          label={t('dashboard.addPackage.review.sessionsCountLabel')}
          value={
            !isTrial && data.session_format === 'individual' && data.is_flexible
              ? t('dashboard.addPackage.flexible.reviewRange').replace('{min}', data.sessions_count).replace('{max}', data.max_sessions)
              : `${data.sessions_count} ${t('dashboard.addPackage.review.sessionsUnit')}`
          }
        />
      </div>

      {curriculumLabels.length > 0 && (
        <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
          <div className="text-sm text-ink-soft">{t('dashboard.addPackage.review.curriculumLabel')}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {curriculumLabels.map((label) => (
              <span key={label} className="rounded-pill bg-primary-light px-3 py-1 text-xs font-medium text-primary">
                {label}
              </span>
            ))}
          </div>
        </div>
      )}

      {stageLabels.length > 0 && (
        <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
          <div className="text-sm text-ink-soft">{t('dashboard.addPackage.review.stageLabel')}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {stageLabels.map((label) => (
              <span key={label} className="rounded-pill bg-primary-light px-3 py-1 text-xs font-medium text-primary">
                {label}
              </span>
            ))}
          </div>
        </div>
      )}

      {gradeLabels.length > 0 && (
        <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
          <div className="text-sm text-ink-soft">{t('dashboard.addPackage.review.gradeLabel')}</div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {gradeLabels.map((label) => (
              <span key={label} className="rounded-pill bg-primary-light px-3 py-1 text-xs font-medium text-primary">
                {label}
              </span>
            ))}
          </div>
        </div>
      )}

      {data.schedules.length > 0 && (
        <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
          <div className="text-center text-sm text-ink-soft">{t('dashboard.addPackage.review.scheduleLabel')}</div>
          <div className="mt-2 flex flex-col items-center gap-1">
            {data.schedules.map((s, i) =>
              data.session_format === 'individual' ? (
                <span key={i} className="text-sm font-semibold text-ink">
                  {WEEKDAY_LABELS[s.day_of_week]}
                  {s.start_time && (
                    <span dir="ltr" className="ms-2 text-ink-soft">
                      {s.type === 'range' && s.end_time ? `${s.start_time} – ${s.end_time}` : s.start_time}
                    </span>
                  )}
                </span>
              ) : (
                <span key={i} className="text-sm font-semibold text-ink" dir="ltr">
                  {s.date} — {s.start_time}
                </span>
              )
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[#F2F2F7] bg-white p-5 shadow-card">
        <SummaryField
          label={t('dashboard.addPackage.review.teacherPriceLabel')}
          value={isTrial ? t('dashboard.addPackage.trial.free') : `${data.teacher_price} د.إ`}
        />
      </div>

      <div className="flex w-full items-center justify-between">
        {readOnly ? (
          <button
            type="button"
            onClick={onClose}
            className="mr-auto rounded-xl border border-line px-8 py-3 text-sm font-medium text-ink-soft hover:bg-line/30"
          >
            {t('dashboard.teacherPackages.close')}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-line px-8 py-3 text-sm font-medium text-ink-soft hover:bg-line/30"
            >
              {t('dashboard.addPackage.back')}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={onSubmit}
              className="rounded-xl border-2 border-primary bg-primary px-8 py-3 text-sm font-medium text-white transition-opacity hover:bg-primary-hover disabled:opacity-50"
            >
              {isPending ? t('dashboard.addPackage.saving') : t('dashboard.addPackage.saveDraft')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
