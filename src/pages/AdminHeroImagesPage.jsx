import { useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { AdminDashboardLayout } from "@/components/dashboard/admin/AdminDashboardLayout";
import { ApiErrorList, ErrorState, Skeleton } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useHeroImages } from "@/hooks/useMeta";
import { useUploadHeroImage, useDeleteHeroImage, useReorderHeroImage } from "@/hooks/useAdminSettings";

/**
 * إدارة صور الهيرو العائمة بالصفحة الرئيسية (تجربة محلية) — القائمة فاضية
 * افتراضياً فتعرض الواجهة العامة الصورة الأصلية حتى تُرفع صورة من هنا.
 */
export function AdminHeroImagesPage() {
  const { user } = useAuth();
  const { data: images, isLoading, isError, refetch } = useHeroImages();
  const uploadImage = useUploadHeroImage();
  const deleteImage = useDeleteHeroImage();
  const reorderImage = useReorderHeroImage();
  const [pendingId, setPendingId] = useState(null);
  const fileInputRef = useRef(null);

  if (!user) return <Navigate to="/login" replace />;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    uploadImage.mutate(file);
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
    <AdminDashboardLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 text-right">
          <div>
            <h1 className="text-xl font-bold text-ink">صور الهيرو العائمة (تجربة)</h1>
            <p className="mt-1 text-sm text-ink-soft">
              أضف صوراً هنا ليعرضها قسم الهيرو بالصفحة الرئيسية بدل الصورة الافتراضية — فاضية حالياً = الصورة الأصلية تظهر كما هي
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadImage.isPending}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            <ImagePlus size={18} />
            {uploadImage.isPending ? "جارِ الرفع..." : "إضافة صورة"}
          </button>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={handleFileChange} />
        </div>

        {uploadImage.isError && <ApiErrorList error={uploadImage.error} />}

        {isError ? (
          <ErrorState onRetry={refetch} />
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-2xl" />
            ))}
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-ink-soft">
            لا توجد صور مرفوعة بعد — الصفحة الرئيسية تعرض الصورة الافتراضية
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {images.map((img, i) => (
              <div key={img.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-white shadow-card">
                <img src={img.path} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 flex items-start justify-between bg-black/0 p-2 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => handleDelete(img.id)}
                    disabled={pendingId === img.id}
                    aria-label="حذف"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-accent-pink shadow-md disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>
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
    </AdminDashboardLayout>
  );
}
