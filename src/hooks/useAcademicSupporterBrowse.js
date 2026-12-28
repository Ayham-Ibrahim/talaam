import { useInfiniteQuery, useQuery, useMutation } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import { academicSupporterService } from '@/services/academicSupporterService';

const RESULTS_PER_PAGE = 12;

/** تصفّح الداعمين الأكاديميين — حصراً داخل لوحة الطالب الجامعي (راجع التحقق المزدوج في الكنترولر بالباك اند). */
export function useInfiniteAcademicSupporters(filters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.academicSupporters.infiniteList(filters),
    queryFn: ({ pageParam }) => academicSupporterService.search({ ...filters, page: pageParam, per_page: RESULTS_PER_PAGE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.currentPage < lastPage.lastPage ? lastPage.currentPage + 1 : undefined),
  });
}

export function useAcademicSupporterProfile(id) {
  return useQuery({
    queryKey: queryKeys.academicSupporters.detail(id),
    queryFn: () => academicSupporterService.getPublicProfile(id),
    enabled: !!id,
  });
}

export function usePurchaseSupportPackage() {
  return useMutation({
    mutationFn: ({ supportPackageId, couponCode }) => academicSupporterService.purchasePackage(supportPackageId, couponCode),
  });
}

/** شراء باقة دعم عبر رابط مشاركة بلا حساب — راجع GuestSupportPackageCheckoutDrawer */
export function useSendGuestSupportPackageCode(supportPackageId) {
  return useMutation({
    mutationFn: (phone) => academicSupporterService.sendGuestSupportPackageCode(supportPackageId, phone),
  });
}

export function useGuestPurchaseSupportPackage(supportPackageId) {
  return useMutation({
    mutationFn: (payload) => academicSupporterService.guestPurchasePackage(supportPackageId, payload),
  });
}

/** باقة دعم واحدة عبر رابط مشاركة مباشر (صفحة عامة لا تكشف الداعم نفسه) — راجع SupportPackagePublicPage */
export function usePublicSupportPackage(id) {
  return useQuery({
    queryKey: queryKeys.publicSupportPackage.detail(id),
    queryFn: () => academicSupporterService.getPublicSupportPackage(id),
    enabled: !!id,
    retry: false,
  });
}

/** اشتراكات الطالب الجامعي بباقات الدعم الأكاديمي — تُعرَض بتاب "الباقات" إلى جانب باقات المعلمين العادية (تب منفصل) */
export function useMySupportPackagePurchases(enabled = true) {
  return useQuery({
    queryKey: queryKeys.supportPackagePurchases.myList(),
    queryFn: () => academicSupporterService.getMyPurchases(),
    enabled,
  });
}

export function useSupportPackagePurchaseDetail(id) {
  return useQuery({
    queryKey: queryKeys.supportPackagePurchases.detail(id),
    queryFn: () => academicSupporterService.getPurchaseDetail(id),
    enabled: !!id,
    refetchInterval: (query) => (query.state.data?.status === 'pending_payment' ? 2000 : false),
  });
}

export function useDownloadSupportPurchaseInvoice() {
  return useMutation({
    mutationFn: (purchaseId) => academicSupporterService.downloadPurchaseInvoice(purchaseId),
  });
}
