/**
 * الصفحات الثابتة القابلة لإدارة نصّ السيو الخاص بها من لوحة الأدمن — مصدر واحد
 * لمفتاحها (page_key بالباك) ومسارها وعنوانها، تستخدمه قائمة الأدمن ومحرّرها.
 * defaultTitle/defaultDescription نسخة طبق الأصل عن النص المبرمَج داخل كل صفحة
 * (راجع <Seo> بكل صفحة) — تُعرَض للأدمن كمرجع فقط، وأي تعديل هنا لا يغيّر فعلياً
 * ما تعرضه الصفحة إلا عبر حفظ override من شاشة الإدارة.
 */
export const SEO_PAGES = {
  home: {
    path: '/',
    titleKey: 'dashboard.adminSeo.pages.home',
    defaultTitle: 'TAALAM | منصة تعليمية تربطك بمعلمين ومراكز تدريب معتمدة',
    defaultDescription:
      'منصة TAALAM تربطك بمعلمين ومراكز تدريب معتمدة لجميع مراحل التعليم المدرسي والجامعي والدورات التدريبية، مع تقارير أداء دورية وتقييمات موثوقة من الطلاب.',
  },
  about: {
    path: '/about',
    titleKey: 'dashboard.adminSeo.pages.about',
    defaultTitle: 'من نحن | TAALAM',
    defaultDescription:
      'تعلّم ليست وسيطاً عادياً بين طالب ومعلم — توثيق فعلي لكل معلم، وحجز لا يتأكد إلا بموافقته شخصياً. تعرّف على ما يميزنا فعلياً عن أي منصة أخرى.',
  },
  'how-it-works': {
    path: '/how-it-works',
    titleKey: 'dashboard.adminSeo.pages.howItWorks',
    defaultTitle: 'كيف تعمل المنصة | TAALAM',
    defaultDescription:
      'خطوات بسيطة لحجز درسك الخصوصي على TAALAM: ابحث عن معلمك، اختر الباقة المناسبة، واحجز حصتك أونلاين بسهولة وأمان.',
  },
  contact: {
    path: '/contact',
    titleKey: 'dashboard.adminSeo.pages.contact',
    defaultTitle: 'تواصل معنا | TAALAM',
    defaultDescription:
      'تواصل مع فريق TAALAM عبر الهاتف أو واتساب أو البريد الإلكتروني لأي استفسار حول الدروس الخصوصية أو الحجز أو الشكاوى.',
  },
  search: {
    path: '/search',
    titleKey: 'dashboard.adminSeo.pages.search',
    defaultTitle: null,
    defaultDescription: null,
  },
};

export const SEO_PAGE_KEYS = Object.keys(SEO_PAGES);
