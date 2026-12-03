import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** نصوص محتوى الصفحات الثابتة المُخصَّصة من الأدمن — index عامة بلا مصادقة، update للأدمن فقط */
export const pageContentService = {
  async getAll() {
    if (config.useMocks) {
      await mockDelay(150);
      return {};
    }
    const { data } = await client.get(endpoints.pageContent.index);
    return data.data;
  },

  async update(pageKey, content) {
    if (config.useMocks) {
      await mockDelay(250);
      return content;
    }
    const { data } = await client.put(endpoints.pageContent.update(pageKey), { content });
    return data.data;
  },
};
