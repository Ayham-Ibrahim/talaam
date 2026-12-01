import { useState } from 'react';
import { X } from 'lucide-react';
import { ApiErrorList, Skeleton } from '@/components/ui';
import { currentMonth, Field, INPUT_CLASS, inputToRate, RATE_INPUTS, rateToInput } from '@/components/dashboard/admin/employees/PayrollUi';
import { usePayrollRates } from '@/hooks/useEmployees';
import { useGenerateAllPayouts } from '@/hooks/useSupporterPayouts';
import { useT } from '@/hooks/useT';

/**
 * زر "توليد المستحقات" الموحّد (POST /finance/payouts/generate): كشوف المعلمين والمراكز والداعمين بغير
 * المصروف من الشهر المختار، ورواتب الموظفين لنفس الشهر بأسعار صرفه. يبدأ بشهر فلتر الصفحة إن حُدد. آمن التكرار — ضغطة ثانية
 * لا تُكرر ما صُرف. الأسعار تُعبأ بسعر الشهر أو آخر سعر محفوظ؛ المقفلة (دُفع راتب في الشهر) لا تُرسل.
 */
export function GeneratePayoutsModal({ initialMonth, onClose }) {
  const t = useT();
  const [month, setMonth] = useState(initialMonth && initialMonth <= currentMonth() ? initialMonth : currentMonth());
  const { data: ratesData, isLoading: ratesLoading } = usePayrollRates(month);
  const generate = useGenerateAllPayouts();
  const result = generate.data;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.adminPayouts.cancel')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">{t('dashboard.adminPayouts.generateModalTitle')}</h3>
          <span className="w-8" />
        </div>

        {result ? (
          <>
            <ul className="flex flex-col gap-2 rounded-btn bg-primary/10 px-4 py-3 text-right text-sm text-ink">
              <li>{t('dashboard.adminPayouts.generateResultTeachers').replace('{count}', result.teachers)}</li>
              <li>{t('dashboard.adminPayouts.generateResultSupporters').replace('{count}', result.supporters)}</li>
              <li>
                {t('dashboard.adminPayouts.generateResultEmployees')
                  .replace('{count}', result.employees)
                  .replace('{month}', result.month)}
              </li>
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-primary py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {t('dashboard.adminPayouts.close')}
            </button>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-right text-sm text-ink-soft">{t('dashboard.adminPayouts.generateHint')}</p>

            <Field label={t('dashboard.adminPayouts.payrollMonth')}>
              <input
                type="month"
                value={month}
                max={currentMonth()}
                onChange={(e) => {
                  setMonth(e.target.value);
                  generate.reset();
                }}
                className={INPUT_CLASS}
              />
            </Field>

            {ratesLoading ? (
              <Skeleton className="h-24 rounded-2xl" />
            ) : (
              // key: خانات الأسعار تُعاد تعبئتها من أسعار الشهر الجديد عند تغييره
              <RatesForm key={month} month={month} ratesData={ratesData} mutation={generate} onCancel={onClose} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function RatesForm({ month, ratesData, mutation, onCancel }) {
  const t = useT();
  const initialRates = ratesData?.rates;
  const locked = Boolean(ratesData?.locked);
  const isLocked = (currency) => locked && initialRates?.[currency]?.saved;

  const [values, setValues] = useState(() =>
    Object.fromEntries(RATE_INPUTS.map(({ currency, inverse }) => [currency, rateToInput(initialRates?.[currency]?.rate, inverse)])),
  );

  const rates = Object.fromEntries(
    RATE_INPUTS.filter(({ currency }) => !isLocked(currency))
      .map(({ currency, inverse }) => [currency, inputToRate(values[currency], inverse)])
      .filter(([, r]) => r),
  );

  // لا رواتب لشهر لم يبدأ (GeneratePayrollRequest) — مقارنة نصية صحيحة بصيغة YYYY-MM
  const canSubmit = Boolean(month) && month <= currentMonth() && !mutation.isPending;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) mutation.mutate({ month, rates });
      }}
    >
      {mutation.isError && (
        <ApiErrorList
          error={mutation.error}
          labelFor={(path) => {
            const currency = path.replace('rates.', '');
            return RATE_INPUTS.some((r) => r.currency === currency) ? t(`dashboard.payroll.rateLabels.${currency}`) : null;
          }}
        />
      )}

      <p className="text-right text-xs text-ink-soft">{t('dashboard.payroll.ratesHint')}</p>
      {locked && <p className="rounded-btn bg-[#FEF3E2] px-3 py-2 text-right text-sm text-[#B7791F]">{t('dashboard.payroll.ratesLocked')}</p>}

      {RATE_INPUTS.map(({ currency }) => (
        <Field key={currency} label={t(`dashboard.payroll.rateLabels.${currency}`)}>
          <div className="flex items-center gap-2" dir="ltr">
            <input
              type="number"
              min="0"
              step="any"
              value={values[currency]}
              disabled={isLocked(currency)}
              onChange={(e) => setValues((prev) => ({ ...prev, [currency]: e.target.value }))}
              className={`${INPUT_CLASS} disabled:bg-line/30 disabled:text-ink-soft`}
            />
            <span className="w-12 shrink-0 text-sm font-semibold text-ink-soft">{t(`dashboard.payroll.rateSuffix.${currency}`)}</span>
          </div>
          {initialRates?.[currency]?.rate && !initialRates[currency].saved && (
            <span className="text-xs text-ink-soft">{t('dashboard.payroll.ratesSuggested')}</span>
          )}
        </Field>
      ))}

      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-xl border border-line py-3 text-sm font-medium text-ink-soft hover:bg-line/30"
        >
          {t('dashboard.adminPayouts.cancel')}
        </button>
        <button
          type="submit"
          disabled={!canSubmit}
          className="flex-1 rounded-xl bg-primary py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {mutation.isPending ? t('dashboard.adminPayouts.generating') : t('dashboard.adminPayouts.confirmGenerate')}
        </button>
      </div>
    </form>
  );
}
