import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ApiErrorList, Skeleton } from '@/components/ui';
import { useDeleteExpense, useExpenses, useSaveExpense } from '@/hooks/useExpenses';
import { formatPrice } from '@/lib/formatters';
import { useT } from '@/hooks/useT';

/** نفس فئات Expense::CATEGORIES بالباك وبترتيبها */
export const EXPENSE_CATEGORIES = ['marketing', 'tech', 'payment_fees', 'government', 'other'];

const inputClass =
  'w-full rounded-btn border border-line bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

const FIELD_LABELS = { spent_on: 'تاريخ الصرف', category: 'الفئة', amount: 'المبلغ', note: 'الملاحظة' };

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = () => ({ spentOn: today(), category: 'marketing', amount: '', note: '' });

/**
 * مصاريف المنصة (بالدرهم) لفترة التقرير المعروضة — إضافة وتعديل وحذف وفلترة بالفئة. كل بند يُطرح
 * من صافي أرباح المنصة في شهر تاريخ صرفه، فيُحدَّث التقرير تلقائياً بعد أي تعديل.
 */
export function ExpensesSection({ from, to }) {
  const t = useT();
  const k = (key) => t(`dashboard.platformNetProfit.expensesSection.${key}`);
  const categoryLabel = (category) => t(`dashboard.platformNetProfit.expenseCategories.${category}`);
  const [categoryFilter, setCategoryFilter] = useState('');
  const { data, isLoading } = useExpenses({ from, to, category: categoryFilter });
  const save = useSaveExpense();
  const remove = useDeleteExpense();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const expenses = data?.data ?? [];
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const canSubmit = form.spentOn && form.category && Number(form.amount) > 0;

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    save.reset();
  };

  const startEdit = (expense) => {
    setEditingId(expense.id);
    setForm({ spentOn: expense.spentOn, category: expense.category, amount: String(expense.amount), note: expense.note ?? '' });
    save.reset();
  };

  const handleDelete = (expense) => {
    if (!window.confirm(k('confirmDelete'))) return;
    remove.mutate(expense.id, { onSuccess: () => editingId === expense.id && resetForm() });
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="text-right">
          <h2 className="text-base font-bold text-ink">{k('title')}</h2>
          <p className="mt-0.5 text-xs text-ink-soft">{k('hint')}</p>
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={`${inputClass} w-auto`}>
          <option value="">{k('allCategories')}</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(c)}
            </option>
          ))}
        </select>
      </div>

      <form
        className="grid grid-cols-1 items-end gap-3 rounded-2xl bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          save.mutate({ id: editingId, form }, { onSuccess: resetForm });
        }}
      >
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('spentOn')}</span>
          <input type="date" required value={form.spentOn} onChange={set('spentOn')} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('category')}</span>
          <select required value={form.category} onChange={set('category')} className={inputClass}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('amount')}</span>
          <input type="number" required min="0.01" step="0.01" value={form.amount} onChange={set('amount')} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-right">
          <span className="text-sm font-semibold text-ink">{k('note')}</span>
          <input
            type="text"
            maxLength={255}
            value={form.note}
            onChange={set('note')}
            placeholder={k('notePlaceholder')}
            className={inputClass}
          />
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={!canSubmit || save.isPending}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {editingId ? <Pencil size={16} /> : <Plus size={16} />}
            {editingId ? k('update') : k('add')}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center rounded-xl border border-line px-3 py-2.5 text-ink-soft hover:bg-line/30"
              aria-label={k('cancel')}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <ApiErrorList error={save.error || remove.error} labelFor={(path) => FIELD_LABELS[path]} className="sm:col-span-2 lg:col-span-5" />
      </form>

      {isLoading ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full text-sm" style={{ minWidth: 700 }}>
            <thead>
              <tr className="border-b border-line text-right">
                {['spentOn', 'category', 'amount', 'note', 'createdBy'].map((col) => (
                  <th key={col} className="whitespace-nowrap px-4 py-3 font-bold text-ink">
                    {k(col)}
                  </th>
                ))}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-ink-soft">
                    {k('empty')}
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className={editingId === expense.id ? 'bg-primary/5' : ''}>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">{expense.spentOn}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">{categoryLabel(expense.category)}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-red-600">{formatPrice(expense.amount)}</td>
                    <td className="px-4 py-3 text-ink-soft">{expense.note || '—'}</td>
                    <td className="px-4 py-3 text-ink-soft">{expense.createdBy || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(expense)}
                          className="rounded-lg p-1.5 text-ink-soft hover:bg-line/40 hover:text-primary"
                          aria-label={k('edit')}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          disabled={remove.isPending}
                          onClick={() => handleDelete(expense)}
                          className="rounded-lg p-1.5 text-ink-soft hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          aria-label={k('delete')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {expenses.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-line font-bold text-ink">
                  <td className="px-4 py-3" colSpan={2}>
                    {k('total')}
                  </td>
                  <td className="px-4 py-3 text-red-600">{formatPrice(data?.summary?.total ?? 0)}</td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}
