import { config } from '@/config/env';
import { teacherProfilePath } from '@/lib/teacherPath';

/** يبني رابطاً مطلقاً كاملاً من مسار نسبي، باستخدام نطاق المنصة النهائي (config.siteUrl) */
export function absoluteUrl(path = '/') {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${config.siteUrl}${clean}`;
}

// احتياط قبل اكتمال جلب إعدادات التواصل (contact_email/contact_address) أو عند فشل
// الطلب — المصدر الحقيقي الوحيد لهما هو إعدادات الأدمن، لا قيم ثابتة بالكود.
const CONTACT_FALLBACK = { email: 'taalam@t3allem.com', address: 'Sharjah Freezone' };

/**
 * EducationalOrganization — بيانات المنصة نفسها، حقيقية بالكامل (فوتر الموقع
 * + صفحة تواصل معنا). البريد والعنوان يأتيان من إعدادات الأدمن (contact_email/
 * contact_address عبر useContactInfo) — `contact` هنا هو ما جلبه DefaultSeo.jsx،
 * ويقع افتراضياً على CONTACT_FALLBACK قبل اكتمال الجلب.
 */
export function organizationJsonLd(contact = {}) {
  const email = contact.email || CONTACT_FALLBACK.email;
  const address = contact.address || CONTACT_FALLBACK.address;

  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: 'TAALAM',
    alternateName: 'تعلّم',
    legalName: 'Taalam FZE',
    url: config.siteUrl,
    logo: absoluteUrl('/logo.png'),
    image: absoluteUrl('/logo.png'),
    telephone: '+971505374076',
    email,
    // نص حر بدل PostalAddress مُجزَّأ عمداً: العنوان حقل واحد قابل للتعديل من
    // لوحة الأدمن، وschema.org يقبل Organization.address كنص مباشرة.
    address,
    areaServed: {
      '@type': 'Country',
      name: 'United Arab Emirates',
    },
    // قناتان منفصلتان (اتصال/واتساب) لكل منهما رقمها — نفس التمييز الظاهر بالفوتر حرفياً
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: '+971505374076',
        contactType: 'customer service',
        areaServed: 'AE',
        availableLanguage: ['Arabic', 'English'],
      },
      {
        '@type': 'ContactPoint',
        telephone: '+971529426077',
        contactType: 'customer service',
        contactOption: 'TollFree',
        url: 'https://wa.me/971529426077',
        areaServed: 'AE',
        availableLanguage: ['Arabic', 'English'],
      },
    ],
    // كل روابط التواصل الاجتماعي الحقيقية بالفوتر + رابطا واتساب (كل رقم لحاله) + رابط الموقع نفسه
    sameAs: [
      'https://facebook.com/Taalam.Fze',
      'https://instagram.com/Taalam.Fze',
      'https://www.tiktok.com/@t3allem.edu',
      'https://www.youtube.com/@TaalamFze',
      'https://wa.me/971529426077',
      'https://api.whatsapp.com/send?phone=971505374076',
      config.siteUrl,
    ],
  };
}

/** WebSite — يفعّل صندوق بحث Google داخل نتائج البحث (Sitelinks Search Box) إن قبِلته Google لاحقاً */
export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'TAALAM',
    url: config.siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${absoluteUrl('/search')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

/** BreadcrumbList عام — items: [{ name, path }] بالترتيب من الجذر */
export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * Course + AggregateRating لملف معلم عام، والمعلم نفسه Person داخل instructor —
 * Google لا يقبل aggregateRating على Person (خطأ parent_node في اختبار النتائج
 * المنسّقة). كل حقل هنا من بيانات حقيقية (mapPublicProfile/PublicTeacherResource)،
 * لا رقم هاتف إطلاقاً عمداً (راجع التوثيق: الهاتف محجوب عن كل سطح عام بالتصميم
 * في الفرونت والباك معاً).
 */
export function teacherJsonLd(teacher) {
  const url = absoluteUrl(teacherProfilePath(teacher));
  const organization = {
    '@type': 'EducationalOrganization',
    name: 'TAALAM',
    url: config.siteUrl,
  };

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: `دروس خصوصية مع ${teacher.name}`,
    url,
    image: teacher.avatar || undefined,
    description: teacher.bio || `دروس خصوصية مع ${teacher.name} على منصة TAALAM`,
    inLanguage: (teacher.languages ?? []).map((l) => l.code).filter(Boolean),
    about: [...(teacher.subjects ?? []), ...(teacher.curricula ?? [])].filter(Boolean),
    provider: organization,
    instructor: {
      '@type': 'Person',
      name: teacher.name,
      url,
      image: teacher.avatar || undefined,
      jobTitle: teacher.typeLabel || 'معلم',
      worksFor: organization,
      knowsLanguage: (teacher.languages ?? []).map((l) => l.label).filter(Boolean),
      knowsAbout: [...(teacher.subjects ?? []), ...(teacher.curricula ?? [])].filter(Boolean),
      address: teacher.city
        ? { '@type': 'PostalAddress', addressLocality: teacher.city, addressCountry: 'AE' }
        : undefined,
    },
  };

  if (teacher.reviewsCount > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: teacher.rating,
      reviewCount: teacher.reviewsCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  // يحذف المفاتيح undefined كي لا تظهر "null"/"undefined" حرفياً بالـ JSON-LD المنشور
  return JSON.parse(JSON.stringify(data));
}

/** FAQPage — من الأسئلة الشائعة الحقيقية التي يديرها المعلم (أو الأدمن نيابةً عنه) بنفسه */
export function faqJsonLd(faqs) {
  if (!faqs?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs
      .filter((f) => f.question && f.answer)
      .map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
  };
}

/** ItemList — نتائج صفحة البحث، لكل معلم رابطه الحقيقي وترتيبه بالنتيجة */
export function teacherListJsonLd(teachers) {
  if (!teachers?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: teachers.map((teacher, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absoluteUrl(teacherProfilePath(teacher)),
      name: teacher.name,
    })),
  };
}
