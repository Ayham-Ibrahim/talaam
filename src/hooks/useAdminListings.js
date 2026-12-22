import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { adminListingsService } from '@/services/adminListingsService';
import { bookingService, enrollmentService } from '@/services';

export function useAdminListings(filters = {}, page = 1, perPage = 10) {
  return useQuery({
    queryKey: queryKeys.admin.listings({ ...filters, page, perPage }),
    queryFn: () => adminListingsService.getListings(filters, page, perPage),
    // v5: تبقى الصفحة السابقة معروضة أثناء جلب التالية/نتيجة البحث بدل وميض الهيكل
    placeholderData: keepPreviousData,
  });
}

export function useTeacherFlexiblePackages(teacherId) {
  return useQuery({
    queryKey: ['admin', 'teacher-flexible-packages', String(teacherId)],
    queryFn: () => adminListingsService.getTeacherFlexiblePackages(teacherId),
    enabled: !!teacherId,
  });
}

export function useCreateTeacherFlexiblePackage(teacherId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => adminListingsService.createTeacherFlexiblePackage(teacherId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'teacher-flexible-packages', String(teacherId)] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] });
    },
  });
}

export function useAdminListingDetail(id, kind) {
  return useQuery({
    queryKey: queryKeys.admin.listingDetail(id),
    queryFn: () => adminListingsService.getListingDetail(id, kind),
    enabled: !!id && !!kind,
  });
}

function useInvalidateListing(id) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
    queryClient.invalidateQueries({ queryKey: ['admin', 'listings'] });
    if (id) queryClient.invalidateQueries({ queryKey: queryKeys.admin.listingDetail(id) });
  };
}

export function useApproveListing(id, kind) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: ({ listingId, marginPercent }) => adminListingsService.approveListing(listingId, marginPercent, kind),
    onSuccess: invalidate,
  });
}

export function useRejectListing(id, kind) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: ({ listingId, reason }) => adminListingsService.rejectListing(listingId, reason, kind),
    onSuccess: invalidate,
  });
}

export function useApprovePackagePriceChange(id) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: ({ listingId, marginPercent }) => adminListingsService.approvePackagePriceChange(listingId, marginPercent),
    onSuccess: invalidate,
  });
}

export function useRejectPackagePriceChange(id) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: ({ listingId, reason }) => adminListingsService.rejectPackagePriceChange(listingId, reason),
    onSuccess: invalidate,
  });
}

export function useDisableListing(id, kind) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: ({ listingId, reason }) => adminListingsService.disableListing(listingId, reason, kind),
    onSuccess: invalidate,
  });
}

export function useEnableListing(id, kind) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: ({ listingId }) => adminListingsService.enableListing(listingId, kind),
    onSuccess: invalidate,
  });
}

/** وسم "مميزة" بصري بحت — باقات فقط (لا دورات) */
export function useToggleFeaturedPackage(id) {
  const invalidate = useInvalidateListing(id);
  return useMutation({
    mutationFn: (listingId) => adminListingsService.toggleFeaturedPackage(listingId),
    onSuccess: invalidate,
  });
}

export function useDeletePackageListing() {
  const invalidate = useInvalidateListing();
  return useMutation({
    mutationFn: (id) => adminListingsService.deletePackage(id),
    onSuccess: invalidate,
  });
}

/** Admin books a package on a student's behalf — mirrors CreateManualBookingRequest, always audit-logged on the backend */
export function useCreateManualBooking() {
  return useMutation({
    mutationFn: ({ packageId, payload }) => bookingService.createManualBooking(packageId, payload),
  });
}

/** Admin enrolls a student in a course on their behalf — mirrors CreateManualEnrollmentRequest */
export function useCreateManualEnrollment() {
  return useMutation({
    mutationFn: ({ courseId, payload }) => enrollmentService.createManualEnrollment(courseId, payload),
  });
}
