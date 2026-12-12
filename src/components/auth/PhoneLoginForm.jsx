import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { ApiErrorList, Avatar, Button } from '@/components/ui';
import { useChooseLoginAccount, useSendPhoneCode, usePhoneLogin, usePhoneLoginChoice } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';
import { useLocaleStore } from '@/store';
import {
  DEFAULT_PHONE_COUNTRY,
  PhoneNumberField,
  isPlausiblePhone,
  toInternationalPhone,
} from '@/components/auth/PhoneNumberField';
import { OTP_LENGTH, OtpCodeField, useResendCountdown } from '@/components/auth/OtpCodeField';
import { PhoneReasonNotice } from '@/components/auth/PhoneReasonNotice';

const PHONE_FIELD_LABELS = { phone: 'رقم الهاتف', code: 'رمز التحقق' };

/**
 * دخول الطالب والمعلم برقمه: رقم ← رمز على واتساب ← دخول. خطوتان في نفس النموذج — الرقم يبقى ظاهراً
 * في خطوة الرمز مع رابط لتغييره، وإعادة الإرسال متاحة بعد مهلة الباك. رقم غير مسجل يُرفض قبل أي رمز
 * مع رابطي إنشاء حساب وربط الرقم بحساب قديم (PhoneReasonNotice). initialPhone: { country, number }
 * حين يأتي من صفحة أخرى (التسجيل وجد الرقم مسجلاً). رقم له إخوة: بعد الرمز تُعرض حسابات العائلة ليختار
 * الداخل أحدها (الإخوة بلا رقم ولا كلمة مرور — هذا طريق دخولهم). رقم مكرر بين حسابات مستقلة (choices):
 * يختار الداخل حسابه أولاً، ثم حسابات عائلته إن كان له إخوة.
 */
export function PhoneLoginForm({ onSuccess, initialPhone }) {
  const t = useT();
  const locale = useLocaleStore((s) => s.locale);
  const sendCode = useSendPhoneCode();
  const phoneLogin = usePhoneLogin();
  const phoneLoginChoice = usePhoneLoginChoice();
  const chooseAccount = useChooseLoginAccount();
  const [session, setSession] = useState(null);
  const [choices, setChoices] = useState(null);

  const [phone, setPhone] = useState(initialPhone ?? { country: DEFAULT_PHONE_COUNTRY, number: '' });
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [step, setStep] = useState('phone');
  const [code, setCode] = useState('');
  const [sentAt, setSentAt] = useState(null);
  const [rememberMe, setRememberMe] = useState(true);

  const secondsLeft = useResendCountdown(sentAt);
  const internationalPhone = toInternationalPhone(phone.country, phone.number);
  const phoneError = phoneTouched && !isPlausiblePhone(phone.number) ? t('auth.phoneLogin.phoneInvalid') : null;

  const requestCode = () => {
    setPhoneTouched(true);
    if (!isPlausiblePhone(phone.number)) return;
    phoneLogin.reset();
    sendCode.mutate(internationalPhone, {
      onSuccess: () => {
        setSentAt(Date.now());
        setCode('');
        setStep('code');
      },
    });
  };

  const afterLogin = (data) => (data.accounts ? setSession(data) : onSuccess(data));

  const submitCode = (value = code) => {
    if (value.length !== OTP_LENGTH || phoneLogin.isPending) return;
    phoneLogin.mutate(
      { phone: internationalPhone, code: value, rememberMe },
      { onSuccess: (data) => (data.choices ? setChoices(data) : afterLogin(data)) }
    );
  };

  const pickChoice = (account) => {
    if (phoneLoginChoice.isPending) return;
    phoneLoginChoice.mutate({ ticket: choices.ticket, userId: account.id, rememberMe }, { onSuccess: afterLogin });
  };

  const pickAccount = (account) => {
    if (chooseAccount.isPending) return;
    chooseAccount.mutate({ session, account, rememberMe }, { onSuccess });
  };

  // التذكرة لمرة واحدة وصالحة دقائق — بعد فشلها لا يُعاد الاختيار بها، بل رمز جديد
  const restartFromChoices = () => {
    setChoices(null);
    phoneLoginChoice.reset();
    backToPhone();
  };

  const backToPhone = () => {
    setStep('phone');
    setCode('');
    sendCode.reset();
    phoneLogin.reset();
  };

  if (session) {
    return (
      <div className="mt-6 flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink">{t('auth.phoneLogin.chooseAccount')}</p>
        <p className="-mt-2 text-xs text-ink-soft">{t('auth.phoneLogin.chooseAccountHint')}</p>

        {session.accounts.map((account) => (
          <AccountButton
            key={account.id}
            name={account.name}
            avatar={account.avatar}
            subtitle={account.is_sibling_account ? null : t('siblings.primaryBadge')}
            disabled={chooseAccount.isPending}
            onClick={() => pickAccount(account)}
          />
        ))}

        {chooseAccount.isError && <ApiErrorList error={chooseAccount.error} labelFor={() => null} />}
      </div>
    );
  }

  if (choices) {
    return (
      <div className="mt-6 flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink">{t('auth.phoneLogin.chooseAccount')}</p>
        <p className="-mt-2 text-xs text-ink-soft">{t('auth.phoneLogin.chooseSharedAccountHint')}</p>

        {choices.choices.map((account) => (
          <AccountButton
            key={account.id}
            name={account.name}
            avatar={account.avatar_path}
            subtitle={t(`auth.phoneLogin.accountRoles.${account.role}`)}
            disabled={phoneLoginChoice.isPending}
            onClick={() => pickChoice(account)}
          />
        ))}

        {phoneLoginChoice.isError && (
          <>
            <ApiErrorList error={phoneLoginChoice.error} labelFor={() => null} />
            <button type="button" onClick={restartFromChoices} className="text-sm font-medium text-primary hover:opacity-70">
              {t('auth.phoneLogin.changeNumber')}
            </button>
          </>
        )}
      </div>
    );
  }

  if (step === 'phone') {
    return (
      <form
        className="mt-6 flex flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          requestCode();
        }}
      >
        <PhoneNumberField
          label={t('auth.phoneLogin.phoneLabel')}
          value={phone}
          onChange={setPhone}
          error={phoneError}
          hint={t('auth.phoneLogin.phoneHint')}
          locale={locale}
          autoFocus
        />

        {sendCode.isError && <PhoneReasonNotice error={sendCode.error} phone={phone} />}

        <Button type="submit" disabled={sendCode.isPending} className="w-full justify-center py-3">
          {sendCode.isPending ? t('auth.phoneLogin.sending') : t('auth.phoneLogin.sendCode')}
        </Button>
      </form>
    );
  }

  return (
    <form
      className="mt-6 flex flex-col gap-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submitCode();
      }}
    >
      <div className="rounded-btn border border-line bg-surface px-4 py-3 text-sm text-ink-soft">
        {t('auth.phoneLogin.codeSentTo')}{' '}
        <span dir="ltr" className="font-semibold text-ink">
          {internationalPhone}
        </span>
        <button type="button" onClick={backToPhone} className="ms-2 font-medium text-primary hover:opacity-70">
          {t('auth.phoneLogin.changeNumber')}
        </button>
        <p className="mt-1 text-xs">{t('auth.phoneLogin.codeSentHint')}</p>
      </div>

      <OtpCodeField label={t('auth.phoneLogin.codeLabel')} value={code} onChange={setCode} onComplete={submitCode} />

      <label className="flex items-center gap-2 text-sm text-ink-soft">
        <input
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="h-4 w-4 rounded border-line text-primary focus:ring-primary/30"
        />
        {t('auth.rememberMe')}
      </label>

      {phoneLogin.isError && <ApiErrorList error={phoneLogin.error} labelFor={(path) => PHONE_FIELD_LABELS[path] ?? path} />}
      {sendCode.isError && <ApiErrorList error={sendCode.error} labelFor={(path) => PHONE_FIELD_LABELS[path] ?? path} />}

      <Button type="submit" disabled={phoneLogin.isPending || code.length !== OTP_LENGTH} className="w-full justify-center py-3">
        {phoneLogin.isPending ? t('auth.submitting') : t('auth.phoneLogin.verify')}
      </Button>

      <button
        type="button"
        onClick={requestCode}
        disabled={secondsLeft > 0 || sendCode.isPending}
        className="text-center text-sm font-medium text-primary transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:text-ink-soft disabled:opacity-100"
      >
        {secondsLeft > 0
          ? t('auth.phoneLogin.resendIn').replace('{seconds}', secondsLeft)
          : sendCode.isPending
            ? t('auth.phoneLogin.sending')
            : t('auth.phoneLogin.resend')}
      </button>
    </form>
  );
}

function AccountButton({ name, avatar, subtitle, disabled, onClick }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-between gap-3 rounded-btn border border-line bg-white px-4 py-3 text-start transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-50"
    >
      <span className="flex items-center gap-3">
        <Avatar name={name} src={avatar} size="sm" />
        <span className="flex flex-col">
          <span className="text-sm font-semibold text-ink">{name}</span>
          {subtitle && <span className="text-xs text-ink-soft">{subtitle}</span>}
        </span>
      </span>
      <ChevronLeft size={18} className="text-ink-soft ltr:rotate-180" />
    </button>
  );
}
