import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { bookingService, packageService } from '@/services';

export function usePendingBookingRequests() {
  return useQuery({
    queryKey: queryKeys.bookings.list({ status: 'pending_teacher_confirmation' }),
    queryFn: () => bookingService.getPendingRequests(),
  });
}

/** أوقات معلم الباقة المشغولة في اليوم المختار — لعرض "غير متاح" قبل الإرسال في BookingWidget */
export function usePackageBusySlots(packageId, dateISO, studentId = null) {
  return useQuery({
    queryKey: ['packages', packageId, 'busy-slots', dateISO, studentId],
    queryFn: () => packageService.getBusySlots(packageId, dateISO, studentId),
    enabled: !!packageId && !!dateISO,
    staleTime: 30 * 1000,
  });
}

/** أوقات البداية المتاحة لباقة فردية في مدى تواريخ (شهر التقويم المعروض) — BookingWidget */
export function usePackageAvailableSlots(packageId, fromISO, toISO) {
  return useQuery({
    queryKey: ['packages', packageId, 'available-slots', fromISO, toISO],
    queryFn: () => packageService.getAvailableSlots(packageId, fromISO, toISO),
    enabled: !!packageId && !!fromISO && !!toISO,
    staleTime: 30 * 1000,
  });
}

/**
 * Same as usePackageBusySlots, batched over every one of a group package's
 * fixed session dates at once — used to advisory-check the teacher's
 * schedule before letting a student join a group package, since (unlike
 * individual booking) there's no per-date picker step to hang a single
 * check off of; every session date needs checking up front.
 */
export function usePackageBusySlotsForDates(packageId, datesISO) {
  const results = useQueries({
    queries: (datesISO ?? []).map((dateISO) => ({
      queryKey: ['packages', packageId, 'busy-slots', dateISO],
      queryFn: () => packageService.getBusySlots(packageId, dateISO),
      enabled: !!packageId && !!dateISO,
      staleTime: 30 * 1000,
    })),
  });
  return {
    data: results.map((r, i) => ({ dateISO: datesISO[i], busySlots: r.data ?? [] })),
    isLoading: results.some((r) => r.isLoading),
  };
}

/** slots: [{ date: 'YYYY-MM-DD', start_time: 'HH:mm' }, ...] — one entry per session of the package */
export function useRequestIndividualBooking(packageId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ slots, couponCode }) => bookingService.requestIndividualBooking(packageId, slots, couponCode),
    // بطاقة الباقة في ملف المعلم تعرض الحجز الجديد (my_booking) فوراً، ومواعيده لم تعد متاحة
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.teachers.all });
      queryClient.invalidateQueries({ queryKey: ['packages', packageId, 'available-slots'] });
    },
  });
}

/** جلسات إضافية على اشتراك فردي — slots بنفس شكل useRequestIndividualBooking */
export function useRequestBookingExtension(bookingId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slots) => bookingService.requestBookingExtension(bookingId, slots),
    // صفحة الاشتراك تعرض التمديد الجديد تحته، و"مطلوب منك"/الباقات تتحدّث
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

/** المعلم يمدّد اشتراك طالبه — slots بنفس شكل useRequestBookingExtension */
export function useCreateExtensionForStudent(bookingId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slots) => bookingService.createExtensionForStudent(bookingId, slots),
    // تفاصيل الطالب (التمديد المعلَّق) وجلسات المعلم تتحدّث
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useCreateGroupBooking(packageId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (couponCode) => bookingService.createGroupBooking(packageId, couponCode),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.teachers.all }),
  });
}

export function useApproveBookingRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId) => bookingService.approveBookingRequest(bookingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      // يخرج من "مطلوب منك" (رقم القائمة والشريط)، والموافقة تُنشئ جلسات جديدة
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useRejectBookingRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, reason }) => bookingService.rejectBookingRequest(bookingId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      // يخرج من "مطلوب منك" (رقم القائمة والشريط)، والموافقة تُنشئ جلسات جديدة
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useApplyBookingCoupon() {
  return useMutation({
    mutationFn: ({ id, couponCode }) => bookingService.applyBookingCoupon(id, couponCode),
  });
}

export function useCheckoutBooking() {
  return useMutation({
    mutationFn: (bookingId) => bookingService.checkoutBooking(bookingId),
  });
}

export function useDownloadBookingInvoice() {
  return useMutation({
    mutationFn: (bookingId) => bookingService.downloadInvoice(bookingId),
  });
}
