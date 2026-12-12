import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authService } from '@/services/authService';
import { siblingService } from '@/services/siblingService';
import { disconnectEcho } from '@/lib/echo';
import { useAuthStore } from '@/store';
import { trackMetaEvent } from '@/lib/metaPixel';
import { gtmSignUp } from '@/lib/gtm';

/** Current session — components read auth state through this, never the store directly */
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const updateUser = useAuthStore((s) => s.updateUser);
  return { user, isAuthenticated, updateUser };
}

/**
 * user المخزَّن يُلتقط مرة واحدة عند الدخول — أي تعديل يتم من خارج هذا الجهاز (الأدمن
 * يغيّر المنطقة الزمنية أو الاسم، أو المستخدم نفسه من جهاز آخر) لا يصل إليه أبداً، فتُعرَض
 * مثلاً أوقات الجلسات بمنطقة قديمة. نجلب /auth/me عند فتح التطبيق وعند العودة إليه وندمجه
 * فوق النسخة المخزّنة. المفتاح يحمل id المستخدم كي لا تُدمج استجابة حساب سابق (تبديل أخ).
 *
 * قوائم الجلسات تُنسَّق أوقاتها نصاً لحظة الجلب (accountTimeZone في services) وتُخزَّن هكذا
 * في الكاش، فتغيّر المنطقة وحده لا يعيد عرضها — نُبطل الاستعلامات عند تغيّرها فتُجلب بالمنطقة الجديدة.
 */
export function useSyncCurrentUser() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const updateUser = useAuthStore((s) => s.updateUser);
  const { data } = useQuery({
    queryKey: ['me', userId],
    queryFn: () => authService.me(),
    enabled: userId != null,
    refetchOnWindowFocus: true,
    retry: false,
  });

  useEffect(() => {
    const current = useAuthStore.getState().user;
    if (!data || data.id !== current?.id) return;
    const timezoneChanged = data.timezone !== current.timezone;
    updateUser(data);
    if (timezoneChanged) {
      queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'me' });
    }
  }, [data, updateUser, queryClient]);
}

/** الباك اند يُنشئ الحساب ويُعيد توكناً صالحاً فوراً (نفس شكل استجابة login) — دخول تلقائي بلا خطوة تسجيل دخول منفصلة بعد التسجيل */
export function useRegisterStudent() {
  const login = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: (payload) => authService.registerStudent(payload),
    onSuccess: (data) => {
      login({ user: data.user, token: data.token }, true);
      // نفس event_id الذي يرسله السيرفر (Conversions API) — Meta تُبقي حدثاً واحداً
      trackMetaEvent('CompleteRegistration', { content_name: 'student', status: true }, `registration_${data.user.id}`);
      gtmSignUp();
    },
  });
}

/** نفس منطق useRegisterStudent — دخول تلقائي فوراً بعد إنشاء حساب المعلم، بلا خطوة تسجيل دخول منفصلة */
export function useRegisterTeacher() {
  const login = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: (payload) => authService.registerTeacher(payload),
    onSuccess: (data) => {
      login({ user: data.user, token: data.token }, true);
    },
  });
}

export function useLogin() {
  const login = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: ({ email, password }) => authService.login({ email, password }),
    onSuccess: (data, variables) => {
      login({ user: data.user, token: data.token }, variables.rememberMe);
    },
  });
}

/** طرق الدخول المتاحة — تتغير فقط بتغيير إعداد السيرفر، فلا داعي لإعادة جلبها كثيراً */
export function useLoginOptions() {
  return useQuery({
    queryKey: ['login-options'],
    queryFn: () => authService.loginOptions(),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

/** رمز الدخول على واتساب — الخطوة الأولى في الدخول برقم الهاتف */
export function useSendPhoneCode() {
  return useMutation({
    mutationFn: (phone) => authService.sendPhoneCode(phone),
  });
}

/** رمز تسجيل طالب جديد برقمه — يُرسل الرمز بعدها مع بيانات التسجيل */
export function useSendRegisterPhoneCode() {
  return useMutation({
    mutationFn: (phone) => authService.sendRegisterPhoneCode(phone),
  });
}

/** ربط رقم بحساب قديم مسجّل بالبريد: الخطوة الأولى تثبت البريد وكلمة المرور وترسل الرمز */
export function useSendLinkPhoneCode() {
  return useMutation({
    mutationFn: (payload) => authService.sendLinkPhoneCode(payload),
  });
}

/** يربط الرقم ويُدخل صاحبه مباشرة — ومن بعدها يدخل برقمه */
export function useLinkPhone() {
  const login = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: (payload) => authService.linkPhone(payload),
    onSuccess: (data) => {
      login({ user: data.user, token: data.token }, true);
    },
  });
}

/**
 * الرقم بإخوة (accounts): لا تُخزَّن الجلسة هنا — صفحة الدخول تنتقل للوحة فور تخزينها، والداخل لم يختر
 * حسابه بعد. PhoneLoginForm يعرض الحسابات ويخزّن المختار (useChooseLoginAccount).
 * رقم مكرر بين حسابات مستقلة (choices): لا جلسة أصلاً حتى يُختار الحساب (usePhoneLoginChoice).
 */
export function usePhoneLogin() {
  const login = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: ({ phone, code }) => authService.phoneLogin({ phone, code }),
    onSuccess: (data, variables) => {
      if (!data.accounts && !data.choices) login({ user: data.user, token: data.token }, variables.rememberMe);
    },
  });
}

/** الحساب المختار من choices — رده كرد usePhoneLogin، فإن حمل accounts يختار الداخل من عائلته بعدها */
export function usePhoneLoginChoice() {
  const login = useAuthStore((s) => s.login);

  return useMutation({
    mutationFn: ({ ticket, userId }) => authService.phoneLoginChoose({ ticket, userId }),
    onSuccess: (data, variables) => {
      if (!data.accounts) login({ user: data.user, token: data.token }, variables.rememberMe);
    },
  });
}

/**
 * اختيار حساب من العائلة بعد الدخول بالهاتف: الحساب الذي دخل به الرقم يُخزَّن كما هو، وغيره يُبدَّل إليه
 * بتوكن الدخول (يُبطَل في الباك اند) ثم يُخزَّن.
 */
export function useChooseLoginAccount() {
  const login = useAuthStore((s) => s.login);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ session, account }) =>
      account.is_current ? { user: session.user, token: session.token } : siblingService.switchTo(account.id, session.token),
    onSuccess: (data, { rememberMe }) => {
      queryClient.clear();
      login({ user: data.user, token: data.token }, rememberMe);
    },
  });
}

export function useLogout() {
  const clearSession = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    // نُبطل توكن الخادم أولاً بينما هو ما زال في المتجر؛ لو فشل النداء (شبكة
    // أو توكن منتهٍ) نبتلع الخطأ ونُكمل الخروج المحلي على أي حال — best-effort.
    mutationFn: async () => {
      try {
        await authService.logout();
      } catch {
        /* ignore — الخروج المحلي أدناه هو ما يهمّ فعلياً */
      }
    },
    // نجح النداء أو فشل: امسح الجلسة محلياً + كل كاش الاستعلامات (بيانات الطالب
    // المخزَّنة) ثم وجّه صراحةً للصفحة العامة. لا نعتمد على إعادة تصيير
    // ProtectedRoute وحدها — التوجيه فوري ومحدَّد. أي فتح لاحق لصفحة محمية
    // يعيد ProtectedRoute توجيهه إلى /login لأن isAuthenticated أصبح false.
    onSettled: () => {
      disconnectEcho();
      clearSession();
      queryClient.clear();
      navigate('/', { replace: true });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email) => authService.forgotPassword(email),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (payload) => authService.resetPassword(payload),
  });
}
