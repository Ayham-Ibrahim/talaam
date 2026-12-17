import { useState } from "react";
import { ArrowDown, ArrowUp, MessageSquarePlus, Trash2, User } from "lucide-react";
import { ApiErrorList, ErrorState, Skeleton, StarRating } from "@/components/ui";
import { Drawer } from "@/components/ui/Drawer";
import { useFeaturedReviews, useReviews } from "@/hooks/useMeta";
import { useAdminTeachers } from "@/hooks/useAdmin";
import {
  useAddFeaturedReview,
  useDeleteFeaturedReview,
  useReorderFeaturedReview,
} from "@/hooks/useAdminSettings";

const FIELD_CLASS =
  "rounded-btn border border-line bg-white p-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

/** "طالب صف 12 — المنهج الوطني" أو ما توفّر منهما فقط — لا سطر إطلاقاً إن غاب الاثنان */
function studentMetaLabel(item) {
  const parts = [];
  if (item.studentGrade) parts.push(`صف ${item.studentGrade}`);
  if (item.curriculumName) parts.push(item.curriculumName);
  return parts.length ? parts.join(" — ") : null;
}

/** الخطوة 1: بحث/فرز عن معلم. الخطوة 2: اختيار أحد تقييماته الحقيقية لإضافته */
function AddFeaturedReviewDrawer({ open, onClose, onAdded, excludedReviewIds }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("rating");
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  const { data: teachersPage, isLoading: teachersLoading } = useAdminTeachers({
    q: search,
    sort,
    status: "verified",
    per_page: 10,
    has_real_reviews: 1,
  });
  const { data: reviews, isLoading: reviewsLoading } = useReviews(selectedTeacher?.id, {
    realOnly: true,
  });
  // بطاقة بلا تعليق مكتوب بتبين كسورة بقسم "ماذا يقول طلابنا" — ما بنعرضها أصلاً كخيار
  const commentedReviews = (reviews ?? []).filter((review) => review.comment?.trim());
  const addReview = useAddFeaturedReview();

  const handleClose = () => {
    setSelectedTeacher(null);
    setSearch("");
    onClose();
  };

  const handleAdd = (reviewId) => {
    addReview.mutate(reviewId, {
      onSuccess: () => {
        setSelectedTeacher(null);
        onAdded();
      },
    });
  };

  return (
    <Drawer open={open} onClose={handleClose} title="إضافة تقييم مميز">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
        {!selectedTeacher ? (
          <>
            <div className="flex flex-col gap-2 text-right">
              <span className="text-xs font-semibold text-ink-soft">الخطوة 1 — ابحث عن المعلم</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="اسم المعلم..."
                className={FIELD_CLASS}
              />
              <select value={sort} onChange={(e) => setSort(e.target.value)} className={FIELD_CLASS}>
                <option value="rating">الأعلى تقييماً</option>
                <option value="reviews">الأكثر تقييمات</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              {teachersLoading ? (
                Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)
              ) : teachersPage?.data?.length ? (
                teachersPage.data.map((teacher) => (
                  <button
                    key={teacher.id}
                    type="button"
                    onClick={() => setSelectedTeacher(teacher)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3 text-right transition-colors hover:border-primary hover:bg-primary/5"
                  >
                    <div>
                      <div className="text-sm font-bold text-ink">{teacher.name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-soft">
                        <StarRating value={teacher.ratingAvg} size={12} />
                        <span>({teacher.reviewsCount} تقييم)</span>
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-line bg-surface p-4 text-center text-xs text-ink-soft">
                  لا يوجد معلمون مطابقون
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 text-right">
              <div>
                <span className="text-xs font-semibold text-ink-soft">الخطوة 2 — اختر التقييم</span>
                <div className="text-sm font-bold text-ink">{selectedTeacher.name}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-surface"
              >
                رجوع
              </button>
            </div>

            {addReview.isError && <ApiErrorList error={addReview.error} labelFor={() => null} />}

            <div className="flex flex-col gap-2">
              {reviewsLoading ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
              ) : commentedReviews.length ? (
                commentedReviews.map((review) => {
                  const alreadyAdded = excludedReviewIds.has(review.id);
                  return (
                    <div key={review.id} className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 text-right">
                      <div className="flex items-center justify-between gap-2">
                        <StarRating value={review.rating} size={13} />
                        <span className="text-xs font-semibold text-ink">{review.studentName}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-ink-soft">{review.comment}</p>
                      <button
                        type="button"
                        disabled={alreadyAdded || addReview.isPending}
                        onClick={() => handleAdd(review.id)}
                        className="mt-1 self-start rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                      >
                        {alreadyAdded ? "مضاف مسبقاً" : "إضافة هذا التقييم"}
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="rounded-xl border border-dashed border-line bg-surface p-4 text-center text-xs text-ink-soft">
                  لا توجد تقييمات ظاهرة لهذا المعلم بعد
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </Drawer>
  );
}

/**
 * إدارة قسم "ماذا يقول طلابنا" بالصفحة الرئيسية — بديل التقييمات الوهمية
 * الثابتة سابقاً. الأدمن يبحث عن معلم (بفلتر الأعلى تقييماً/الأكثر تقييمات)
 * ثم يختار أحد تقييماته الحقيقية ليظهر هنا. القائمة فاضية = القسم لا يظهر
 * إطلاقاً بالصفحة العامة (لا بيانات بديلة ثابتة).
 */
export function FeaturedReviewsManager() {
  const { data: items, isLoading, isError, refetch } = useFeaturedReviews();
  const deleteItem = useDeleteFeaturedReview();
  const reorderItem = useReorderFeaturedReview();
  const [pendingId, setPendingId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleDelete = (id) => {
    setPendingId(id);
    deleteItem.mutate(id, { onSettled: () => setPendingId(null) });
  };

  const handleReorder = (id, direction) => {
    setPendingId(id);
    reorderItem.mutate({ id, direction }, { onSettled: () => setPendingId(null) });
  };

  const excludedReviewIds = new Set((items ?? []).map((item) => item.reviewId));

  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-4 text-right">
        <div>
          <h2 className="text-sm font-bold text-ink">تقييمات مميزة — "ماذا يقول طلابنا"</h2>
          <p className="mt-1 text-xs text-ink-soft">
            اختر تقييمات حقيقية لمعلمين موثّقين لتظهر بهذا القسم بالصفحة الرئيسية — فاضي = القسم لا يظهر إطلاقاً
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <MessageSquarePlus size={18} />
          إضافة تقييم
        </button>
      </div>

      <div className="mt-4">
        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-2xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-sm text-ink-soft">
            لا توجد تقييمات مضافة بعد — القسم لا يظهر بالصفحة الرئيسية حالياً
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => (
              <div key={item.id} className="group relative flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 text-right">
                <div className="flex items-center justify-between">
                  <StarRating value={item.rating} size={13} />
                  <span className="text-xs font-bold text-ink">{item.teacherName}</span>
                </div>
                {item.comment && <p className="text-xs leading-relaxed text-ink-soft">{item.comment}</p>}
                <div className="mt-auto flex items-center gap-1.5 text-[11px] text-ink-soft">
                  <User size={12} />
                  <span>{item.studentName}</span>
                  {studentMetaLabel(item) && <span>— {studentMetaLabel(item)}</span>}
                </div>

                <div className="absolute inset-0 flex items-start justify-between bg-black/0 p-2 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={pendingId === item.id}
                    aria-label="حذف"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent-pink shadow-md disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleReorder(item.id, "up")}
                      disabled={pendingId === item.id || i === 0}
                      aria-label="نقل للأعلى"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-md disabled:opacity-30"
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReorder(item.id, "down")}
                      disabled={pendingId === item.id || i === items.length - 1}
                      aria-label="نقل للأسفل"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-md disabled:opacity-30"
                    >
                      <ArrowDown size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AddFeaturedReviewDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onAdded={() => setIsDrawerOpen(false)}
        excludedReviewIds={excludedReviewIds}
      />
    </div>
  );
}
