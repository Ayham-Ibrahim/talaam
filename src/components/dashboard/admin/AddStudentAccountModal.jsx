import { useState } from 'react';
import { X } from 'lucide-react';
import { SmoothSelect } from '@/components/dashboard/SmoothSelect';
import { listTimezones } from '@/lib/timezone';
import { ApiErrorList, PasswordInputActions } from '@/components/ui';
import { useCreateStudentAccount } from '@/hooks/useAdmin';
import { CountryRegionFields, useLocationOptions } from '@/components/dashboard/CountryRegionFields';
import { useT } from '@/hooks/useT';
import { useLoginOptions } from '@/hooks/useAuth';
import {
  isEditingKey,
  isNameInputCharacterValid,
  isPhoneInputCharacterValid,
  sanitizeName,
  sanitizePhone,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from '@/lib/accountFormValidation';

const TIMEZONE_OPTIONS = listTimezones().map((tz) => ({ value: tz, label: tz }));

const INITIAL = { name: '', email: '', phone: '', password: '', timezone: 'Asia/Riyadh', country_id: '', region_id: '' };
const INITIAL_TOUCHED = { name: false, email: false, phone: false, password: false };

const ACCOUNT_FIELD_LABELS = { name: 'الاسم', email: 'البريد الإلكتروني', phone: 'الهاتف', password: 'كلمة المرور', timezone: 'المنطقة الزمنية', country_id: 'الدولة', region_id: 'الولاية' };
const accountErrorLabel = (path) => ACCOUNT_FIELD_LABELS[path] ?? path;

export function AddStudentAccountModal({ onClose }) {
  const t = useT();
  const [form, setForm] = useState(INITIAL);
  const [touched, setTouched] = useState(INITIAL_TOUCHED);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [nameHasInvalidChars, setNameHasInvalidChars] = useState(false);
  const [phoneHasInvalidChars, setPhoneHasInvalidChars] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const createAccount = useCreateStudentAccount();
  // متى فُعّل الدخول بالهاتف يُنشأ الحساب بالرقم وحده — صاحبه يدخل به برمز واتساب، فلا بريد ولا كلمة مرور
  const phoneMode = useLoginOptions().data?.phone_login === true;
  const location = useLocationOptions(form.country_id, form.region_id);

  const patch = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  const touch = (field) => setTouched((prev) => ({ ...prev, [field]: true }));
  const shouldShowError = (field) => touched[field] || submitAttempted;

  const handleNameChange = (e) => {
    const nextValue = e.target.value;

    setNameHasInvalidChars(!isNameInputCharacterValid(nextValue));
    setForm((prev) => ({ ...prev, name: sanitizeName(nextValue) }));
  };

  const handleNameKeyDown = (e) => {
    if (isEditingKey(e)) {
      setNameHasInvalidChars(false);
      return;
    }

    if (isNameInputCharacterValid(e.key)) {
      setNameHasInvalidChars(false);
      return;
    }

    e.preventDefault();
    setNameHasInvalidChars(true);
  };

  const handleNamePaste = (e) => {
    const pastedText = e.clipboardData.getData('text');

    if (!isNameInputCharacterValid(pastedText)) {
      e.preventDefault();
      setNameHasInvalidChars(true);
      return;
    }

    setNameHasInvalidChars(false);
  };

  const handlePhoneChange = (e) => {
    const nextValue = e.target.value;

    setPhoneHasInvalidChars(!isPhoneInputCharacterValid(nextValue));
    setForm((prev) => ({ ...prev, phone: sanitizePhone(nextValue) }));
  };

  const handlePhoneKeyDown = (e) => {
    if (isEditingKey(e)) {
      setPhoneHasInvalidChars(false);
      return;
    }

    const isAsciiDigit = /^\d$/.test(e.key);
    const isArabicIndicDigit = /^[٠-٩]$/.test(e.key);
    const isEasternArabicDigit = /^[۰-۹]$/.test(e.key);
    const canInsertLeadingPlus =
      e.key === '+' && !e.currentTarget.value.includes('+') && (e.currentTarget.selectionStart ?? 0) === 0;

    if (isAsciiDigit || isArabicIndicDigit || isEasternArabicDigit || canInsertLeadingPlus) {
      setPhoneHasInvalidChars(false);
      return;
    }

    e.preventDefault();
    setPhoneHasInvalidChars(true);
  };

  const handlePhonePaste = (e) => {
    const pastedText = e.clipboardData.getData('text');

    if (!isPhoneInputCharacterValid(pastedText)) {
      e.preventDefault();
      setPhoneHasInvalidChars(true);
      return;
    }

    setPhoneHasInvalidChars(false);
  };

  const nameValidation = validateName(form.name);
  const emailValidation = phoneMode ? null : validateEmail(form.email);
  const phoneValidation = phoneMode && form.phone === '' ? 'required' : validatePhone(form.phone);
  const passwordValidation = phoneMode ? null : validatePassword(form.password);

  const nameErrorKey = nameHasInvalidChars
    ? 'dashboard.adminStudentImport.nameInvalid'
    : shouldShowError('name') && nameValidation
      ? `dashboard.adminStudentImport.name${nameValidation === 'tooLong' ? 'TooLong' : nameValidation === 'required' ? 'Required' : 'Invalid'}`
      : null;
  const emailErrorKey = shouldShowError('email') && emailValidation
    ? `dashboard.adminStudentImport.email${emailValidation === 'tooLong' ? 'TooLong' : emailValidation === 'required' ? 'Required' : 'Invalid'}`
    : null;
  const phoneErrorKey = phoneHasInvalidChars
    ? 'dashboard.adminStudentImport.phoneInvalid'
    : shouldShowError('phone') && phoneValidation
      ? `dashboard.adminStudentImport.phone${phoneValidation === 'tooLong' ? 'TooLong' : phoneValidation === 'required' ? 'RequiredForLogin' : 'Invalid'}`
      : null;
  const passwordErrorKey = shouldShowError('password') && passwordValidation
    ? `dashboard.adminStudentImport.password${passwordValidation === 'required' ? 'Required' : passwordValidation === 'tooLong' ? 'TooLong' : 'Min'}`
    : null;

  const isValid = !nameValidation && !emailValidation && !phoneValidation && !passwordValidation && !nameHasInvalidChars && !phoneHasInvalidChars;

  const handleSubmit = () => {
    setSubmitAttempted(true);
    setTouched({ name: true, email: true, phone: true, password: true });
    if (!isValid) return;
    const { email, password, ...rest } = form;
    createAccount.mutate(
      {
        ...rest,
        ...(phoneMode ? {} : { email: email.trim(), password }),
        name: form.name.trim(),
        phone: form.phone || null,
        country_id: form.country_id ? Number(form.country_id) : null,
        region_id: form.region_id ? Number(form.region_id) : null,
      },
      { onSuccess: () => onClose?.() },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.adminStudentImport.close')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">{t('dashboard.adminStudentImport.addModalTitle')}</h3>
          <span className="w-8" />
        </div>

        {createAccount.isError && <ApiErrorList error={createAccount.error} labelFor={accountErrorLabel} className="mb-4" />}

        <div className="flex flex-col gap-3 text-right">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">{t('dashboard.adminStudentImport.nameLabel')}</span>
            <input
              type="text"
              maxLength={150}
              value={form.name}
              onKeyDown={handleNameKeyDown}
              onPaste={handleNamePaste}
              onChange={handleNameChange}
              onBlur={() => touch('name')}
              aria-invalid={!!nameErrorKey}
              className={`w-full rounded-btn border bg-surface p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
                nameErrorKey ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
              }`}
            />
            <span className={`text-xs ${nameErrorKey ? 'text-accent-pink' : 'text-ink-soft'}`}>
              {nameErrorKey ? t(nameErrorKey) : t('dashboard.adminStudentImport.nameHint')}
            </span>
          </label>

          {!phoneMode && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">{t('dashboard.adminStudentImport.emailLabel')}</span>
            <input
              type="email"
              dir="ltr"
              maxLength={150}
              value={form.email}
              onChange={patch('email')}
              onBlur={() => touch('email')}
              aria-invalid={!!emailErrorKey}
              className={`w-full rounded-btn border bg-surface p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
                emailErrorKey ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
              }`}
            />
            {emailErrorKey && <span className="text-xs text-accent-pink">{t(emailErrorKey)}</span>}
          </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">{t('dashboard.adminStudentImport.phoneLabel')}</span>
            <input
              type="tel"
              dir="ltr"
              maxLength={25}
              inputMode="tel"
              autoComplete="tel"
              pattern="^\+?\d*$"
              value={form.phone}
              onKeyDown={handlePhoneKeyDown}
              onPaste={handlePhonePaste}
              onChange={handlePhoneChange}
              onBlur={() => touch('phone')}
              aria-invalid={!!phoneErrorKey}
              className={`w-full rounded-btn border bg-surface p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
                phoneErrorKey ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
              }`}
            />
            <span className={`text-xs ${phoneErrorKey ? 'text-accent-pink' : 'text-ink-soft'}`}>
              {phoneErrorKey ? t(phoneErrorKey) : t(phoneMode ? 'dashboard.adminStudentImport.phoneLoginHint' : 'dashboard.adminStudentImport.phoneHint')}
            </span>
          </label>

          {!phoneMode && (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">{t('dashboard.adminStudentImport.passwordLabel')}</span>
            <div className="flex items-center gap-2">
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="new-password"
                maxLength={255}
                value={form.password}
                onChange={patch('password')}
                onBlur={() => touch('password')}
                aria-invalid={!!passwordErrorKey}
                className={`w-full rounded-btn border bg-surface p-3 text-sm text-ink focus:outline-none focus:ring-2 ${
                  passwordErrorKey ? 'border-accent-pink focus:ring-accent-pink/30' : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
              />
              <PasswordInputActions
                visible={showPassword}
                onToggleVisible={() => setShowPassword((v) => !v)}
                onGenerate={(generated) => {
                  setForm((prev) => ({ ...prev, password: generated }));
                  setShowPassword(true);
                  touch('password');
                }}
              />
            </div>
            <span className={`text-xs ${passwordErrorKey ? 'text-accent-pink' : 'text-ink-soft'}`}>
              {passwordErrorKey ? t(passwordErrorKey) : t('dashboard.adminStudentImport.passwordHint')}
            </span>
          </label>
          )}

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-ink">{t('studentSettings.timezoneLabel')}</span>
            <SmoothSelect
              value={form.timezone}
              onChange={(v) => setForm((prev) => ({ ...prev, timezone: v }))}
              options={TIMEZONE_OPTIONS}
              placeholder="—"
            />
            <span className="text-xs text-ink-soft">{t('dashboard.adminTimezoneHint')}</span>
          </div>

          {/* اختياري للأدمن — إن تُرك يحدده الطالب بنفسه عند إكمال ملفه */}
          <CountryRegionFields
            {...location}
            countryId={form.country_id}
            regionId={form.region_id}
            onCountryChange={(v) => setForm((prev) => ({ ...prev, country_id: v, region_id: '' }))}
            onRegionChange={(v) => setForm((prev) => ({ ...prev, region_id: v }))}
            optional
          />
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-line py-3 text-sm font-medium text-ink-soft hover:bg-line/30"
          >
            {t('dashboard.adminStudentImport.close')}
          </button>
          <button
            type="button"
            disabled={createAccount.isPending}
            onClick={handleSubmit}
            className="flex-1 rounded-xl bg-primary py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {t('dashboard.adminStudentImport.addSubmit')}
          </button>
        </div>
      </div>
    </div>
  );
}
