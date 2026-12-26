import { useEffect, useMemo, useState } from "react";
import { Eye, Search, Send, UserPlus, X } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { SmoothSelect } from "@/components/dashboard/SmoothSelect";
import { Pagination } from "@/components/dashboard/Pagination";
import { useLocationOptions } from "@/components/dashboard/CountryRegionFields";
import { ApiErrorList, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { useAdminTeachers } from "@/hooks/useAdmin";
import { useTaxonomyList } from "@/hooks/useTaxonomy";
import { useGradeOptions } from "@/hooks/useGradeOptions";
import {
  useSendWhatsAppBroadcast,
  useWhatsAppBroadcastLogs,
  useWhatsAppBroadcasts,
  useWhatsAppOptions,
  useWhatsAppPreview,
  useWhatsAppTemplates,
  useWhatsAppUserSearch,
} from "@/hooks/useAdminWhatsApp";
import { NOTIFICATION_LOG_STATUS_STYLES } from "@/mocks/adminNotificationLogs.mock";
import { TEACHER_TYPE_LABELS } from "@/services/teacherService";
import { formatDateTime } from "@/lib/formatters";
import { useT } from "@/hooks/useT";

const NAME_PLACEHOLDER = "{name}";

const AUDIENCES = ["students", "teachers", "specific"];

const EMPTY_FILTERS = {
  teacher_id: "",
  package_id: "",
  course_id: "",
  subscription: "",
  education_type: "",
  curriculum_id: "",
  grade: "",
  country_id: "",
  region_id: "",
  teacher_status: "",
  teacher_type: "",
  registered_from: "",
  registered_to: "",
};

const TEACHER_STATUSES = ["verified", "pending_verification", "active_unverified", "suspended", "rejected", "created", "invited"];

const BROADCAST_STATUS_STYLES = {
  queued: { bg: "#FEF3E2", color: "#B7791F" },
  processing: { bg: "#EAF0FB", color: "#2B4C9B" },
  dispatched: { bg: "#E3F5EC", color: "#2E9E6B" },
  failed: { bg: "#FDEFF2", color: "#B00852" },
};

const inputClass =
  "w-full rounded-lg border border-[#E3E3E3] bg-white px-3 py-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

/** الفلاتر كما يتوقعها الباك (WhatsAppBroadcastFiltersRequest) — بلا الحقول الفارغة ولا فلاتر الدور الآخر */
function buildFilters(audience, filters, selectedUsers) {
  if (audience === "specific") {
    return { audience, user_ids: selectedUsers.map((u) => u.id) };
  }
  const keys =
    audience === "students"
      ? ["teacher_id", "package_id", "course_id", "subscription", "education_type", "curriculum_id", "grade", "country_id", "region_id"]
      : ["teacher_type", "country_id"];
  const result = { audience };
  for (const key of [...keys, "registered_from", "registered_to"]) {
    if (filters[key] !== "") result[key] = filters[key];
  }
  if (audience === "teachers" && filters.teacher_status) result.teacher_statuses = [filters.teacher_status];
  return result;
}

/** t() بلا متغيرات — نعوّض {key} في النص كما في بقية الصفحات */
function fill(text, vars) {
  return Object.entries(vars).reduce((acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)), text);
}

/** نص القالب بعد تعويض {{1}}، {{2}}... بقيم الأدمن — للمعاينة فقط */
function renderTemplateBody(body, variables, values) {
  return body.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/g, (match, name) => values[variables.indexOf(name)] || match);
}

function Field({ label, children, hint }) {
  return (
    <div className="flex flex-col gap-1.5 text-right">
      <label className="text-sm font-semibold text-primary">{label}</label>
      {children}
      {hint && <p className="text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function Card({ title, children, actions }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

function StudentFilters({ filters, setFilter, t }) {
  const { data: teachersData } = useAdminTeachers({ per_page: 500 });
  const { data: options } = useWhatsAppOptions();
  // كل الباقات/الدورات، أو ما يخص المعلم المختار فقط إن اختير
  const ofTeacher = (items = []) => items.filter((item) => !filters.teacher_id || String(item.teacher_id) === filters.teacher_id);
  const withTeacher = (item) => (filters.teacher_id || !item.teacher_name ? item.title : `${item.title} · ${item.teacher_name}`);
  const packages = ofTeacher(options?.packages);
  const courses = ofTeacher(options?.courses);
  const { data: curricula = [] } = useTaxonomyList(filters.education_type === "school" || !filters.education_type ? "curricula" : null);
  const gradeOptions = useGradeOptions(filters.curriculum_id ? Number(filters.curriculum_id) : undefined);
  const location = useLocationOptions(filters.country_id, filters.region_id);
  const any = { value: "", label: t("dashboard.adminWhatsApp.any") };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label={t("dashboard.adminWhatsApp.filters.teacher")} hint={t("dashboard.adminWhatsApp.filters.teacherHint")}>
        <SmoothSelect
          value={filters.teacher_id}
          onChange={(v) => {
            setFilter("teacher_id", v);
            // باقة/دورة معلم آخر لا تجتمع مع هذا المعلم
            const keeps = (items, id) => !v || !id || items?.some((item) => String(item.id) === id && String(item.teacher_id) === v);
            if (!keeps(options?.packages, filters.package_id)) setFilter("package_id", "");
            if (!keeps(options?.courses, filters.course_id)) setFilter("course_id", "");
          }}
          options={[
            any,
            ...(teachersData?.data ?? []).map((teacher) => ({
              value: String(teacher.id),
              label: `${teacher.name} · ${TEACHER_TYPE_LABELS[teacher.type] ?? teacher.type}`,
            })),
          ]}
          placeholder={any.label}
        />
      </Field>
      <Field label={t("dashboard.adminWhatsApp.filters.package")}>
        <SmoothSelect
          value={filters.package_id}
          onChange={(v) => {
            setFilter("package_id", v);
            if (v) setFilter("course_id", "");
          }}
          options={[any, ...packages.map((p) => ({ value: String(p.id), label: withTeacher(p) }))]}
          placeholder={any.label}
        />
      </Field>
      <Field label={t("dashboard.adminWhatsApp.filters.course")}>
        <SmoothSelect
          value={filters.course_id}
          onChange={(v) => {
            setFilter("course_id", v);
            if (v) setFilter("package_id", "");
          }}
          options={[any, ...courses.map((c) => ({ value: String(c.id), label: withTeacher(c) }))]}
          placeholder={any.label}
        />
      </Field>
      <Field label={t("dashboard.adminWhatsApp.filters.subscription")} hint={t("dashboard.adminWhatsApp.filters.subscriptionHint")}>
        <SmoothSelect
          value={filters.subscription}
          onChange={(v) => setFilter("subscription", v)}
          options={[
            any,
            ...["active", "ended", "paid", "pending_payment", "none"].map((value) => ({
              value,
              label: t(`dashboard.adminWhatsApp.subscription.${value}`),
            })),
          ]}
          placeholder={any.label}
        />
      </Field>
      <Field label={t("dashboard.adminWhatsApp.filters.educationType")}>
        <SmoothSelect
          value={filters.education_type}
          onChange={(v) => {
            setFilter("education_type", v);
            if (v !== "school") {
              setFilter("curriculum_id", "");
              setFilter("grade", "");
            }
          }}
          options={[
            any,
            ...["school", "university", "training"].map((value) => ({
              value,
              label: t(`dashboard.adminWhatsApp.educationType.${value}`),
            })),
          ]}
          placeholder={any.label}
        />
      </Field>
      {(filters.education_type === "school" || !filters.education_type) && (
        <>
          <Field label={t("dashboard.adminWhatsApp.filters.curriculum")}>
            <SmoothSelect
              value={filters.curriculum_id}
              onChange={(v) => setFilter("curriculum_id", v)}
              options={[any, ...curricula.map((c) => ({ value: String(c.id), label: c.name_ar }))]}
              placeholder={any.label}
            />
          </Field>
          <Field label={t("dashboard.adminWhatsApp.filters.grade")}>
            <SmoothSelect
              value={filters.grade}
              onChange={(v) => setFilter("grade", v)}
              options={[any, ...gradeOptions.map((g) => ({ value: String(g.value), label: g.label }))]}
              placeholder={any.label}
            />
          </Field>
        </>
      )}
      <Field label={t("dashboard.adminWhatsApp.filters.country")}>
        <SmoothSelect
          value={filters.country_id}
          onChange={(v) => {
            setFilter("country_id", v);
            setFilter("region_id", "");
          }}
          options={[any, ...location.countryOptions.map((o) => ({ value: String(o.value), label: o.label }))]}
          placeholder={any.label}
        />
      </Field>
      {location.hasRegions && (
        <Field label={t("dashboard.adminWhatsApp.filters.region")}>
          <SmoothSelect
            value={filters.region_id}
            onChange={(v) => setFilter("region_id", v)}
            options={[any, ...location.regionOptions.map((o) => ({ value: String(o.value), label: o.label }))]}
            placeholder={any.label}
          />
        </Field>
      )}
    </div>
  );
}

function TeacherFilters({ filters, setFilter, t }) {
  const location = useLocationOptions(filters.country_id, "");
  const any = { value: "", label: t("dashboard.adminWhatsApp.any") };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Field label={t("dashboard.adminWhatsApp.filters.teacherStatus")}>
        <SmoothSelect
          value={filters.teacher_status}
          onChange={(v) => setFilter("teacher_status", v)}
          options={[
            any,
            ...TEACHER_STATUSES.map((value) => ({ value, label: t(`dashboard.adminWhatsApp.teacherStatus.${value}`) })),
          ]}
          placeholder={any.label}
        />
      </Field>
      <Field label={t("dashboard.adminWhatsApp.filters.teacherType")}>
        <SmoothSelect
          value={filters.teacher_type}
          onChange={(v) => setFilter("teacher_type", v)}
          options={[any, ...Object.entries(TEACHER_TYPE_LABELS).map(([value, label]) => ({ value, label }))]}
          placeholder={any.label}
        />
      </Field>
      <Field label={t("dashboard.adminWhatsApp.filters.country")}>
        <SmoothSelect
          value={filters.country_id}
          onChange={(v) => setFilter("country_id", v)}
          options={[any, ...location.countryOptions.map((o) => ({ value: String(o.value), label: o.label }))]}
          placeholder={any.label}
        />
      </Field>
    </div>
  );
}

function SpecificUsersPicker({ selected, onChange, t }) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);

  const { data: results = [], isFetching } = useWhatsAppUserSearch(search, role);
  const selectedIds = new Set(selected.map((u) => u.id));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("dashboard.adminWhatsApp.specific.searchPlaceholder")}
            className={`${inputClass} pr-9`}
          />
        </div>
        <SmoothSelect
          className="sm:w-48"
          value={role}
          onChange={setRole}
          options={[
            { value: "", label: t("dashboard.adminWhatsApp.specific.allRoles") },
            { value: "student", label: t("dashboard.adminWhatsApp.role.student") },
            { value: "teacher", label: t("dashboard.adminWhatsApp.role.teacher") },
          ]}
          placeholder={t("dashboard.adminWhatsApp.specific.allRoles")}
        />
      </div>

      <div className={`max-h-64 overflow-y-auto rounded-xl border border-line ${isFetching ? "opacity-60" : ""}`}>
        {results.length === 0 ? (
          <p className="p-4 text-center text-sm text-ink-soft">{t("dashboard.adminWhatsApp.specific.noResults")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {results.map((user) => (
              <li key={user.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0 text-right">
                  <div className="truncate text-sm font-semibold text-ink">
                    {user.name}{" "}
                    <span className="text-xs font-normal text-ink-soft">· {t(`dashboard.adminWhatsApp.role.${user.role}`)}</span>
                  </div>
                  <div className="text-xs text-ink-soft" dir="ltr">
                    {user.whatsapp_number ? `+${user.whatsapp_number}` : t("dashboard.adminWhatsApp.noNumber")}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={selectedIds.has(user.id)}
                  onClick={() => onChange([...selected, user])}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-primary px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 disabled:cursor-default disabled:border-line disabled:text-ink-soft disabled:hover:bg-transparent"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {selectedIds.has(user.id) ? t("dashboard.adminWhatsApp.specific.added") : t("dashboard.adminWhatsApp.specific.add")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((user) => (
            <span
              key={user.id}
              className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold ${
                user.whatsapp_number ? "bg-[#EAF0FB] text-primary" : "bg-[#FDEFF2] text-accent-pink"
              }`}
              title={user.whatsapp_number ? undefined : t("dashboard.adminWhatsApp.noNumber")}
            >
              {user.name}
              <button type="button" onClick={() => onChange(selected.filter((u) => u.id !== user.id))} aria-label="remove">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function BroadcastLogsModal({ broadcast, onClose, t }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const { data, isLoading, isError, refetch } = useWhatsAppBroadcastLogs(broadcast.id, { page, status });
  const logs = data?.data ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-card" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line p-5">
          <div className="text-right">
            <h3 className="text-base font-bold text-ink">{t("dashboard.adminWhatsApp.logs.title")}</h3>
            <p className="text-xs text-ink-soft" dir="ltr">{broadcast.template}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-soft hover:bg-line/40">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto p-5">
          <SmoothSelect
            className="max-w-xs"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={[
              { value: "", label: t("dashboard.adminWhatsApp.logs.allStatuses") },
              ...Object.entries(NOTIFICATION_LOG_STATUS_STYLES).map(([value, style]) => ({ value, label: style.label })),
            ]}
            placeholder={t("dashboard.adminWhatsApp.logs.allStatuses")}
          />
          {isError ? (
            <ErrorState onRetry={refetch} />
          ) : isLoading ? (
            <Skeleton className="h-40 rounded-2xl" />
          ) : logs.length === 0 ? (
            <EmptyState title={t("dashboard.adminWhatsApp.logs.empty")} />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th className="px-3 py-3 text-right font-bold text-ink">{t("dashboard.adminWhatsApp.logs.recipient")}</th>
                  <th className="px-3 py-3 text-right font-bold text-ink">{t("dashboard.adminWhatsApp.logs.phone")}</th>
                  <th className="px-3 py-3 text-right font-bold text-ink">{t("dashboard.adminWhatsApp.logs.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => {
                  const style = NOTIFICATION_LOG_STATUS_STYLES[log.status] ?? NOTIFICATION_LOG_STATUS_STYLES.queued;
                  return (
                    <tr key={log.id}>
                      <td className="px-3 py-3 text-right text-ink">{log.user?.name ?? "—"}</td>
                      <td className="px-3 py-3 text-right text-ink-soft" dir="ltr">{log.user?.phone ?? "—"}</td>
                      <td className="px-3 py-3 text-right">
                        <span className="inline-flex rounded-pill px-3 py-1 text-xs font-bold" style={{ backgroundColor: style.bg, color: style.color }}>
                          {style.label}
                        </span>
                        {log.status === "failed" && log.error && (
                          <div className="mt-1 max-w-[260px] text-xs text-accent-pink" title={log.error}>{log.error}</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
        </div>
      </div>
    </div>
  );
}

function BroadcastHistory({ t }) {
  const [page, setPage] = useState(1);
  const [openBroadcast, setOpenBroadcast] = useState(null);
  const { data, isLoading, isError, refetch } = useWhatsAppBroadcasts(page);
  const broadcasts = data?.data ?? [];

  return (
    <Card title={t("dashboard.adminWhatsApp.history.title")}>
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : broadcasts.length === 0 ? (
        <EmptyState title={t("dashboard.adminWhatsApp.history.empty")} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="px-3 py-3 text-right font-bold text-ink">{t("dashboard.adminWhatsApp.history.template")}</th>
                <th className="px-3 py-3 text-right font-bold text-ink">{t("dashboard.adminWhatsApp.history.audience")}</th>
                <th className="px-3 py-3 text-center font-bold text-ink">{t("dashboard.adminWhatsApp.history.results")}</th>
                <th className="px-3 py-3 text-center font-bold text-ink">{t("dashboard.adminWhatsApp.history.status")}</th>
                <th className="px-3 py-3 text-right font-bold text-ink">{t("dashboard.adminWhatsApp.history.date")}</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {broadcasts.map((b) => {
                const style = BROADCAST_STATUS_STYLES[b.status] ?? BROADCAST_STATUS_STYLES.queued;
                return (
                  <tr key={b.id}>
                    <td className="px-3 py-3 text-right font-semibold text-ink" dir="ltr">{b.template}</td>
                    <td className="px-3 py-3 text-right text-ink-soft">{t(`dashboard.adminWhatsApp.audience.${b.filters?.audience}`)}</td>
                    <td className="px-3 py-3 text-center text-xs">
                      <span className="text-[#2E9E6B]">{t("dashboard.adminWhatsApp.history.sent")} {b.stats?.sent ?? 0}</span>
                      {" · "}
                      <span className="text-accent-pink">{t("dashboard.adminWhatsApp.history.failed")} {b.stats?.failed ?? 0}</span>
                      {" · "}
                      <span className="text-[#B7791F]">{t("dashboard.adminWhatsApp.history.queued")} {b.stats?.queued ?? 0}</span>
                      {b.skipped_count > 0 && (
                        <div className="text-ink-soft">{t("dashboard.adminWhatsApp.history.skipped")} {b.skipped_count}</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-flex rounded-pill px-3 py-1 text-xs font-bold" style={{ backgroundColor: style.bg, color: style.color }}>
                        {t(`dashboard.adminWhatsApp.broadcastStatus.${b.status}`)}
                      </span>
                      {b.status === "failed" && b.error && <div className="mt-1 text-xs text-accent-pink">{b.error}</div>}
                    </td>
                    <td className="px-3 py-3 text-right text-ink-soft">
                      <div dir="ltr" className="text-right">{formatDateTime(b.created_at)}</div>
                      {b.created_by?.name && <div className="text-xs">{b.created_by.name}</div>}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setOpenBroadcast(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {t("dashboard.adminWhatsApp.history.details")}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4">
        <Pagination page={page} totalPages={data?.totalPages ?? 1} onChange={setPage} />
      </div>
      {openBroadcast && <BroadcastLogsModal broadcast={openBroadcast} onClose={() => setOpenBroadcast(null)} t={t} />}
    </Card>
  );
}

/**
 * رسائل واتساب للمستخدمين — قوالب معتمدة فقط (Meta لا تسمح ببدء محادثة بنص حر). المستلمون:
 * أشخاص بأعينهم، أو كل الطلاب/المعلمين مع فلاتر تجتمع معاً.
 */
export function AdminWhatsAppBroadcastsPage() {
  const t = useT();
  const [audience, setAudience] = useState("students");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [templateKey, setTemplateKey] = useState("");
  const [parameters, setParameters] = useState([]);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState(null);

  const templatesQuery = useWhatsAppTemplates();
  const preview = useWhatsAppPreview();
  const send = useSendWhatsAppBroadcast();

  const templates = templatesQuery.data ?? [];
  const template = templates.find((tpl) => `${tpl.name}|${tpl.language}` === templateKey) ?? null;
  const requestFilters = useMemo(() => buildFilters(audience, filters, selectedUsers), [audience, filters, selectedUsers]);
  const filtersKey = JSON.stringify(requestFilters);
  const previewIsFresh = preview.data && preview.variables && JSON.stringify(preview.variables) === filtersKey;

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  // نتيجة معاينة قديمة لا تصلح بعد تغيير الفلاتر — والتأكيد يُلغى معها
  useEffect(() => setConfirming(false), [filtersKey, templateKey]);

  const selectTemplate = (key) => {
    setTemplateKey(key);
    const next = templates.find((tpl) => `${tpl.name}|${tpl.language}` === key);
    setParameters((next?.variables ?? []).map(() => ""));
  };

  const canSend =
    template &&
    !template.unsupported_reason &&
    parameters.every((p) => p.trim() !== "") &&
    (audience !== "specific" || selectedUsers.length > 0);

  const handleSend = () => {
    send.mutate(
      {
        template: template.name,
        language: template.language,
        parameter_format: template.parameter_format,
        // متغيرات بأسماء تُرسل اسم => قيمة، والمرقّمة قائمة بالترتيب
        parameters:
          template.parameter_format === "NAMED"
            ? Object.fromEntries(template.variables.map((name, i) => [name, parameters[i]]))
            : parameters,
        filters: requestFilters,
      },
      {
        onSuccess: () => {
          setConfirming(false);
          setNotice(t("dashboard.adminWhatsApp.sentNotice"));
          preview.reset();
        },
      },
    );
  };

  // أخطاء 422 تحمل سببها في errors (الرسالة العامة يضعها bootstrap/app.php) — واتساب غير مفعّل مثلاً
  const templatesError = templatesQuery.isError
    ? Object.values(templatesQuery.error?.errors ?? {}).flat()[0] || templatesQuery.error?.message || t("dashboard.adminWhatsApp.templatesError")
    : null;

  return (
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="text-right">
          <h1 className="text-xl font-bold text-ink">{t("dashboard.adminWhatsApp.title")}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t("dashboard.adminWhatsApp.subtitle")}</p>
        </div>

        {notice && (
          <div className="flex items-center justify-between rounded-xl bg-[#E3F5EC] px-4 py-3 text-sm font-semibold text-[#2E9E6B]">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <Card title={t("dashboard.adminWhatsApp.recipientsTitle")}>
          <div className="mb-5 flex flex-wrap gap-2">
            {AUDIENCES.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setAudience(key)}
                className={`rounded-pill border px-4 py-2 text-sm font-bold transition-colors ${
                  audience === key ? "border-primary bg-primary text-white" : "border-line bg-white text-ink-soft hover:border-primary/50 hover:text-ink"
                }`}
              >
                {t(`dashboard.adminWhatsApp.audience.${key}`)}
              </button>
            ))}
          </div>

          {audience === "specific" ? (
            <SpecificUsersPicker selected={selectedUsers} onChange={setSelectedUsers} t={t} />
          ) : (
            <div className="flex flex-col gap-4">
              {audience === "students" ? (
                <StudentFilters filters={filters} setFilter={setFilter} t={t} />
              ) : (
                <TeacherFilters filters={filters} setFilter={setFilter} t={t} />
              )}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label={t("dashboard.adminWhatsApp.filters.registeredFrom")}>
                  <input type="date" value={filters.registered_from} onChange={(e) => setFilter("registered_from", e.target.value)} className={inputClass} />
                </Field>
                <Field label={t("dashboard.adminWhatsApp.filters.registeredTo")}>
                  <input type="date" value={filters.registered_to} onChange={(e) => setFilter("registered_to", e.target.value)} className={inputClass} />
                </Field>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => setFilters(EMPTY_FILTERS)}
                    className="rounded-lg border border-line px-4 py-3 text-sm font-semibold text-ink-soft hover:border-primary/50 hover:text-ink"
                  >
                    {t("dashboard.adminWhatsApp.resetFilters")}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => preview.mutate(requestFilters)}
                disabled={preview.isPending || (audience === "specific" && selectedUsers.length === 0)}
                className="rounded-lg border border-primary bg-[#EDF0F5] px-4 py-2.5 text-sm font-bold text-primary hover:bg-primary/10 disabled:opacity-50"
              >
                {preview.isPending ? t("dashboard.adminWhatsApp.previewing") : t("dashboard.adminWhatsApp.previewButton")}
              </button>
              {previewIsFresh && (
                <p className="text-sm text-ink">
                  {fill(t("dashboard.adminWhatsApp.previewResult"), {
                    total: preview.data.total,
                    reachable: preview.data.reachable,
                    unreachable: preview.data.unreachable,
                  })}
                </p>
              )}
              {preview.data && !previewIsFresh && (
                <p className="text-xs text-ink-soft">{t("dashboard.adminWhatsApp.previewStale")}</p>
              )}
            </div>
            {previewIsFresh && preview.data.sample.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {preview.data.sample.map((u) => (
                  <span
                    key={u.id}
                    className={`rounded-pill px-2.5 py-1 text-xs ${u.has_whatsapp ? "bg-[#F2F4F8] text-ink" : "bg-[#FDEFF2] text-accent-pink"}`}
                  >
                    {u.name}
                  </span>
                ))}
                {preview.data.total > preview.data.sample.length && (
                  <span className="px-1 py-1 text-xs text-ink-soft">
                    {fill(t("dashboard.adminWhatsApp.andMore"), { count: preview.data.total - preview.data.sample.length })}
                  </span>
                )}
              </div>
            )}
            <ApiErrorList error={preview.error} />
          </div>
        </Card>

        <Card title={t("dashboard.adminWhatsApp.messageTitle")}>
          {templatesError ? (
            <p className="rounded-xl bg-[#FDEFF2] px-4 py-3 text-sm text-accent-pink">{templatesError}</p>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="flex flex-col gap-4">
                <Field label={t("dashboard.adminWhatsApp.template")} hint={t("dashboard.adminWhatsApp.templateHint")}>
                  <SmoothSelect
                    value={templateKey}
                    onChange={selectTemplate}
                    options={templates.map((tpl) => ({
                      value: `${tpl.name}|${tpl.language}`,
                      label: `${tpl.name} (${tpl.language})${tpl.unsupported_reason ? ` — ${t("dashboard.adminWhatsApp.unsupported")}` : ""}`,
                    }))}
                    placeholder={templatesQuery.isLoading ? t("dashboard.adminWhatsApp.loadingTemplates") : t("dashboard.adminWhatsApp.pickTemplate")}
                  />
                </Field>
                {template?.unsupported_reason && (
                  <p className="rounded-xl bg-[#FEF3E2] px-4 py-3 text-sm text-[#B7791F]">
                    {fill(t("dashboard.adminWhatsApp.unsupportedReason"), { reason: template.unsupported_reason })}
                  </p>
                )}
                {template && !template.unsupported_reason &&
                  parameters.map((value, i) => (
                    <Field
                      key={i}
                      label={fill(t("dashboard.adminWhatsApp.variable"), { n: template.variables[i] })}
                      hint={i === 0 ? t("dashboard.adminWhatsApp.nameHint") : undefined}
                    >
                      <textarea
                        rows={2}
                        value={value}
                        onChange={(e) => setParameters((prev) => prev.map((p, j) => (j === i ? e.target.value : p)))}
                        className={inputClass}
                      />
                    </Field>
                  ))}
              </div>

              {template && (
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-semibold text-primary">{t("dashboard.adminWhatsApp.messagePreview")}</span>
                  <div className="rounded-2xl bg-[#E7F5E9] p-4">
                    <div className="whitespace-pre-wrap rounded-xl bg-white p-4 text-sm leading-7 text-ink shadow-sm">
                      {template.header && <div className="mb-2 font-bold">{template.header}</div>}
                      {renderTemplateBody(template.body, template.variables, parameters.map((p) => p.replaceAll(NAME_PLACEHOLDER, t("dashboard.adminWhatsApp.sampleName"))))}
                      {template.footer && <div className="mt-2 text-xs text-ink-soft">{template.footer}</div>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5">
            {confirming ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#FEF3E2] px-4 py-3">
                <p className="flex-1 text-sm font-semibold text-[#B7791F]">
                  {previewIsFresh
                    ? fill(t("dashboard.adminWhatsApp.confirmWithCount"), { count: preview.data.reachable })
                    : t("dashboard.adminWhatsApp.confirm")}
                </p>
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={send.isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {send.isPending ? t("dashboard.adminWhatsApp.sending") : t("dashboard.adminWhatsApp.confirmSend")}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink-soft">
                  {t("dashboard.adminWhatsApp.cancel")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  setConfirming(true);
                  if (!previewIsFresh) preview.mutate(requestFilters);
                }}
                disabled={!canSend}
                className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {t("dashboard.adminWhatsApp.send")}
              </button>
            )}
            <ApiErrorList error={send.error} />
          </div>
        </Card>

        <BroadcastHistory t={t} />
      </div>
    </AdminDashboardLayout>
  );
}
