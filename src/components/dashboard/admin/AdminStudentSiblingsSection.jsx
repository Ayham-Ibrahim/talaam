import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { AddSiblingForm } from '@/components/dashboard/AddSiblingForm';
import { Avatar, Skeleton } from '@/components/ui';
import { useAdminAddSibling, useAdminStudentSiblings } from '@/hooks/useAdminStudents';
import { useLoginOptions } from '@/hooks/useAuth';
import { useT } from '@/hooks/useT';

/**
 * قسم الإخوة في صفحة الطالب لدى الأدمن — كل حسابات العائلة (الأساسي أولاً) مع رابط لملف كل منهم،
 * وإضافة أخ بنفس نموذج الطالب (AddSiblingForm). الأخ يُربط بأساسي العائلة ولو أُضيف من ملف أخ.
 * حساب الزائر لا عائلة له — يرفض الباك اند الإضافة إليه برسالة تظهر في النموذج.
 */
export function AdminStudentSiblingsSection({ studentId }) {
  const t = useT();
  const { data: family, isLoading } = useAdminStudentSiblings(studentId);
  const addSibling = useAdminAddSibling(studentId);
  const loginOptions = useLoginOptions();
  const phoneLogin = loginOptions.data?.phone_login === true;

  const [formOpen, setFormOpen] = useState(false);
  const [addedName, setAddedName] = useState(null);

  // الأساسي وحده = لا إخوة
  const hasSiblings = (family ?? []).some((member) => member.is_sibling_account);

  return (
    <div className="rounded-2xl bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-ink">
            <Users size={20} className="text-primary" />
            {t('dashboard.adminStudentDetail.siblings.title')}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            {t(phoneLogin ? 'dashboard.adminStudentDetail.siblings.hintPhone' : 'dashboard.adminStudentDetail.siblings.hint')}
          </p>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={() => {
              setAddedName(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
          >
            <Plus size={16} />
            {t('dashboard.adminStudentDetail.siblings.add')}
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {addedName && (
          <p className="rounded-xl bg-primary/5 px-4 py-2 text-sm text-primary">
            {t('dashboard.adminStudentDetail.siblings.added')}: {addedName}
          </p>
        )}

        {isLoading ? (
          <Skeleton className="h-16 rounded-2xl" />
        ) : !hasSiblings ? (
          !formOpen && <p className="text-sm text-ink-soft">{t('dashboard.adminStudentDetail.siblings.empty')}</p>
        ) : (
          family.map((member) => {
            const memberStudentId = member.student?.id;
            const isCurrent = String(memberStudentId) === String(studentId);
            return (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={member.name} src={member.avatar_path} size="sm" />
                  <div>
                    <div className="text-sm font-semibold text-ink">{member.name}</div>
                    <div className="flex flex-wrap gap-1.5 text-xs text-ink-soft">
                      {!member.is_sibling_account && <span>{t('dashboard.adminStudentDetail.siblings.primary')}</span>}
                      {isCurrent && <span className="text-primary">({t('dashboard.adminStudentDetail.siblings.current')})</span>}
                    </div>
                  </div>
                </div>
                {!isCurrent && memberStudentId && (
                  <Link
                    to={`/dashboard/admin/students/${memberStudentId}`}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-medium text-primary hover:bg-primary-light"
                  >
                    {t('dashboard.adminStudentDetail.siblings.open')}
                  </Link>
                )}
              </div>
            );
          })
        )}

        {formOpen && (
          <AddSiblingForm
            mutation={addSibling}
            phoneLogin={phoneLogin}
            onAdded={(sibling) => setAddedName(sibling?.name)}
            onClose={() => setFormOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
