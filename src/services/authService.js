import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { findMockAccount } from '@/mocks/auth.mock';

/**
 * Real backend nests teacher_type under user.teacher.teacher_type, but the rest
 * of the app (originally built against the mock shape in auth.mock.js) reads a
 * flat user.teacherType — e.g. TeacherPackagesPage's package-vs-course branch.
 * Same story for the avatar: backend field is avatar_path, dashboard headers read
 * user.avatar. Enrich rather than replace so user.teacher.id (also consumed
 * elsewhere) and the raw avatar_path still work. Exported so useUploadAvatar can
 * re-derive the same shape after a successful upload without a full re-login.
 */
export function withTeacherType(user) {
  if (!user) return user;
  return { ...user, teacherType: user.teacher?.teacher_type ?? null, avatar: user.avatar_path ?? null };
}

function withLoginSession(session) {
  return {
    ...session,
    user: withTeacherType(session.user),
    accounts: session.accounts ? session.accounts.map(withTeacherType) : null,
  };
}

/**
 * Auth service — the ONLY module that knows how login/logout are performed.
 * Same mock/real switch as every other service; once the backend is live,
 * flipping VITE_USE_MOCKS=false routes these calls to the real /auth endpoints
 * without touching the login page or the store.
 */
export const authService = {
  /** بلا فرع محاكاة — هذه الشاشة مبنية مباشرة ضد الباك الحقيقي فقط (نفس اختيار teacherAccountService) */
  async registerStudent(payload) {
    const { data } = await client.post(endpoints.auth.registerStudent, payload);
    return { ...data.data, user: withTeacherType(data.data.user) };
  },

  /** بلا فرع محاكاة — مثل registerStudent، هذه الشاشة مبنية مباشرة ضد الباك الحقيقي فقط */
  async registerTeacher(payload) {
    const { data } = await client.post(endpoints.auth.registerTeacher, payload);
    return { ...data.data, user: withTeacherType(data.data.user) };
  },

  async login({ email, password }) {
    if (config.useMocks) {
      await mockDelay(500);
      const account = findMockAccount(email, password);
      if (!account) {
        return Promise.reject({
          status: 401,
          message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
          errors: null,
        });
      }
      return {
        token: `mock-token-${account.user.id}-${Date.now()}`,
        user: account.user,
      };
    }
    const { data } = await client.post(endpoints.auth.login, { email, password });
    return { ...data.data, user: withTeacherType(data.data.user) };
  },

  /** هل الدخول برقم الهاتف مفعّل — بلا فرع محاكاة: المحاكاة تبقى على البريد وكلمة المرور */
  async loginOptions() {
    if (config.useMocks) return { phone_login: false };
    const { data } = await client.get(endpoints.auth.loginOptions);
    return data.data;
  },

  /** رقم غير مسجل يُرفض بـ reason: phone_not_registered — PhoneLoginForm يعرض التسجيل أو ربط الرقم */
  async sendPhoneCode(phone) {
    const { data } = await client.post(endpoints.auth.phoneCode, { phone });
    return data.message;
  },

  /**
   * accounts: حسابات العائلة (الأساسي + الإخوة) حين يكون للرقم إخوة — يختار الداخل أحدها، وإلا null.
   * choices + ticket (بلا توكن): الرقم مكرر بين حسابات مستقلة — يُختار الحساب بـ phoneLoginChoose.
   */
  async phoneLogin({ phone, code }) {
    const { data } = await client.post(endpoints.auth.phoneLogin, { phone, code });
    return data.data.choices ? data.data : withLoginSession(data.data);
  },

  /** يكمل الدخول بالحساب المختار من choices — الرد كرد phoneLogin العادي (وقد يحمل accounts) */
  async phoneLoginChoose({ ticket, userId }) {
    const { data } = await client.post(endpoints.auth.phoneLoginChoose, { ticket, user_id: userId });
    return withLoginSession(data.data);
  },

  /** رقم مسجل مسبقاً يُرفض بـ reason: phone_registered — صفحة التسجيل توجّه للدخول به */
  async sendRegisterPhoneCode(phone) {
    const { data } = await client.post(endpoints.auth.registerPhoneCode, { phone });
    return data.message;
  },

  async sendLinkPhoneCode({ email, password, phone }) {
    const { data } = await client.post(endpoints.auth.linkPhoneCode, { email, password, phone });
    return data.message;
  },

  async linkPhone({ email, password, phone, code }) {
    const { data } = await client.post(endpoints.auth.linkPhone, { email, password, phone, code });
    return { ...data.data, user: withTeacherType(data.data.user) };
  },

  async logout() {
    if (config.useMocks) {
      await mockDelay(150);
      return true;
    }
    const { data } = await client.post(endpoints.auth.logout);
    return data.data;
  },

  async me() {
    if (config.useMocks) {
      await mockDelay(150);
      return null;
    }
    const { data } = await client.get(endpoints.auth.me);
    return withTeacherType(data.data);
  },

  /** الباك اند يعيد دوماً نفس الرسالة العامة بصرف النظر عن وجود الحساب فعلاً — يمنع اكتشاف البريد المسجَّل */
  async forgotPassword(email) {
    if (config.useMocks) {
      await mockDelay(500);
      return { message: 'إذا كان بريدك الإلكتروني مسجلاً لدينا، ستصلك رسالة تحتوي رابط إعادة تعيين كلمة المرور' };
    }
    const { data } = await client.post(endpoints.auth.forgotPassword, { email });
    return { message: data.message };
  },

  async resetPassword({ email, token, password, passwordConfirmation }) {
    if (config.useMocks) {
      await mockDelay(500);
      return { message: 'تم إعادة تعيين كلمة المرور بنجاح' };
    }
    const { data } = await client.post(endpoints.auth.resetPassword, {
      email,
      token,
      password,
      password_confirmation: passwordConfirmation,
    });
    return { message: data.message };
  },
};
