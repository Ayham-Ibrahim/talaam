import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** تقييمات مميزة يختارها الأدمن لقسم "ماذا يقول طلابنا" بالرئيسية — index عامة بلا مصادقة، باقي العمليات للأدمن فقط */
export const featuredReviewService = {
  async getAll() {
    if (config.useMocks) {
      await mockDelay(150);
      return [];
    }
    const { data } = await client.get(endpoints.featuredReviews.index);
    return data.data;
  },

  async add(reviewId) {
    if (config.useMocks) {
      await mockDelay(200);
      return { id: Math.floor(Math.random() * 100000), reviewId };
    }
    const { data } = await client.post(endpoints.featuredReviews.create, { review_id: reviewId });
    return data.data;
  },

  async remove(id) {
    if (config.useMocks) {
      await mockDelay(200);
      return null;
    }
    const { data } = await client.delete(endpoints.featuredReviews.delete(id));
    return data.data;
  },

  async reorder(id, direction) {
    if (config.useMocks) {
      await mockDelay(200);
      return [];
    }
    const { data } = await client.post(endpoints.featuredReviews.reorder(id), { direction });
    return data.data;
  },
};
