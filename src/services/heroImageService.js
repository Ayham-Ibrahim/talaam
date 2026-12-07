import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/**
 * مشتركة بين upload()/update() — الملف اختياري (update بدون صورة جديدة).
 * الشارة/العنوان/الوصف المخصصة متاحة لكل الأنماط (لا حملة العدّ التنازلي فقط).
 * backgroundFile خلفية ثانية اختيارية — حالياً نمط "عرض خاص" فقط (file صورة
 * الباقة بالثمبنيل، backgroundFile لوحة الخلفية كاملة خلف البطاقة).
 */
function buildHeroWidgetFormData(
  file,
  { type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor } = {},
) {
  const formData = new FormData();
  if (file) formData.append('image', file);
  if (backgroundFile) formData.append('background_image', backgroundFile);
  if (type) formData.append('type', type);
  if (packageId) formData.append('package_id', packageId);
  if (badgeText) formData.append('badge_text', badgeText);
  if (heading) formData.append('heading', heading);
  if (subtitle) formData.append('subtitle', subtitle);
  if (campaign) {
    if (campaign.discountPercent) formData.append('discount_percent', campaign.discountPercent);
    if (campaign.endsAt) formData.append('ends_at', campaign.endsAt);
    if (campaign.ctaLink) formData.append('cta_link', campaign.ctaLink);
  }
  if (subjectCount) formData.append('subject_count', subjectCount);
  // سعر قديم وهمي (نمط "عرض خاص") — يُعرض مشطوباً فوق سعر الباقة الحقيقي
  if (oldPrice) formData.append('old_price', oldPrice);
  // لون خلفية الوسم/الزر — متاحان لكل الأنماط، فاضي = اللون الافتراضي بالفرونت
  if (tagColor) formData.append('tag_color', tagColor);
  if (buttonColor) formData.append('button_color', buttonColor);
  // أزرار CTA لنمط "صورة عادية" — ترميز bracket-notation كي يحوّلها Laravel لمصفوفة
  (ctas ?? []).forEach((cta, i) => {
    if (cta?.label) formData.append(`ctas[${i}][label]`, cta.label);
    if (cta?.link) formData.append(`ctas[${i}][link]`, cta.link);
    if (cta?.color) formData.append(`ctas[${i}][color]`, cta.color);
  });
  return formData;
}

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

  async upload(file, { type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        id: Math.floor(Math.random() * 100000),
        path: URL.createObjectURL(file),
        type: type || 'photo',
        sort_order: 0,
        package: null,
        campaign: null,
        subjectCount: null,
        ctas: [],
      };
    }
    const formData = buildHeroWidgetFormData(file, {
      type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor,
    });
    const { data } = await client.post(endpoints.heroImages.create, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  },

  /** كل صورة (الباقة/الخلفية) اختيارية هون — بدون ملف جديد لها تبقى كما هي بالباك */
  async update(id, file, { type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { id, type: type || 'photo', package: null, campaign: null, subjectCount: null, ctas: [] };
    }
    const formData = buildHeroWidgetFormData(file, {
      type, packageId, badgeText, heading, subtitle, campaign, subjectCount, backgroundFile, ctas, oldPrice, tagColor, buttonColor,
    });
    const { data } = await client.post(endpoints.heroImages.update(id), formData, {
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
