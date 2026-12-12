import { client } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { withTeacherType } from '@/services/authService';

/**
 * حسابات الإخوة (SiblingController في الباك اند) — بلا فرع محاكاة، مبنية مباشرة
 * ضد الباك الحقيقي فقط (نفس اختيار registerStudent).
 */
export const siblingService = {
  /** كل حسابات العائلة: الأساسي أولاً ثم الإخوة، مع is_current للحساب المفتوح حالياً */
  async family() {
    const { data } = await client.get(endpoints.siblings.list);
    return (data.data ?? []).map(withTeacherType);
  },

  async add(payload) {
    const { data } = await client.post(endpoints.siblings.create, payload);
    return withTeacherType(data.data);
  },

  /** الأساسي يضع كلمة مرور جديدة لأخ — جلسات الأخ القائمة تُبطَل في الباك اند */
  async updatePassword(userId, password) {
    await client.put(endpoints.siblings.password(userId), { password, password_confirmation: password });
  },

  /**
   * يرجع { user, token } — التوكن السابق يُبطَل في الباك اند فيجب استبداله فوراً.
   * token: توكن لم يُخزَّن بعد (اختيار الحساب بعد الدخول بالهاتف) — وإلا يُرسل التوكن المخزَّن.
   */
  async switchTo(userId, token = null) {
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    const { data } = await client.post(endpoints.siblings.switch(userId), null, { headers });
    return { ...data.data, user: withTeacherType(data.data.user) };
  },
};
