import { useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Trash2 } from "lucide-react";
import { ApiErrorList, ErrorState, Skeleton } from "@/components/ui";
import { useHeroImages } from "@/hooks/useMeta";
import { useUploadHeroImage, useUpdateHeroImage, useDeleteHeroImage, useReorderHeroImage } from "@/hooks/useAdminSettings";
import { HeroImageFormModal } from "./HeroImageFormModal";

/**
 * إدارة صور/ويدجيتات الهيرو العائمة بالصفحة الرئيسية — جزء من محرّر محتوى
 * الصفحة الرئيسية بالداشبورد. كل عنصر إما "صورة عادية" (السلوك الأصلي) أو
 * نمط تفاعلي ("عرض خاص" — بطاقة باقة حقيقية تُختار من هنا). لازم تضل صورة
 * واحدة على الأقل دائماً — زر الحذف معطَّل هنا لو ما تبقى غير عنصر واحد
 * (ومرفوض أيضاً من السيرفر كطبقة حماية ثانية، راجع HeroImageController::destroy)
 * لأن الواجهة العامة ما عاد عندها أي شريحة افتراضية مدمجة تظهر بديلاً لو
 * فضيت القائمة بالكامل.
 * فورم الإضافة/التعديل مودال مستقل (HeroImageFormModal) — هذا المكوّن فقط
 * يعرض القائمة ويمرّر بيانات الحفظ للسيرفر.
 */
export function HeroImagesManager() {
  const { data: images, isLoading, isError, refetch } = useHeroImages();
  const uploadImage = useUploadHeroImage();
  const updateImage = useUpdateHeroImage();
  const deleteImage = useDeleteHeroImage();
  const reorderImage = useReorderHeroImage();
  const [pendingId, setPendingId] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingImage, setEditingImage] = useState(null); // null = إضافة عنصر جديد

  const openAddForm = () => {
    setEditingImage(null);
    setIsFormOpen(true);
  };

  const openEditForm = (img) => {
    setEditingImage(img);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingImage(null);
  };

  const handleSave = (payload) => {
    if (editingImage) {
      updateImage.mutate({ id: editingImage.id, ...payload }, { onSuccess: closeForm });
    } else {
      uploadImage.mutate(payload, { onSuccess: closeForm });
    }
  };

  const handleDelete = (id) => {
    setPendingId(id);
    deleteImage.mutate(id, { onSettled: () => setPendingId(null) });
  };

  const handleReorder = (id, direction) => {
    setPendingId(id);
    reorderImage.mutate({ id, direction }, { onSettled: () => setPendingId(null) });
  };

  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-4 text-right">
        <div>
          <h2 className="text-sm font-bold text-ink">صور وويدجيتات الهيرو</h2>
          <p className="mt-1 text-xs text-ink-soft">
            أضف عناصر هنا ليعرضها قسم الهيرو بالصفحة الرئيسية — صورة عادية، أو ويدجت تفاعلي (عرض خاص لباقة حقيقية). يجب أن تبقى صورة واحدة على الأقل دائماً
          </p>
          {deleteImage.isError && (
            <ApiErrorList error={deleteImage.error} className="mt-3" />
          )}
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <ImagePlus size={18} />
          إضافة عنصر
        </button>
      </div>

      <div className="mt-4">
        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-2xl" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-sm text-ink-soft">
            لا توجد عناصر مضافة بعد — أضف عنصراً واحداً على الأقل ليظهر قسم الهيرو بالصفحة الرئيسية
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((img, i) => (
              <div key={img.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-surface shadow-card">
                <img src={img.path} alt="" className="h-full w-full object-cover" />
                {img.type === "package_offer" && (
                  <span className="absolute right-2 top-2 rounded-pill bg-primary px-2 py-1 text-[10px] font-bold text-white">
                    عرض خاص{img.package ? `: ${img.package.title}` : ""}
                  </span>
                )}
                {img.type === "campaign_countdown" && (
                  <span className="absolute right-2 top-2 rounded-pill bg-[#F5A623] px-2 py-1 text-[10px] font-bold text-white">
                    حملة{img.campaign?.discountPercent ? ` (خصم ${img.campaign.discountPercent}%)` : ""}
                  </span>
                )}
                {img.type === "subject_picker" && (
                  <span className="absolute right-2 top-2 rounded-pill bg-ink px-2 py-1 text-[10px] font-bold text-white">
                    اختيار مواد ({img.subjectCount ?? 4})
                  </span>
                )}
                {img.type === "featured_teachers" && (
                  <span className="absolute right-2 top-2 rounded-pill bg-accent-pink px-2 py-1 text-[10px] font-bold text-white">
                    معلمون مميزون
                  </span>
                )}
                <div className="absolute inset-0 flex items-start justify-between bg-black/0 p-2 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(img.id)}
                      disabled={pendingId === img.id || images.length <= 1}
                      aria-label="حذف"
                      title={images.length <= 1 ? "يجب أن تبقى صورة هيرو واحدة على الأقل" : "حذف"}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent-pink shadow-md disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(img)}
                      disabled={pendingId === img.id}
                      aria-label="تعديل"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary shadow-md disabled:opacity-50"
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleReorder(img.id, "up")}
                      disabled={pendingId === img.id || i === 0}
                      aria-label="نقل للأعلى"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-md disabled:opacity-30"
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReorder(img.id, "down")}
                      disabled={pendingId === img.id || i === images.length - 1}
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

      {isFormOpen && (
        <HeroImageFormModal
          item={editingImage}
          onSave={handleSave}
          onClose={closeForm}
          isPending={uploadImage.isPending || updateImage.isPending}
          error={uploadImage.isError ? uploadImage.error : updateImage.isError ? updateImage.error : null}
        />
      )}
    </div>
  );
}
