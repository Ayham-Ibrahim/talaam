import { config } from '@/config/env';
import { useAuthStore } from '@/store';

/**
 * Google Tag Manager — المسار الوحيد لأحداث Google (GA4 وGoogle Ads): الموقع يضع الحدث
 * في dataLayer مرة واحدة، وGTM يوزّعه على المنصات. لا يوجد أي كود gtag مباشر في الموقع،
 * ولا يُضاف Meta Pixel داخل GTM (مركّب في metaPixel.js مع Conversions API) — وإلا تتكرر الأحداث.
 *
 * ظهور الصفحات لا يُرسَل من هنا: Enhanced Measurement في GA4 يلتقط تنقّل الـ SPA بنفسه،
 * فإرساله يدوياً (أو مشغّل History Change في GTM) = كل زيارة تُحسب مرتين.
 *
 * معطّل بالكامل (لا تحميل للسكربت ولا أي push) ما دام VITE_GTM_ID فارغاً، مثل البكسل.
 */
const ONCE_PREFIX = 'gtm_sent:';
// أقصى انتظار قبل التحويل لـ Stripe — عادةً يرسل GTM الحدث بأقل من نصف ثانية
const CHECKOUT_WAIT_MS = 1000;

export const isGtmEnabled = Boolean(config.gtmId);
// مستقل عن isGtmEnabled تماماً: حاوية GTM المنشورة ما فيها تاغ GA4 (بس Google
// Ads)، وما عنا وصول لإصلاحها من هناك — هاد مسار مباشر بديل لحد ما تُحل.
export const isGa4Enabled = Boolean(config.ga4MeasurementId);

function push(data) {
  if (!isGtmEnabled) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(data);
}

/** gtag.js الرسمي بيشارك نفس مصفوفة dataLayer مع GTM بلا تعارض (كل واحد بيقرأ
 * شكل الإدخالات الخاص فيه فقط) — يصح التشغيل جنب بعض بأمان.
 * لازم `arguments` نفسه مش مصفوفة (...args): gtag.js بينفّذ أوامر config/event بس
 * إذا الإدخال Arguments object، والمصفوفة العادية بتنفهم كاستدعاء method وبتتجاهل بصمت. */
function gtag() {
  if (!isGa4Enabled) return;
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

/** visitor | student | teacher | admin ... — ليُستثنى غير الطلاب من التقارير كما في Meta */
function roleOf(state) {
  return state.isAuthenticated ? state.user?.role || 'unknown' : 'visitor';
}

export function initGtm() {
  if (!isGtmEnabled || window.google_tag_manager) return;

  // الدور قبل تحميل GTM — الجلسة تُقرأ من التخزين بشكل متزامن، فهو جاهز من أول حدث
  let lastRole = roleOf(useAuthStore.getState());
  push({ user_role: lastRole });
  useAuthStore.subscribe((state) => {
    const role = roleOf(state);
    if (role === lastRole) return;
    lastRole = role;
    push({ event: 'user_role_change', user_role: role });
  });

  push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(config.gtmId)}`;
  document.head.appendChild(script);
}

/**
 * تتبع GA4 مباشر (بديل مؤقت لحين ربط GTM): يرسل الزيارات ومشاهدات الصفحات
 * تلقائياً (Enhanced Measurement بالخاصية يلتقط تنقّل الـSPA بنفسه، نفس منطق
 * GTM أعلاه)، وبُعد المستخدم المخصص user_role، بلا أي علاقة بإعدادات GTM.
 */
export function initGa4() {
  if (!isGa4Enabled || window[`ga-disable-${config.ga4MeasurementId}`] !== undefined) return;

  let lastRole = roleOf(useAuthStore.getState());
  gtag('set', 'user_properties', { user_role: lastRole });
  useAuthStore.subscribe((state) => {
    const role = roleOf(state);
    if (role === lastRole) return;
    lastRole = role;
    gtag('set', 'user_properties', { user_role: role });
  });

  gtag('js', new Date());
  gtag('config', config.ga4MeasurementId);

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.ga4MeasurementId)}`;
  document.head.appendChild(script);
}

/** يرسل لـGA4 مباشرة جنب push(dataLayer) تبع GTM — مستقلان عن بعض بالكامل */
function gtagEvent(name, params) {
  if (!isGa4Enabled) return;
  gtag('event', name, params);
}

/** أحداث التجارة بصيغة GA4 القياسية — ecommerce: null أولاً حتى لا يرث الحدث items حدثٍ سابق */
function pushEcommerce(event, ecommerce, extra = {}) {
  push({ ecommerce: null });
  push({ event, ecommerce: { currency: config.defaultCurrency, ...ecommerce }, ...extra });
}

function item({ id, name, category, price }) {
  return {
    item_id: id,
    ...(name && { item_name: name }),
    ...(category && { item_category: category }),
    ...(price != null && { price: Number(price) || 0 }),
    quantity: 1,
  };
}

/** نفس منطق trackMetaEventOnce — تحديث صفحة نجاح الدفع لا يُنتج حدثاً جديداً */
function once(key) {
  try {
    if (window.localStorage.getItem(ONCE_PREFIX + key)) return false;
    window.localStorage.setItem(ONCE_PREFIX + key, String(Date.now()));
  } catch {
    // تخزين محجوب (تصفح خاص) — نرسل على أي حال، وtransaction_id يمنع التكرار في GA4 وAds
  }
  return true;
}

/** صفحة معلم أو دورة — يقابل ViewContent في Meta */
export function gtmViewItem({ contentId, contentName, contentCategory, value }) {
  const ecommerce = {
    ...(value != null && { value: Number(value) || 0 }),
    items: [item({ id: contentId, name: contentName, category: contentCategory, price: value })],
  };
  pushEcommerce('view_item', ecommerce);
  gtagEvent('view_item', { currency: config.defaultCurrency, ...ecommerce });
}

/**
 * قبل التحويل لـ Stripe — يقابل InitiateCheckout، وtarget بصيغة الباك (booking-12 ...).
 * onDone = التحويل نفسه: يُؤجَّل حتى يرسل GTM الحدث، وإلا تقطعه مغادرة الصفحة (لا نسخة
 * سيرفر تعوّضه كما في Meta). المهلة من عندنا لا eventTimeout وحده، لأن مانع الإعلانات إن
 * حجب GTM فلن يُستدعى eventCallback ولا تعمل مهلته — والدفع لا يتعطل بسبب التتبع أبداً.
 */
export function gtmBeginCheckout({ value, target, contentCategory }, onDone) {
  if (!isGtmEnabled || !target || !once(`checkout_${target}`)) {
    onDone();
    return;
  }

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    onDone();
  };

  const ecommerce = {
    value: Number(value) || 0,
    items: [item({ id: target, category: contentCategory, price: value })],
  };
  pushEcommerce('begin_checkout', ecommerce, { eventCallback: finish, eventTimeout: CHECKOUT_WAIT_MS });
  gtagEvent('begin_checkout', { currency: config.defaultCurrency, ...ecommerce });
  window.setTimeout(finish, CHECKOUT_WAIT_MS);
}

/** تسجيل طالب جديد — يقابل CompleteRegistration */
export function gtmSignUp() {
  push({ event: 'sign_up', method: 'email' });
  gtagEvent('sign_up', { method: 'email' });
}

/**
 * بعد تأكيد webhook Stripe فقط — يقابل Purchase. transaction_id = target نفسه (booking-12)
 * فيطابق event_id في Meta، ويدمج به GA4 وGoogle Ads أي تكرار.
 */
export function gtmPurchase({ value, target, contentCategory }) {
  if ((!isGtmEnabled && !isGa4Enabled) || !target || !once(`purchase_${target}`)) return;
  const ecommerce = {
    transaction_id: target,
    value: Number(value) || 0,
    items: [item({ id: target, category: contentCategory, price: value })],
  };
  pushEcommerce('purchase', ecommerce);
  gtagEvent('purchase', { currency: config.defaultCurrency, ...ecommerce });
}
