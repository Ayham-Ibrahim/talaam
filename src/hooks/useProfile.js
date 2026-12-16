import { useMutation, useQueryClient } from '@tanstack/react-query';
import { profileService } from '@/services/profileService';
import { useAuth } from '@/hooks/useAuth';

/**
 * يحدّث user.avatar/user.avatar_path المخزَّن فوراً بعد الرفع بلا إعادة تسجيل
 * دخول. يُحدَّث الحقلان فقط عمداً — UserResource لا يحمّل teacher/student
 * (whenLoaded)، فدمج الرد كاملاً كان سيمسح user.teacherType الموجود بالفعل.
 */
export function useUploadAvatar() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: (file) => profileService.uploadAvatar(file),
    onSuccess: (data) => updateUser({ avatar_path: data.avatar_path, avatar: data.avatar_path }),
  });
}

/** يعيد الحساب فوراً للصورة الافتراضية (أحرف الاسم الأولى) بلا إعادة تسجيل دخول — نفس منطق useUploadAvatar أعلاه */
export function useDeleteAvatar() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: () => profileService.deleteAvatar(),
    onSuccess: () => updateUser({ avatar_path: null, avatar: null }),
  });
}

/** يحدّث بيانات الحساب الأساسية (اسم/هاتف/واتساب/جنس/منطقة زمنية) فوراً في المتجر بلا إعادة تسجيل دخول */
export function useUpdateProfile() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: (payload) => profileService.updateProfile(payload),
    onSuccess: (data) =>
      updateUser({ name: data.name, phone: data.phone, email: data.email, timezone: data.timezone, timezone_auto: data.timezone_auto }),
  });
}

/** رمز واتساب على الرقم الجديد — الرقم لا يتغير إلا بتأكيده (useConfirmPhoneChange) */
export function useSendPhoneChangeCode() {
  return useMutation({
    mutationFn: (phone) => profileService.sendPhoneChangeCode(phone),
  });
}

export function useConfirmPhoneChange() {
  const { updateUser } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => profileService.confirmPhoneChange(payload),
    onSuccess: (data) => {
      updateUser({ phone: data.phone });
      // ملف المعلم يعرض الرقم من teacher.user.phone لا من المتجر
      queryClient.invalidateQueries({ queryKey: ['teachers', 'my-detail'] });
    },
  });
}

/** لا يُحدّث المتجر — الباك يُبطل كل الجلسات الأخرى فقط، الجلسة الحالية تبقى صالحة بلا أي تغيير محلي */
export function useUpdatePassword() {
  return useMutation({
    mutationFn: (payload) => profileService.updatePassword(payload),
  });
}
