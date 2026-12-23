import { useState } from 'react';
import { ArrowLeftRight, KeyRound, Plus, Users } from 'lucide-react';
import { AddSiblingForm } from '@/components/dashboard/AddSiblingForm';
import { ChangeSiblingPasswordModal } from '@/components/dashboard/ChangeSiblingPasswordModal';
import { ApiErrorList, Avatar, Skeleton } from '@/components/ui';
import { useLoginOptions } from '@/hooks/useAuth';
import { useAddSibling, useSiblingFamily, useSwitchAccount } from '@/hooks/useSiblings';
import { useT } from '@/hooks/useT';

/**
 * قسم "إخوتي" في إعدادات الطالب الأساسي — قائمة الإخوة المضافين، التبديل إلى
 * حساب أيٍّ منهم أو تغيير كلمة مروره، وإضافة أخ جديد (حساب طالب مستقل بلا إيميل
 * يشترك بباقاته بنفسه). مع الدخول بالهاتف لا كلمة مرور للأخ: يختاره الداخل برقم الأساسي بعد الرمز؛
 * وإلا يدخل ببريد الأساسي + كلمة مروره الخاصة.
 * لا يُعرض لحساب أخ (الإضافة مسموحة للحساب الأساسي فقط — SiblingController).
 */
export function SiblingsSection() {
  const t = useT();
  const { data: family, isLoading } = useSiblingFamily();
  const addSibling = useAddSibling();
  const switchAccount = useSwitchAccount();
  const loginOptions = useLoginOptions();
  // أثناء الجلب نفترض البريد (كلمة المرور ظاهرة) — الباك يرفض إضافة بلا كلمة مرور إن كان الهاتف معطّلاً
  const phoneLogin = loginOptions.data?.phone_login === true;

  const [formOpen, setFormOpen] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [passwordChangedFor, setPasswordChangedFor] = useState(null);

  const siblings = (family ?? []).filter((member) => member.is_sibling_account);

  return (
    <div className="rounded-2xl bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-ink">
            <Users size={20} className="text-primary" />
            {t('siblings.title')}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{t(phoneLogin ? 'siblings.hintPhone' : 'siblings.hint')}</p>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
          >
            <Plus size={16} />
            {t('siblings.add')}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {switchAccount.isError && <ApiErrorList error={switchAccount.error} labelFor={() => null} />}
        {passwordChangedFor && (
          <p className="rounded-xl bg-primary/5 px-4 py-2 text-sm text-primary">
            {t('siblings.changePasswordSuccess')}: {passwordChangedFor}
          </p>
        )}

        {isLoading ? (
          <Skeleton className="h-16 rounded-2xl" />
        ) : siblings.length === 0 ? (
          !formOpen && <p className="text-sm text-ink-soft">{t('siblings.empty')}</p>
        ) : (
          siblings.map((sibling) => (
            <div
              key={sibling.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Avatar name={sibling.name} src={sibling.avatar} size="sm" />
                <div className="text-sm font-semibold text-ink">{sibling.name}</div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {!phoneLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordChangedFor(null);
                      setPasswordTarget(sibling);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink-soft hover:bg-line/30 hover:text-ink"
                  >
                    <KeyRound size={15} />
                    {t('siblings.changePassword')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={switchAccount.isPending}
                  onClick={() => switchAccount.mutate(sibling.id)}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  <ArrowLeftRight size={15} />
                  {t('siblings.switchTo')}
                </button>
              </div>
            </div>
          ))
        )}

        {formOpen && <AddSiblingForm mutation={addSibling} phoneLogin={phoneLogin} onClose={() => setFormOpen(false)} />}
      </div>

      {passwordTarget && (
        <ChangeSiblingPasswordModal
          sibling={passwordTarget}
          onClose={() => setPasswordTarget(null)}
          onSaved={() => setPasswordChangedFor(passwordTarget.name)}
        />
      )}
    </div>
  );
}
