/**
 * الصفحات الثابتة القابلة لإدارة نصّ السيو الخاص بها من لوحة الأدمن — مصدر واحد
 * لمفتاحها (page_key بالباك) ومسارها وعنوانها، تستخدمه قائمة الأدمن ومحرّرها.
 * defaultTitle/defaultDescription نسخة طبق الأصل عن النص المبرمَج داخل كل صفحة
 * (راجع <Seo> بكل صفحة) — تُعرَض للأدمن كمرجع فقط، وأي تعديل هنا لا يغيّر فعلياً
 * ما تعرضه الصفحة إلا عبر حفظ override من شاشة الإدارة.
 *
 * h1/firstParagraph: العنوان الرئيسي (H1) والفقرة الأولى الحقيقيان المعروضان
 * فعلياً أعلى كل صفحة (راجع مكوّن الصفحة نفسه) — يُستخدَمان فقط لفحص توافق
 * عنوان/وصف السيو مع محتوى الصفحة الفعلي (راجع lib/seoValidation.js)، لا
 * علاقة لهما بالقيم المحفوظة. null حيث لا يوجد H1 ثابت (مثل نتائج البحث).
 */
export const SEO_PAGES = {
  home: {
    path: '/',
    titleKey: 'dashboard.adminSeo.pages.home',
    defaultTitle: 'TAALAM | منصة تعليمية تربطك بمعلمين ومراكز تدريب معتمدة',
    defaultDescription:
      'منصة TAALAM تربطك بمعلمين ومراكز تدريب معتمدة لجميع مراحل التعليم المدرسي والجامعي والدورات التدريبية، مع تقارير أداء دورية وتقييمات موثوقة من الطلاب.',
    h1: 'تعلم من افضل المعلمين وحقق أهدافك التعليمية',
    firstParagraph: 'اكتشف معلمين معتمدين وخبراء في مختلف المجالات التعليمية، واحجز جلساتك بسهولة ومرونة',
  },
  about: {
    path: '/about',
    titleKey: 'dashboard.adminSeo.pages.about',
    defaultTitle: 'من نحن | TAALAM',
    defaultDescription:
      'تعلّم ليست وسيطاً عادياً بين طالب ومعلم — توثيق فعلي لكل معلم، وحجز لا يتأكد إلا بموافقته شخصياً. تعرّف على ما يميزنا فعلياً عن أي منصة أخرى.',
    h1: 'من نحن',
    firstParagraph:
      'تعلّم ليست مجرد حلقة وصل بين طالب ومعلم تنتهي عند لحظة الحجز بل منظومة مصمَّمة لحمايتك في كل خطوة، من اختيار معلمك إلى آخر جلسة تحضرها',
  },
  'how-it-works': {
    path: '/how-it-works',
    titleKey: 'dashboard.adminSeo.pages.howItWorks',
    defaultTitle: 'كيف تعمل المنصة | TAALAM',
    defaultDescription:
      'خطوات بسيطة لحجز درسك الخصوصي على TAALAM: ابحث عن معلمك، اختر الباقة المناسبة، واحجز حصتك أونلاين بسهولة وأمان.',
    h1: 'كيف تعمل المنصة',
    firstParagraph: 'دليلك الكامل خطوة بخطوة، سواء كنت معلماً أو طالباً',
  },
  contact: {
    path: '/contact',
    titleKey: 'dashboard.adminSeo.pages.contact',
    defaultTitle: 'تواصل معنا | TAALAM',
    defaultDescription:
      'تواصل مع فريق TAALAM عبر الهاتف أو واتساب أو البريد الإلكتروني لأي استفسار حول الدروس الخصوصية أو الحجز أو الشكاوى.',
    h1: 'تواصل معنا',
    firstParagraph: 'فريقنا جاهز للاجابة على استفساراتك ومساعدتك في أي وقت لضمان افضل تجربة تعليمية ممكنة',
  },
  search: {
    path: '/search',
    titleKey: 'dashboard.adminSeo.pages.search',
    // العنوان/الوصف الفعليان ديناميكيان (يعتمدان على نص البحث q) — راجع
    // SearchPage.jsx؛ هذا الـoverride يطبَّق فوقهما بصرف النظر عن القيمة الديناميكية
    defaultTitle: null,
    defaultDescription: null,
    h1: 'اعثر على المعلم المناسب لك',
    firstParagraph: 'تعلم من افضل المعلمين المعتمدين وحقق اهدافك التعليمية',
  },
  'teaching-school': {
    path: '/teaching/school',
    titleKey: 'dashboard.adminSeo.pages.teachingSchool',
    defaultTitle: 'دروس خصوصي مدرسية أونلاين في الإمارات | TAALAM',
    defaultDescription:
      'احجز درساً خصوصياً مدرسياً أونلاين مع معلمين معتمدين في المناهج البريطانية والأمريكية والإماراتية، لكل المراحل من الأول حتى الثاني عشر، بأي إمارة.',
    h1: 'التعليم المدرسي',
    firstParagraph: 'دروس خصوصية لجميع المراحل الدراسية مع معلمين معتمدين لمساعدة أبنائك على التفوق في كل مادة بمختلف المناهج.',
  },
  'teaching-university': {
    path: '/teaching/university',
    titleKey: 'dashboard.adminSeo.pages.teachingUniversity',
    defaultTitle: 'مدرس جامعي خصوصي أونلاين في الإمارات | TAALAM',
    defaultDescription:
      'دروس خصوصية جامعية أونلاين في جميع التخصصات، مع مدرّسين وخبراء أكاديميين معتمدين، حجز فوري ومتابعة أداء دورية.',
    h1: 'التعليم الجامعي',
    firstParagraph: 'جلسات تعليمية متخصصة لمختلف التخصصات الجامعية بإشراف نخبة من الأكاديميين والخبراء.',
  },
  'teaching-training': {
    path: '/teaching/training',
    titleKey: 'dashboard.adminSeo.pages.teachingTraining',
    defaultTitle: 'دورات تدريبية معتمدة أونلاين في الإمارات | TAALAM',
    defaultDescription:
      'تصفّح دورات تدريبية من مراكز معتمدة في الإمارات، بشهادات موثوقة ومدربين محترفين في مجالات متنوعة.',
    h1: 'الدورات التدريبية',
    firstParagraph: 'طوّر مهاراتك المهنية والتقنية من خلال دورات تدريبية بإشراف نخبة من الخبراء والمختصين.',
  },
};

export const SEO_PAGE_KEYS = Object.keys(SEO_PAGES);
