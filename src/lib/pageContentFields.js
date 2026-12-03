/**
 * الحقول النصية القابلة للتعديل من لوحة الأدمن لكل صفحة ثابتة — مجموعات مطابقة
 * لأقسام الصفحة الفعلية بالضبط. defaultValue نسخة طبق الأصل عن نص i18n الحالي
 * (ar.json) — تُعرَض للأدمن كمرجع/placeholder فقط. المفتاح (key) هو نفسه
 * المفتاح المخزَّن بـ page_contents.content بالباك.
 *
 * هذا متعمَّد: نصوص فقط (لا صور، لا عدد عناصر، لا ترتيب) — يحافظ على سلامة
 * التصميم دائماً. ترك أي حقل فارغاً بالداشبورد يُبقي النص الافتراضي كما هو.
 */
export const PAGE_CONTENT_FIELDS = {
  home: [
    {
      group: 'hero',
      groupLabel: 'القسم الرئيسي (Hero)',
      fields: [
        { key: 'hero.badge', label: 'شارة أعلى العنوان', defaultValue: 'منصة تعليمية موثّقة' },
        { key: 'hero.title1', label: 'السطر الأول من العنوان', defaultValue: 'تعلم من افضل المعلمين' },
        { key: 'hero.title2', label: 'السطر الثاني من العنوان', defaultValue: 'وحقق أهدافك التعليمية' },
        {
          key: 'hero.subtitle',
          label: 'الوصف الفرعي',
          defaultValue: 'اكتشف معلمين معتمدين وخبراء في مختلف المجالات التعليمية، واحجز جلساتك بسهولة ومرونة وتعلم من أفضل المعلمين',
          multiline: true,
        },
      ],
    },
    {
      group: 'educationTypes',
      groupLabel: 'قسم "أنواع التعليم"',
      fields: [
        { key: 'educationTypes.title', label: 'عنوان القسم', defaultValue: 'أنواع التعليم في المنصة' },
        { key: 'educationTypes.subtitle', label: 'وصف القسم', defaultValue: 'نوفر خيارات تعليمية متنوعة تناسب مختلف المراحل الدراسية والمهارات الأخرى' },
        { key: 'educationTypes.school.title', label: 'بطاقة "التعليم المدرسي" — العنوان', defaultValue: 'التعليم المدرسي' },
        { key: 'educationTypes.school.desc', label: 'بطاقة "التعليم المدرسي" — الوصف', defaultValue: 'دروس خصوصية لجميع المراحل الدراسية مع معلمين معتمدين لمساعدتهم على التفوق', multiline: true },
        { key: 'educationTypes.university.title', label: 'بطاقة "التعليم الجامعي" — العنوان', defaultValue: 'التعليم الجامعي' },
        { key: 'educationTypes.university.desc', label: 'بطاقة "التعليم الجامعي" — الوصف', defaultValue: 'جلسات تعليمية متخصصة لمختلف التخصصات الجامعية بإشراف نخبة من الأكاديميين والخبراء', multiline: true },
        { key: 'educationTypes.courses.title', label: 'بطاقة "الدورات التدريبية" — العنوان', defaultValue: 'الدورات التدريبية' },
        { key: 'educationTypes.courses.desc', label: 'بطاقة "الدورات التدريبية" — الوصف', defaultValue: 'طوّر مهاراتك المهنية والتقنية من خلال دورات تدريبية بإشراف نخبة من الخبراء والمختصين', multiline: true },
      ],
    },
    {
      group: 'whyChooseUs',
      groupLabel: 'قسم "لماذا تختارنا"',
      fields: [
        { key: 'whyChooseUs.title', label: 'عنوان القسم', defaultValue: 'لماذا تختار تعلّم؟' },
        { key: 'whyChooseUs.subtitle', label: 'وصف القسم', defaultValue: 'نختار الجودة في كل خطوة؛ من اعتماد المعلمين ومراكز التدريب، إلى متابعة تقدم الطلاب وقياس نتائجهم، لنقدم تجربة تعليمية موثوقة تستحق ثقتك.', multiline: true },
        { key: 'whyChooseUs.certified.title', label: 'بطاقة "معلمون معتمدون" — العنوان', defaultValue: 'معلمون ومراكز تدريب معتمدة' },
        { key: 'whyChooseUs.certified.desc', label: 'بطاقة "معلمون معتمدون" — الوصف', defaultValue: 'نعتمد المعلمين ومراكز التدريب وفق معايير دقيقة لضمان الكفاءة، الاحترافية، وجودة المحتوى التعليمي.', multiline: true },
        { key: 'whyChooseUs.quality.title', label: 'بطاقة "ضمان الجودة" — العنوان', defaultValue: 'ضمان جودة مستمر' },
        { key: 'whyChooseUs.quality.desc', label: 'بطاقة "ضمان الجودة" — الوصف', defaultValue: 'يتابع فريق الجودة الحصص والأداء بشكل دوري لضمان الالتزام بأعلى المعايير التعليمية وتحسين التجربة باستمرار.', multiline: true },
        { key: 'whyChooseUs.support.title', label: 'بطاقة "الدعم الأكاديمي" — العنوان', defaultValue: 'دعم أكاديمي لجميع المراحل والتخصصات' },
        { key: 'whyChooseUs.support.desc', label: 'بطاقة "الدعم الأكاديمي" — الوصف', defaultValue: 'نوفر دعمًا تعليميًا لطلاب المدارس والجامعات في جميع المراحل الدراسية والتخصصات، من خلال نخبة من المعلمين والأكاديميين المتخصصين.', multiline: true },
        { key: 'whyChooseUs.reports.title', label: 'بطاقة "تقارير الأداء" — العنوان', defaultValue: 'تقارير الأداء وخطط التطوير' },
        { key: 'whyChooseUs.reports.desc', label: 'بطاقة "تقارير الأداء" — الوصف', defaultValue: 'نتابع تقدم الطلاب من خلال تقارير دورية، مع إعداد خطة تطوير شهرية، ونقدم تقريرًا ختاميًا يوضح مستوى الإنجاز والتوصيات للمرحلة التالية.', multiline: true },
        { key: 'whyChooseUs.network.title', label: 'بطاقة "شبكة مراكز التدريب" — العنوان', defaultValue: 'شبكة من مراكز التدريب الموثوقة' },
        { key: 'whyChooseUs.network.desc', label: 'بطاقة "شبكة مراكز التدريب" — الوصف', defaultValue: 'نتعاون مع مراكز تدريب معتمدة لتقديم برامج ودورات احترافية وفق أعلى معايير الجودة.', multiline: true },
        { key: 'whyChooseUs.reviews.title', label: 'بطاقة "تقييمات موثوقة" — العنوان', defaultValue: 'تقييمات موثوقة وتحسين مستمر' },
        { key: 'whyChooseUs.reviews.desc', label: 'بطاقة "تقييمات موثوقة" — الوصف', defaultValue: 'نعتمد على تقييمات الطلاب وأولياء الأمور، إلى جانب مراجعات فريق الجودة، لضمان التطوير المستمر والحفاظ على أعلى مستويات الجودة.', multiline: true },
      ],
    },
    {
      group: 'cta',
      groupLabel: 'قسم الدعوة لإجراء (أسفل الصفحة)',
      fields: [
        { key: 'cta.title', label: 'العنوان', defaultValue: 'جاهز للبدء وتحقيق أهدافك التعليمية ؟' },
        { key: 'cta.subtitle', label: 'الوصف', defaultValue: 'انضم الى الاف الطلاب الذي يثقون بمنصتنا لتحقيق النجاح' },
        { key: 'cta.button', label: 'نص الزر', defaultValue: 'ابدأ رحلتك الان' },
      ],
    },
  ],
};

export const PAGE_CONTENT_PAGE_KEYS = Object.keys(PAGE_CONTENT_FIELDS);
