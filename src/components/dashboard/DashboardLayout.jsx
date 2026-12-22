import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { CampaignAccountBanner } from "@/components/common/CampaignAccountBanner";
import {
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  HandHeart,
  Heart,
  Home,
  LogOut,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  Users,
  Menu,
  X,
  Globe,
  MessageCircle,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Avatar } from "@/components/ui";
import { NotificationsBell } from "@/components/notifications/NotificationsBell";
import { ChatHeaderButton } from "@/components/chat/ChatHeaderButton";
import { useChatUnreadCount } from "@/hooks/useChat";
import { useAuth, useLogout } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { usePendingActions } from "@/hooks/useReschedule";
import { useNow } from "@/hooks/useNow";
import { useT } from "@/hooks/useT";
import { hasUrgentDeadline, nearestDeadline, timeLeft } from "@/lib/pendingActions";
import { LocaleOverrideContext } from "@/context/LocaleOverrideContext";

const HOME_PATHS = { student: "/dashboard/student", teacher: "/dashboard/teacher" };
// صفحة "مطلوب منك" الكاملة — بندها في القائمة يحمل رقم ما ينتظر المستخدم
const ACTIONS_PATHS = { student: "/dashboard/student/actions", teacher: "/dashboard/teacher/actions" };

/**
 * شريط ثابت أعلى كل صفحات لوحة الطالب/المعلم ما دام شيء ينتظر تصرّفه — يضمن رؤيته حتى لمن
 * دخل مباشرة لصفحة أخرى، وينقل لصفحة "مطلوب منك". يُخفى حيث
 * تُعرض القائمة نفسها أصلاً (الرئيسية وصفحة "مطلوب منك").
 */
function PendingActionsBanner({ data, targetPath, hidden }) {
  const t = useT();
  const now = useNow();

  if (!data?.count || hidden) return null;

  const deadline = nearestDeadline(data);
  const remaining = deadline ? timeLeft(t, deadline, now, "dashboard.pendingActions.deadlineIn") : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5A623]/40 bg-[#FFF8EC] px-4 py-2.5 lg:px-10">
      <div className="flex items-center gap-2 text-sm text-ink">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F5A623] opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#F5A623]" />
        </span>
        <span className="font-bold">
          {t("dashboard.pendingActions.bannerAll").replace("{n}", data.count)}
        </span>
        {remaining && (
          <span className={remaining.urgent ? "font-bold text-accent-pink" : "text-[#B7791F]"}>
            — {t("dashboard.pendingActions.bannerNearest")} {remaining.text}
          </span>
        )}
      </div>
      <NavLink
        to={targetPath}
        className="rounded-xl bg-[#F5A623] px-4 py-1.5 text-sm font-bold text-white hover:opacity-90"
      >
        {t("dashboard.pendingActions.bannerView")}
      </NavLink>
    </div>
  );
}

/** رقم ما ينتظر المستخدم على بنده في القائمة — برتقالي، وأحمر حين تنتهي مهلة خلال 3 ساعات */
function PendingCountBadge({ data }) {
  const t = useT();
  const now = useNow();
  const urgent = hasUrgentDeadline(data, now);

  return (
    <span
      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white ${
        urgent ? "bg-accent-pink" : "bg-[#F5A623]"
      }`}
      aria-label={t("dashboard.pendingActions.title")}
    >
      {data.count}
    </span>
  );
}

const STUDENT_NAV_ITEMS = [
  { key: "home", icon: Home, path: "/dashboard/student", end: true },
  { key: "actions", icon: ClipboardList, path: "/dashboard/student/actions" },
  { key: "calendar", icon: Calendar, path: "/dashboard/student/calendar" },
  { key: "sessions", icon: FileText, path: "/dashboard/student/sessions" },
  { key: "packages", icon: CreditCard, path: "/dashboard/student/packages" },
  { key: "messages", icon: MessageCircle, path: "/dashboard/messages" },
  { key: "campaignOffers", icon: Sparkles, path: "/campaign-offers", campaignOnly: true },
  { key: "academicSupport", icon: HandHeart, path: "/dashboard/student/academic-support", universityOnly: true },
  { key: "invoices", icon: FileText, path: "/dashboard/student/invoices" },
  { key: "reviews", icon: Star, path: "/dashboard/student/reviews" },
  { key: "privacyPolicy", icon: ShieldCheck, path: "/privacy-policy" },
  { key: "settings", icon: Settings, path: "/dashboard/student/settings" },
];

const SUPPORTER_NAV_ITEMS = [
  { key: "supporterProfile", icon: UserRound, path: "/dashboard/supporter", end: true },
  { key: "supporterPackages", icon: CreditCard, path: "/dashboard/supporter/packages" },
  { key: "supporterStudents", icon: Users, path: "/dashboard/supporter/students" },
  { key: "messages", icon: MessageCircle, path: "/dashboard/messages" },
];

const TEACHER_NAV_ITEMS = [
  { key: "home", icon: Home, path: "/dashboard/teacher", end: true },
  { key: "actions", icon: ClipboardList, path: "/dashboard/teacher/actions" },
  { key: "calendar", icon: Calendar, path: "/dashboard/teacher/calendar" },
  { key: "packages", icon: CreditCard, path: "/dashboard/teacher/packages" },
  {
    key: "bookingRequests",
    icon: CalendarClock,
    path: "/dashboard/teacher/booking-requests",
    // المركز التدريبي لا يملك باقات، والتسجيل في دوراته مباشر بالدفع بلا طلب حجز
    hideForTrainingCenter: true,
  },
  { key: "sessions", icon: FileText, path: "/dashboard/teacher/sessions" },
  { key: "students", icon: UserRound, path: "/dashboard/teacher/students" },
  { key: "messages", icon: MessageCircle, path: "/dashboard/messages" },
  { key: "privacyPolicy", icon: ShieldCheck, path: "/privacy-policy" },
  { key: "settings", icon: Settings, path: "/dashboard/teacher/settings" },
];

export function DashboardLayout({ children }) {
  return (
    <LocaleOverrideContext.Provider value="ar">
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </LocaleOverrideContext.Provider>
  );
}

function DashboardLayoutInner({ children }) {
  const t = useT();
  const { user } = useAuth();
  const logout = useLogout();
  const { data: favorites } = useFavorites();
  const favoritesCount = favorites?.length ?? 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  // طلبات تنتظر رد الطالب/المعلم + جلسات قابلة للتعويض — للشريط ولرقم "الجلسات"
  const homePath = HOME_PATHS[user?.role];
  const { data: pendingActions } = usePendingActions(Boolean(homePath));
  const pendingCount = pendingActions?.count ?? 0;
  const { data: chatUnreadCount } = useChatUnreadCount();

  // Close sidebar on path change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const NAV_ITEMS =
    user?.role === "teacher"
      ? TEACHER_NAV_ITEMS.filter((item) => !item.hideForTrainingCenter || user?.teacherType !== "training_center")
      : user?.role === "academic_support"
        ? SUPPORTER_NAV_ITEMS
        // تاب الدعم الأكاديمي حصراً للطالب الجامعي — لا يظهر لطالب مدرسي/دورات تدريبية
        // تاب عروض الحملة حصراً لمن جاء من حملة (يبقى بعد تحويل حسابه)
        : STUDENT_NAV_ITEMS.filter(
            (item) =>
              (!item.universityOnly || user?.student?.education_type === "university") &&
              (!item.campaignOnly || user?.is_from_campaign),
          );

  const activeNavItem =
    NAV_ITEMS.find((item) =>
      item.path
        ? item.end
          ? location.pathname === item.path
          : location.pathname.startsWith(item.path)
        : false,
    ) ?? NAV_ITEMS[0];
  const ActivePageIcon = activeNavItem.icon;

  return (
    <div dir="rtl" className="min-h-screen bg-[#FCFCFC] lg:flex relative">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`shrink-0 border-l border-line/60 bg-white lg:flex lg:w-[287px] lg:flex-col ${
        sidebarOpen ? "fixed inset-y-0 right-0 z-50 flex w-[287px] flex-col" : "hidden"
      }`}>
        <div className="flex flex-col flex-1 h-full overflow-y-auto">
          <div className="flex items-center justify-between border-b border-line/60 px-6 py-6">
            <NavLink to="/" aria-label="الصفحة الرئيسية">
              <Logo />
            </NavLink>
            {/* Close button for mobile */}
            <button 
              className="lg:hidden text-[#2D2D2D]" 
              onClick={() => setSidebarOpen(false)}
            >
              <X size={24} />
            </button>
          </div>
          <nav dir="ltr" className="flex flex-1 w-full flex-col gap-1 py-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              if (!item.path) {
                return (
                  <div
                    key={item.key}
                    className="flex cursor-not-allowed items-center justify-end gap-3.5 px-8 py-4 text-base font-medium text-[#2D2D2D]/60"
                  >
                    {t(`dashboard.nav.${item.key}`)}
                    <Icon size={22} />
                  </div>
                );
              }
              return (
                <NavLink
                  key={item.key}
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center justify-end gap-3.5 rounded-l-2xl px-8 py-4 text-base font-medium transition-colors ${
                      // عروض الحملة مميَّزة دائماً بلون بطاقات العروض البرتقالي — لا تضيع بين البنود
                      item.campaignOnly
                        ? isActive
                          ? "bg-gradient-to-l from-[#F59E0B] to-[#B45309] font-bold text-white"
                          : "bg-amber-50 font-bold text-[#B45309] hover:bg-amber-100"
                        : isActive
                          ? "bg-primary text-white"
                          : "text-[#2D2D2D] hover:bg-line/40"
                    }`
                  }
                >
                  {item.key === "actions" && pendingCount > 0 && (
                    <PendingCountBadge data={pendingActions} />
                  )}
                  {item.key === "messages" && !!chatUnreadCount && (
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-accent-pink px-1.5 text-xs font-bold text-white">
                      {chatUnreadCount > 99 ? "99+" : chatUnreadCount}
                    </span>
                  )}
                  {t(`dashboard.nav.${item.key}`)}
                  <Icon size={22} />
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar — natural document RTL: first child renders right, last renders left */}
        <header
          dir="ltr"
          className="flex items-center justify-between gap-4 border-b border-line/60 bg-white px-4 py-3 lg:px-10"
        >
          {/* Right: user menu + bell + favorites */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-pill py-1 pl-1 pr-2 hover:bg-line/40"
              >
                <div className="text-right">
                  <div className="text-sm text-[#2D2D2D]">{user?.name}</div>
                  <div className="text-xs text-[#777777]">
                    {t(
                      user?.teacherType === "training_center"
                        ? "dashboard.roleCenter"
                        : user?.role === "teacher"
                          ? "dashboard.roleTeacher"
                          : user?.role === "academic_support"
                            ? "dashboard.roleAcademicSupporter"
                            : user?.is_sibling_account
                              ? "siblings.roleSibling"
                              : "dashboard.roleStudent",
                    )}
                  </div>
                </div>
                <Avatar name={user?.name} src={user?.avatar} size="sm" />
                <ChevronRight
                  size={14}
                  className={`text-[#2D2D2D] transition-transform ${menuOpen ? "-rotate-90" : ""}`}
                />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute left-0 top-full z-20 mt-2 w-56 rounded-2xl border border-line bg-white py-2 shadow-lift">
                    <Link
                      to="/"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center justify-end gap-2 px-4 py-2.5 text-sm font-medium text-[#2D2D2D] hover:bg-line/30 sm:hidden"
                    >
                      العودة للمنصة
                      <Globe size={16} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => logout.mutate()}
                      className="flex w-full items-center justify-end gap-2 px-4 py-2.5 text-sm font-medium text-accent-pink hover:bg-line/30"
                    >
                      {t("dashboard.logout")}
                      <LogOut size={16} />
                    </button>
                  </div>
                </>
              )}
            </div>

            <NavLink
              to="/"
              className="hidden sm:flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-[#2D2D2D] hover:bg-line/40 transition-colors"
              aria-label="العودة للموقع"
            >
              العودة للمنصة
            </NavLink>
            <NotificationsBell
              buttonClassName="relative hidden h-10 w-10 items-center justify-center rounded-full hover:bg-line/40 sm:flex"
              iconClassName="text-[#2D2D2D]"
            />
            <ChatHeaderButton />
            <NavLink
              to="/favorites"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full hover:bg-line/40 sm:flex"
              aria-label="المفضلة"
            >
              <Heart size={18} className="text-[#2D2D2D]" />
              {favoritesCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent-pink" />
              )}
            </NavLink>
          </div>

          {/* Left: current page indicator and mobile menu toggle */}
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-2 rounded-pill border border-line px-3 sm:px-4 py-1.5 sm:py-2 text-sm font-bold text-ink">
              <span className="hidden sm:inline">{t(`dashboard.nav.${activeNavItem.key}`)}</span>
              <ActivePageIcon size={16} className="text-primary" />
            </span>
            <button
              className="relative lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-pill border border-line bg-white text-[#2D2D2D]"
              onClick={() => setSidebarOpen(true)}
              aria-label="القائمة"
            >
              <Menu size={20} />
              {(pendingCount > 0 || !!chatUnreadCount) && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-accent-pink" />}
            </button>
          </div>
        </header>

        {homePath && (
          <PendingActionsBanner
            data={pendingActions}
            targetPath={ACTIONS_PATHS[user?.role]}
            // الرئيسية تعرض بطاقة "مطلوب منك" وصفحته تعرض القائمة نفسها — لا داعي للشريط فيهما
            hidden={location.pathname === homePath || location.pathname === ACTIONS_PATHS[user?.role]}
          />
        )}

        <main dir="rtl" className="flex-1 overflow-auto px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <CampaignAccountBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
