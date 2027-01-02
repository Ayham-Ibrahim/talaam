import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

const toPayload = ({ spentOn, category, amount, note }) => ({
  spent_on: spentOn,
  category,
  amount,
  note: note || null,
});

/** مصاريف المنصة (بالدرهم) — كل بند يُطرح من صافي أرباح المنصة في شهر تاريخ صرفه */
export const expensesService = {
  async getExpenses({ from, to, category, page } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], summary: { total: 0, currency: 'AED' }, meta: null };
    }
    const { data } = await client.get(endpoints.expenses.list, {
      params: { from: from || undefined, to: to || undefined, category: category || undefined, page, per_page: 100 },
    });
    return { data: data.data, summary: data.additional_data, meta: data.meta };
  },

  async createExpense(form) {
    const { data } = await client.post(endpoints.expenses.list, toPayload(form));
    return data.data;
  },

  async updateExpense(id, form) {
    const { data } = await client.put(endpoints.expenses.detail(id), toPayload(form));
    return data.data;
  },

  async deleteExpense(id) {
    await client.delete(endpoints.expenses.detail(id));
  },
};
