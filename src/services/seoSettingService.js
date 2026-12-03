import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** نص السيو لكل صفحة — index عامة بلا مصادقة، update للأدمن فقط */
export const seoSettingService = {
  async getAll() {
    if (config.useMocks) {
      await mockDelay(150);
      return {};
    }
    const { data } = await client.get(endpoints.seo.index);
    return data.data;
  },

  async update(pageKey, payload) {
    if (config.useMocks) {
      await mockDelay(250);
      return { pageKey, ...payload };
    }
    const { data } = await client.put(endpoints.seo.update(pageKey), payload);
    return data.data;
  },

  /** رفع ملف Excel/CSV بعمود "keyword" — تُدمَج مع كلمات الصفحة الحالية بلا تكرار */
  async importKeywords(pageKey, file) {
    if (config.useMocks) {
      await mockDelay(500);
      return { added: 0, duplicates: 0, keywords: '' };
    }
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await client.post(endpoints.seo.importKeywords(pageKey), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return data.data;
  },
};
