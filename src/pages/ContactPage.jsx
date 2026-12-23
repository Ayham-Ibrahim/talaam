import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, MessageCircle } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { Seo } from "@/components/seo/Seo";
import { faqJsonLd } from "@/lib/seo";
import { Card, ApiErrorList } from "@/components/ui";
import { FaqSection } from "@/components/common/FaqAccordion";
import { SeasonalDivider } from "@/components/common/SeasonalDivider";
import { SmoothSelect } from "@/components/dashboard/SmoothSelect";
import { useAuth } from "@/hooks/useAuth";
import {
  useCreateComplaint,
  useCreateGuestComplaint,
} from "@/hooks/useComplaint";
import { useContactInfo, usePageContentText } from "@/hooks/useMeta";
import { useT } from "@/hooks/useT";
import {
  PHONE_PATTERN,
  sanitizeName,
  validateEmail,
  validateName,
} from "@/lib/accountFormValidation";

// بيانات التواصل الرسمية — Static مؤقتاً، سيتم ربطها بالـ API لاحقاً

const CONTACT_INFO = {
  email: "taalam@t3allem.com",
  phone: "+971 50 537 4076",
  whatsapp: "+971 52 942 6077",
  address:
    "SPC Free Zone, E311, Sheikh Mohammed Bin Zayed Rd, Al Zahia, Sharjah, U.A.E",
};

const MAP_ADDRESS = encodeURIComponent(CONTACT_INFO.address);

const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${MAP_ADDRESS}`;

const GOOGLE_MAPS_EMBED_URL = `https://www.google.com/maps?q=${MAP_ADDRESS}&output=embed`;

const INFO_ICONS = {
  email: Mail,
  phone: Phone,
  whatsapp: MessageCircle,
  address: MapPin,
};
// أسئلة شائعة افتراضية — نفس النصوص الموجودة كـdefaultValue بـpageContentFields.js
// (صفحة "contact")، الأدمن يعدّلها من لوحة محتوى الصفحات الثابتة
const DEFAULT_FAQS = [
  {
    question: "ما أفضل طريقة للتواصل بخصوص مشكلة عاجلة؟",
    answer:
      "للمشاكل العاجلة (مثل تعذّر حضور حصة قائمة) يُفضَّل التواصل عبر واتساب أو الهاتف مباشرة، أما الاستفسارات العامة فعبر النموذج أدناه أو البريد الإلكتروني.",
  },
  {
    question: "خلال كم تحصل على رد على شكوى أو استفسار؟",
    answer:
      "يراجع فريق الدعم الرسائل والشكاوى خلال وقت قصير في أيام العمل، وتصلك إشعارات بأي تحديث على طلبك.",
  },
  {
    question: "هل يمكنني التواصل دون إنشاء حساب؟",
    answer:
      "نعم، يمكن لأي زائر إرسال استفسار عام عبر نموذج التواصل أدناه بلا حاجة لتسجيل الدخول.",
  },
];

const CATEGORY_KEYS = [
  "session_quality",
  "teacher_no_show",
  "technical_issue",
  "payment_issue",
  "schedule_issue",
  "other",
];

const GUEST_CATEGORY_KEYS = [
  "general_inquiry",
  "login_issue",
  "registration_issue",
  "partnership",
  "other",
];

const MESSAGE_MAX_LENGTH = 500;

/** validateName/validateEmail return 'required' | 'tooLong' | 'invalid' | null — same convention as AddStudentAccountModal.jsx */
function fieldErrorKey(prefix, validationResult) {
  if (!validationResult) return null;
  const suffix =
    validationResult === "tooLong"
      ? "TooLong"
      : validationResult === "required"
        ? "Required"
        : "Invalid";
  return `contact.${prefix}${suffix}`;
}

/**
 * الطالب/المعلم المسجّل دخوله يرسل شكوى حقيقية عبر POST /api/complaints —
 * تظهر في قسم الشكاوى عند الأدمن مع إشعار فوري له (ComplaintService::file).
 * قبل هذا الإصلاح كان النموذج زخرفياً بالكامل (onSubmit={preventDefault})
 * حتى للمستخدم المسجّل دخوله — لا شيء يصل للباك اند إطلاقاً.
 */
function ComplaintForm() {
  const t = useT();
  const { user } = useAuth();
  const createComplaint = useCreateComplaint();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);
  const [success, setSuccess] = useState(false);

  const nameValidation = validateName(name);
  const emailValidation = validateEmail(email);
  const categoryMissing = category === "";
  const trimmedMessage = message.trim();
  const messageMissing = trimmedMessage === "";
  const messageTooLong = trimmedMessage.length > MESSAGE_MAX_LENGTH;
  const isValid =
    !nameValidation &&
    !emailValidation &&
    !categoryMissing &&
    !messageMissing &&
    !messageTooLong;

  const nameErrorKey = touched ? fieldErrorKey("name", nameValidation) : null;
  const emailErrorKey = touched
    ? fieldErrorKey("email", emailValidation)
    : null;
  const messageErrorKey = touched
    ? messageMissing
      ? "contact.messageRequired"
      : messageTooLong
        ? "contact.messageTooLong"
        : null
    : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    setSuccess(false);
    if (!isValid) return;

    // Complaint لا تملك أعمدة name/email مستقلة (الهوية معروفة أصلاً من التوكن) —
    // تُدرَج هنا في نص الوصف فقط ليعرف الأدمن على أي بريد/باسم يتابع مع المُرسِل.
    const description = `${t("contact.fields.name")}: ${name.trim()}\n${t("contact.fields.email")}: ${email.trim()}\n\n${trimmedMessage}`;

    createComplaint.mutate(
      { category, description },
      {
        onSuccess: () => {
          setCategory("");
          setMessage("");
          setTouched(false);
          setSuccess(true);
        },
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
      {success && (
        <div className="rounded-lg bg-success-light px-4 py-3 text-sm font-medium text-success">
          {t("contact.success")}
        </div>
      )}
      {createComplaint.isError && (
        <ApiErrorList error={createComplaint.error} className="mb-1" />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-start">
          <span className="font-cairo text-sm font-semibold text-[#4B6898]">
            {t("contact.fields.name")}
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(sanitizeName(e.target.value))}
            placeholder={t("contact.fields.namePlaceholder")}
            className={`rounded-lg border px-3 py-3 text-start font-cairo text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
              nameErrorKey
                ? "border-accent-pink"
                : "border-[#E3E3E3] focus:border-[#4B6898]"
            }`}
          />
          {nameErrorKey && (
            <span className="text-xs text-accent-pink">{t(nameErrorKey)}</span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-start">
          <span className="font-cairo text-sm font-semibold text-[#4B6898]">
            {t("contact.fields.email")}
          </span>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("contact.fields.emailPlaceholder")}
            className={`rounded-lg border px-3 py-3 text-start font-cairo text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
              emailErrorKey
                ? "border-accent-pink"
                : "border-[#E3E3E3] focus:border-[#4B6898]"
            }`}
          />
          {emailErrorKey && (
            <span className="text-xs text-accent-pink">{t(emailErrorKey)}</span>
          )}
        </label>
      </div>

      <label className="flex flex-col gap-1 text-start">
        <span className="font-cairo text-sm font-semibold text-[#4B6898]">
          {t("contact.categoryLabel")}
        </span>
        <SmoothSelect
          value={category}
          onChange={setCategory}
          options={CATEGORY_KEYS.map((key) => ({
            value: key,
            label: t(`contact.categories.${key}`),
          }))}
          placeholder={t("contact.categoryPlaceholder")}
          error={touched && categoryMissing}
          errorMessage={t("contact.categoryRequired")}
        />
      </label>

      <label className="flex flex-col gap-1 text-start">
        <div className="flex items-center justify-between">
          <span className="font-cairo text-sm font-semibold text-[#4B6898]">
            {t("contact.fields.message")}
          </span>
          <span
            className={`font-cairo text-xs ${messageTooLong ? "text-accent-pink" : "text-ink-soft"}`}
          >
            {trimmedMessage.length}/{MESSAGE_MAX_LENGTH}
          </span>
        </div>
        <textarea
          rows={5}
          maxLength={MESSAGE_MAX_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("contact.fields.messagePlaceholder")}
          className={`resize-none rounded-lg border px-3 py-3 text-start font-cairo text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
            messageErrorKey
              ? "border-accent-pink"
              : "border-[#E3E3E3] focus:border-[#4B6898]"
          }`}
        />
        {messageErrorKey && (
          <span className="text-xs text-accent-pink">{t(messageErrorKey)}</span>
        )}
      </label>

      <button
        type="submit"
        disabled={createComplaint.isPending}
        className="rounded-lg bg-[#4B6898] py-3 font-cairo text-sm text-white transition-colors hover:bg-[#3d5680] disabled:opacity-50"
      >
        {createComplaint.isPending
          ? t("contact.submitting")
          : t("contact.submit")}
      </button>
    </form>
  );
}

/**
 * زائر غير مسجّل دخوله (أو مسجّل بحساب أدمن) — يرسل رسالته مباشرة برقم هاتفه
 * فقط، بلا أي حساب، عبر POST /complaints/guest (ComplaintService::fileGuest).
 * تصل نفس مسار شكاوى الطالب/المعلم عند الأدمن، بلا فئة مشكلة يختارها الزائر.
 */
function GuestComplaintForm() {
  const t = useT();
  const createGuestComplaint = useCreateGuestComplaint();
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState(false);
  const [success, setSuccess] = useState(false);

  const trimmedPhone = phone.trim();
  const phoneMissing = trimmedPhone === "";
  const phoneInvalid = !phoneMissing && !PHONE_PATTERN.test(trimmedPhone);
  const categoryMissing = category === "";
  const trimmedMessage = message.trim();
  const messageMissing = trimmedMessage === "";
  const messageTooLong = trimmedMessage.length > MESSAGE_MAX_LENGTH;
  const isValid =
    !phoneMissing &&
    !phoneInvalid &&
    !categoryMissing &&
    !messageMissing &&
    !messageTooLong;

  const phoneErrorKey = touched
    ? phoneMissing
      ? "contact.phoneRequired"
      : phoneInvalid
        ? "contact.phoneInvalid"
        : null
    : null;
  const messageErrorKey = touched
    ? messageMissing
      ? "contact.messageRequired"
      : messageTooLong
        ? "contact.messageTooLong"
        : null
    : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched(true);
    setSuccess(false);
    if (!isValid) return;

    createGuestComplaint.mutate(
      { phone: trimmedPhone, category, description: trimmedMessage },
      {
        onSuccess: () => {
          setPhone("");
          setMessage("");
          setTouched(false);
          setSuccess(true);
        },
      },
    );
  };

  return (
    <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
      <p className="font-cairo text-xs text-ink-soft">
        {t("contact.guestHint")}
      </p>

      {success && (
        <div className="rounded-lg bg-success-light px-4 py-3 text-sm font-medium text-success">
          {t("contact.success")}
        </div>
      )}
      {createGuestComplaint.isError && (
        <ApiErrorList error={createGuestComplaint.error} className="mb-1" />
      )}

      <label className="flex flex-col gap-1 text-start">
        <span className="font-cairo text-sm font-semibold text-[#4B6898]">
          {t("contact.fields.phone")}
        </span>
        <input
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t("contact.fields.phonePlaceholder")}
          className={`rounded-lg border px-3 py-3 text-start font-cairo text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
            phoneErrorKey
              ? "border-accent-pink"
              : "border-[#E3E3E3] focus:border-[#4B6898]"
          }`}
        />
        {phoneErrorKey && (
          <span className="text-xs text-accent-pink">{t(phoneErrorKey)}</span>
        )}
      </label>

      <label className="flex flex-col gap-1 text-start">
        <span className="font-cairo text-sm font-semibold text-[#4B6898]">
          {t("contact.guestCategoryLabel")}
        </span>
        <SmoothSelect
          value={category}
          onChange={setCategory}
          options={GUEST_CATEGORY_KEYS.map((key) => ({
            value: key,
            label: t(`contact.guestCategories.${key}`),
          }))}
          placeholder={t("contact.guestCategoryPlaceholder")}
          error={touched && categoryMissing}
          errorMessage={t("contact.guestCategoryRequired")}
        />
      </label>

      <label className="flex flex-col gap-1 text-start">
        <div className="flex items-center justify-between">
          <span className="font-cairo text-sm font-semibold text-[#4B6898]">
            {t("contact.fields.message")}
          </span>
          <span
            className={`font-cairo text-xs ${messageTooLong ? "text-accent-pink" : "text-ink-soft"}`}
          >
            {trimmedMessage.length}/{MESSAGE_MAX_LENGTH}
          </span>
        </div>
        <textarea
          rows={5}
          maxLength={MESSAGE_MAX_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("contact.fields.messagePlaceholder")}
          className={`resize-none rounded-lg border px-3 py-3 text-start font-cairo text-sm text-ink placeholder:text-[#AEAEB2] focus:outline-none ${
            messageErrorKey
              ? "border-accent-pink"
              : "border-[#E3E3E3] focus:border-[#4B6898]"
          }`}
        />
        {messageErrorKey && (
          <span className="text-xs text-accent-pink">{t(messageErrorKey)}</span>
        )}
      </label>

      <button
        type="submit"
        disabled={createGuestComplaint.isPending}
        className="rounded-lg bg-[#4B6898] py-3 font-cairo text-sm text-white transition-colors hover:bg-[#3d5680] disabled:opacity-50"
      >
        {createGuestComplaint.isPending
          ? t("contact.submitting")
          : t("contact.submit")}
      </button>
    </form>
  );
}

export function ContactPage() {
  const t = useT();
  const { user } = useAuth();
  const canFileComplaint = user?.role === "student" || user?.role === "teacher";
  // البريد والعنوان يُعدَّلان من لوحة الأدمن (إعدادات التواصل) — القيمة بـ ar.json/en.json
  // تبقى فقط كاحتياط قبل اكتمال الجلب أو عند فشل الطلب؛ رقم الهاتف ثابت بالترجمة كما كان.
  // const { data: contactInfo } = useContactInfo();
  // const info = t("contact.info").map((item) => {
  //   if (item.key === "email" && contactInfo?.email)
  //     return { ...item, value: contactInfo.email };
  //   if (item.key === "address" && contactInfo?.address)
  //     return { ...item, value: contactInfo.address };
  //   return item;
  // });
  const info = [
    ...t("contact.info").map((item) => ({
      ...item,
      value: CONTACT_INFO[item.key] ?? item.value,
    })),
    {
      key: "whatsapp",
      label: "WhatsApp",
      value: CONTACT_INFO.whatsapp,
    },
  ];
  // نص الهيرو + الأسئلة الشائعة قابلان للتعديل من لوحة الأدمن (محتوى الصفحات
  // الثابتة → صفحة تواصل معنا) — فاضٍ = النص الافتراضي كما هو
  const content = usePageContentText("contact");
  const faqs = (content("faqs", DEFAULT_FAQS) || []).filter(
    (faq) => faq.question && faq.answer,
  );

  return (
    <PageContainer>
      <Seo
        title="تواصل معنا | TAALAM"
        description="تواصل مع فريق TAALAM عبر الهاتف أو واتساب أو البريد الإلكتروني لأي استفسار حول الدروس الخصوصية أو الحجز أو الشكاوى."
        path="/contact"
        pageKey="contact"
        jsonLd={faqJsonLd(faqs)}
      />
      {/* Hero */}
      <section className="container-app mt-8">
        <div className="relative overflow-hidden rounded-[24px] px-8 py-14 shadow-[0_1px_5px_rgba(0,0,0,0.1)] lg:px-16 lg:py-16">
          <motion.div
            className="absolute inset-0 z-0"
            style={{
              backgroundImage:
                "linear-gradient(120deg, #4B6898, #243757, #35507D, #4B6898)",
              backgroundSize: "300% 300%",
            }}
            animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="pointer-events-none absolute -top-4 left-1/4 h-64 w-3/5 rounded-full bg-white/60 blur-[120px]" />

          <div className="relative z-10 flex items-center w-full justify-between gap-8">
            <div className="max-w-2xl text-start ">
              <h1 className="font-cairo text-3xl font-bold text-white lg:text-4xl">
                {content("hero.title", t("contact.heroTitle"))}
              </h1>
              <p className="mt-4 font-cairo text-lg font-medium leading-10 text-white lg:text-xl">
                {content("hero.subtitle", t("contact.heroSubtitle"))}
              </p>
            </div>
            <div className="hidden shrink-0 lg:block">
              <img
                src="/contact.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="h-56 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <SeasonalDivider index={0} />

      {/* Info + Form */}
      <section className="container-app mt-14 grid grid-cols-1 gap-6 lg:grid-cols-[2fr_3fr]">
        {/* Contact info */}
        <Card className="flex flex-col justify-center gap-8 p-6 lg:p-8">
          {info.map((item) => {
            const Icon = INFO_ICONS[item.key] || Mail;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4"
              >
                <div className="text-start">
                  <h3 className="mb-1 font-cairo text-xl font-bold text-[#4B6898]">
                    {item.label}
                  </h3>

                  {item.key === "email" ? (
                    <a
                      href={`mailto:${CONTACT_INFO.email}`}
                      className="font-cairo text-base text-ink transition-colors hover:text-[#4B6898]"
                      dir="ltr"
                    >
                      {item.value}
                    </a>
                  ) : item.key === "phone" ? (
                    <a
                      href={`tel:${CONTACT_INFO.phone.replace(/\s/g, "")}`}
                      className="font-cairo text-base text-ink transition-colors hover:text-[#4B6898]"
                      dir="ltr"
                    >
                      {item.value}
                    </a>
                  ) : item.key === "whatsapp" ? (
                    <a
                      href={`https://wa.me/${CONTACT_INFO.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-cairo text-base text-ink transition-colors hover:text-[#4B6898]"
                      dir="ltr"
                    >
                      {item.value}
                    </a>
                  ) : item.key === "address" ? (
                    <a
                      href={GOOGLE_MAPS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-cairo text-sm leading-7 text-ink transition-colors hover:text-[#4B6898]"
                      dir="ltr"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <p className="font-cairo text-base text-ink" dir="ltr">
                      {item.value}
                    </p>
                  )}
                </div>
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#EDF0F5]">
                  <Icon size={28} className="text-[#4B6898]" />
                </div>
              </div>
            );
          })}
        </Card>

        {/* Form */}
        <Card className="p-6 lg:p-8">
          <div className="text-center">
            <h2 className="font-cairo text-2xl font-bold text-[#4B6898]">
              {t("contact.formTitle")}
            </h2>
            <p className="mt-2 font-cairo text-base text-ink-soft">
              {t("contact.formSubtitle")}
            </p>
          </div>

          {canFileComplaint ? <ComplaintForm /> : <GuestComplaintForm />}
        </Card>
      </section>

      <SeasonalDivider index={1} />

      {/* Google Maps Location */}
      <section className="container-app mt-10 mb-14">
        <div className="mb-5 text-start">
          <h2 className="flex items-center gap-2 font-cairo text-2xl font-bold text-[#4B6898]">
            <MapPin size={25} />
            موقعنا
          </h2>

          <p className="mt-2 font-cairo text-sm leading-7 text-ink-soft">
            SPC Free Zone, E311, Sheikh Mohammed Bin Zayed Rd, Al Zahia,
            Sharjah, U.A.E
          </p>
        </div>

        <div className="overflow-hidden rounded-[24px] border border-[#DCE3EF] bg-[#EDF0F5] shadow-[0_4px_20px_rgba(36,55,87,0.10)]">
          {/* Map Header */}
          <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#243757] to-[#4B6898] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                <MapPin size={22} className="text-white" />
              </div>

              <div>
                <h3 className="font-cairo text-sm font-bold text-white">
                  TAALAM Platform
                </h3>
                <p className="font-cairo text-xs text-white/75">
                  SPC Free Zone, E311, Sheikh Mohammed Bin Zayed Rd, Al Zahia,
                  Sharjah, U.A.E
                </p>
              </div>
            </div>

            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-white px-4 py-2 font-cairo text-xs font-bold text-[#243757] transition-colors hover:bg-[#EDF0F5]"
            >
              افتح الخريطة
            </a>
          </div>

          {/* Google Map */}
          <div className="relative h-[320px] w-full md:h-[430px]">
            <iframe
              src={GOOGLE_MAPS_EMBED_URL}
              title="TAALAM Location - SPC Free Zone Sharjah"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full [filter:grayscale(0.65)_saturate(0.7)_hue-rotate(175deg)_contrast(0.95)]"
            />
          </div>

          {/* Map Footer */}
          <a
            href={GOOGLE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-[#EDF0F5] px-4 py-4 font-cairo text-sm font-semibold text-[#4B6898] transition-colors hover:bg-[#DCE3EF]"
          >
            <MapPin size={18} />
            احصل على الاتجاهات للوصول إلينا
          </a>
        </div>
      </section>

      <SeasonalDivider index={2} />

      <FaqSection title={t("contact.faqTitle")} faqs={faqs} />
    </PageContainer>
  );
}
