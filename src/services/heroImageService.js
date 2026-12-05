import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** صور الهيرو العائمة (تجربة محلية) — index عامة بلا مصادقة، باقي العمليات للأدمن فقط */
export const heroImageService = {
  async getAll() {
    if (config.useMocks) {
      await mockDelay(150);
      return [];
    }
    const { data } = await client.get(endpoints.heroImages.index);
    return data.data;
  },

  async upload(file) {
    if (config.useMocks) {
      await mockDelay(300);
      return { id: Math.floor(Math.random() * 100000), path: URL.createObjectURL(file), sort_order: 0 };
    }
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await client.post(endpoints.heroImages.create, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  async remove(id) {
    if (config.useMocks) {
      await mockDelay(200);
      return null;
    }
    const { data } = await client.delete(endpoints.heroImages.delete(id));
    return data.data;
  },

  async reorder(id, direction) {
    if (config.useMocks) {
      await mockDelay(200);
      return [];
    }
    const { data } = await client.post(endpoints.heroImages.reorder(id), { direction });
    return data.data;
  },
};
