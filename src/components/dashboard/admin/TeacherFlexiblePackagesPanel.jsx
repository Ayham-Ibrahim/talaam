import { useState } from "react";
import { Plus, X } from "lucide-react";
import { ApiErrorList, EmptyState, Skeleton } from "@/components/ui";
import {
  useCreateTeacherFlexiblePackage,
  useTeacherFlexiblePackages,
} from "@/hooks/useAdminListings";
import { useTaxonomyList } from "@/hooks/useTaxonomy";
import { useT } from "@/hooks/useT";
import { formatPrice } from "@/lib/currency";
import { calculateStudentPrice, DEFAULT_MARGIN_PERCENT } from "@/lib/pricing";
import { TEACHER_PACKAGE_STATUS_STYLES } from "@/mocks/teacherDashboard.mock";

const INPUT =
  "w-full rounded-btn border border-line bg-white p-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

const k = "dashboard.adminTeacherDetail.flexiblePackages";

function Field({ label, hint, children }) {
  return (
    <label className="flex flex-col gap-1.5 text-right">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

function FlexiblePackageModal({ teacherId, teacher, onClose, onCreated }) {
  const t = useT();
  // مواد المعلم من ملفه أولاً — بلا مواد في ملفه: كل المواد
  const teacherSubjects = teacher?.subjects ?? [];
  const { data: allSubjects } = useTaxonomyList("subjects");
  const subjectOptions = teacherSubjects.length
    ? teacherSubjects
    : (allSubjects ?? []).map((s) => ({ id: s.id, name: s.name_ar }));

  const [form, setForm] = useState({
    title: t(`${k}.defaultTitle`),
    description: t(`${k}.defaultDescription`),
    subject_id: teacherSubjects.length === 1 ? String(teacherSubjects[0].id) : "",
    sessions_count: "1",
    max_sessions: "10",
    teacher_price: "",
    platform_margin_percent: String(DEFAULT_MARGIN_PERCENT),
  });
  const create = useCreateTeacherFlexiblePackage(teacherId);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const min = Number(form.sessions_count);
  const max = Number(form.max_sessions);
  const price = Number(form.teacher_price);
  const margin = Number(form.platform_margin_percent);
  const rangeValid = min >= 1 && max >= min;
  const canSubmit =
    form.title.trim() && form.subject_id && rangeValid && price > 0 && form.platform_margin_percent !== "" && margin >= 0;
  const preview = price > 0 && margin >= 0 ? calculateStudentPrice(price, margin) : null;

  const onSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    create.mutate(
      {
        title: form.title.trim(),
        description: form.description.trim() || null,
        subject_id: Number(form.subject_id),
        sessions_count: min,
        max_sessions: max,
        teacher_price: price,
        platform_margin_percent: margin,
        curriculum_ids: (teacher?.curricula ?? []).map((c) => c.id),
      },
      {
        onSuccess: () => {
          onCreated();
          onClose();
        },
      },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            aria-label={t(`${k}.cancel`)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-line/40 hover:text-ink"
          >
            <X size={18} />
          </button>
          <h3 className="flex-1 text-center text-lg font-bold text-ink">{t(`${k}.add`)}</h3>
          <span className="w-8" />
        </div>

        <form className="grid grid-cols-1 gap-4 overflow-y-auto sm:grid-cols-2" onSubmit={onSubmit}>
          <Field label={t(`${k}.title`)}>
            <input className={INPUT} value={form.title} onChange={set("title")} maxLength={180} />
          </Field>
          <Field label={t(`${k}.subject`)}>
            <select className={INPUT} value={form.subject_id} onChange={set("subject_id")}>
              <option value="">—</option>
              {subjectOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t(`${k}.minSessions`)}>
            <input type="number" min={1} max={200} className={INPUT} value={form.sessions_count} onChange={set("sessions_count")} />
          </Field>
          <Field label={t(`${k}.maxSessions`)}>
            <input type="number" min={1} max={200} className={INPUT} value={form.max_sessions} onChange={set("max_sessions")} />
          </Field>
          {!rangeValid && <span className="text-right text-xs text-accent-pink sm:col-span-2">{t(`${k}.invalidRange`)}</span>}

          <Field label={t(`${k}.teacherPrice`)}>
            <input type="number" min={1} step="0.01" className={INPUT} value={form.teacher_price} onChange={set("teacher_price")} />
          </Field>
          <Field
            label={t(`${k}.margin`)}
            hint={preview ? `${t(`${k}.studentPricePreview`)}: ${formatPrice(preview.studentPrice, "AED")}` : null}
          >
            <input type="number" min={0} step="0.01" className={INPUT} value={form.platform_margin_percent} onChange={set("platform_margin_percent")} />
          </Field>

          <div className="sm:col-span-2">
            <Field label={t(`${k}.description`)}>
              <textarea className={INPUT} rows={3} value={form.description} onChange={set("description")} maxLength={2000} />
            </Field>
          </div>

          <p className="text-right text-xs text-ink-soft sm:col-span-2">{t(`${k}.note`)}</p>

          {create.isError && (
            <div className="sm:col-span-2">
              <ApiErrorList error={create.error} labelFor={() => null} />
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit || create.isPending}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50 sm:col-span-2"
          >
            <Plus size={16} />
            {create.isPending ? t(`${k}.creating`) : t(`${k}.create`)}
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * الباقات الحرة العامة لهذا المعلم، وإضافة واحدة باسمه — تُعتمد فوراً بأيام توفّره،
 * والمعلم يعدّلها لاحقاً كأي باقة معتمدة. يُشترط معلم موثّق وليس مركزاً تدريبياً.
 */
export function TeacherFlexiblePackagesPanel({ teacherId, teacher }) {
  const t = useT();
  const { data: packages, isLoading } = useTeacherFlexiblePackages(teacherId);
  const [showModal, setShowModal] = useState(false);
  const [created, setCreated] = useState(false);

  const canCreate = teacher?.status === "verified" && teacher?.type !== "training_center";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-right">
          <h2 className="text-lg font-bold text-ink">{t(`${k}.heading`)}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t(`${k}.subtitle`)}</p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setCreated(false);
              setShowModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
          >
            <Plus size={16} />
            {t(`${k}.add`)}
          </button>
        )}
      </div>

      {!canCreate && (
        <div className="rounded-2xl bg-line/30 px-4 py-3 text-right text-sm text-ink-soft">{t(`${k}.notEligible`)}</div>
      )}

      {created && (
        <div className="rounded-2xl bg-success-light px-4 py-3 text-right text-sm font-medium text-success">{t(`${k}.created`)}</div>
      )}

      {isLoading ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : !packages?.length ? (
        <EmptyState title={t(`${k}.empty`)} />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-line text-right">
                {["title", "subject", "sessions", "teacherPrice", "status"].map((col) => (
                  <th key={col} className="px-4 py-3 font-bold text-ink">
                    {t(`${k}.cols.${col}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {packages.map((p) => {
                const status = TEACHER_PACKAGE_STATUS_STYLES[p.status];
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-ink">{p.title}</td>
                    <td className="px-4 py-3 text-ink-soft">{p.subject ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {p.sessions_count}–{p.max_sessions}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{formatPrice(p.teacher_price, "AED")}</td>
                    <td className="px-4 py-3">
                      <span
                        className="rounded-full px-3 py-1 text-xs font-bold"
                        style={{ backgroundColor: status?.bg, color: status?.color }}
                      >
                        {status?.label ?? p.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <FlexiblePackageModal
          teacherId={teacherId}
          teacher={teacher}
          onClose={() => setShowModal(false)}
          onCreated={() => setCreated(true)}
        />
      )}
    </section>
  );
}
