import { Helmet } from 'react-helmet-async';
import { absoluteUrl } from '@/lib/seo';
import { useSeoSettings } from '@/hooks/useMeta';

// لا توجد صورة مشاركة مُصمَّمة خصيصاً (1200×630) بعد — الشعار الحالي هو
// البديل المتاح الوحيد فعلياً إلى أن تُضاف صورة og-default.png حقيقية بالمقاس
// الصحيح (راجع ملف التوثيق النهائي لتفاصيل هذا القيد).
const DEFAULT_OG_IMAGE = '/logo.png';

/**
 * عنصر SEO قابل لإعادة الاستخدام لكل صفحة عامة — عنوان/وصف/canonical/OG/
 * Twitter، وأي عدد من كائنات JSON-LD (jsonLd: object أو array منها معاً).
 * title/description دائماً من بيانات حقيقية تُمرَّر من الصفحة نفسها، لا نص
 * عام مكرر — كل صفحة لازم توصف محتواها الفعلي بالضبط.
 *
 * pageKey اختياري: إن مرّرته، تُطبَّق فوق title/description/image/noindex أي
 * قيم أدخلها الأدمن لهذه الصفحة من لوحة إدارة السيو (راجع lib/seoPages
 * وSeoSettingController بالباك) — وإلا تبقى القيم الممرَّرة من الصفحة كما هي.
 */
export function Seo({ title, description, path, image, type = 'website', noindex = false, jsonLd, pageKey }) {
  const { data: seoSettings } = useSeoSettings();
  const override = pageKey ? seoSettings?.[pageKey] : null;

  const finalTitle = override?.title || title;
  const finalDescription = override?.description || description;
  const finalImage = override?.ogImage || image;
  const finalNoindex = override?.noindex ?? noindex;
  // بلا فائدة فعلية على ترتيب Google (تجاهلته رسمياً منذ 2009) — موجود فقط
  // لأنه أُدخل من لوحة إدارة السيو، ولا مصدر افتراضي له داخل أي صفحة.
  const keywords = override?.keywords;

  const url = path ? absoluteUrl(path) : undefined;
  const ogImage = finalImage ? (finalImage.startsWith('http') ? finalImage : absoluteUrl(finalImage)) : absoluteUrl(DEFAULT_OG_IMAGE);
  const ldItems = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      {finalTitle && <title>{finalTitle}</title>}
      {finalTitle && <meta property="og:title" content={finalTitle} />}
      {finalTitle && <meta name="twitter:title" content={finalTitle} />}

      {finalDescription && <meta name="description" content={finalDescription} />}
      {finalDescription && <meta property="og:description" content={finalDescription} />}
      {finalDescription && <meta name="twitter:description" content={finalDescription} />}

      {keywords && <meta name="keywords" content={keywords} />}

      {url && <link rel="canonical" href={url} />}
      {url && <meta property="og:url" content={url} />}

      <meta property="og:type" content={type} />
      <meta property="og:image" content={ogImage} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:card" content="summary_large_image" />

      <meta name="robots" content={finalNoindex ? 'noindex, nofollow' : 'index, follow'} />

      {ldItems.map((item, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(item)}
        </script>
      ))}
    </Helmet>
  );
}
