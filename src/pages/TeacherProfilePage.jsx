import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { Seo } from '@/components/seo/Seo';
import { teacherJsonLd, faqJsonLd, breadcrumbJsonLd } from '@/lib/seo';
import { TeacherCredentialsSection } from '@/components/teacher/TeacherCredentialsSection';
import { TeacherExperienceSection } from '@/components/teacher/TeacherProfileTabsSection';
import { PackagesSection } from '@/components/teacher/PackagesSection';
import { TeacherVideosAndPackagesRow } from '@/components/teacher/TeacherVideosAndPackagesRow';
import { TeacherOtherVideosSection } from '@/components/teacher/TeacherOtherVideosSection';
import { TeacherInfoCard } from '@/components/teacher/TeacherInfoCard';
import { CoursesSection } from '@/components/teacher/CoursesSection';
import { SupportPackagesSection, slugifySupportPackageTitle } from '@/components/academicSupporter/SupportPackagesSection';
import { SupportPackageDetailsDrawer } from '@/components/academicSupporter/SupportPackageDetailsDrawer';
import { SupportPackageFullDetailsDrawer } from '@/components/academicSupporter/SupportPackageFullDetailsDrawer';
import { GuestSupportPackageCheckoutDrawer } from '@/components/academicSupporter/GuestSupportPackageCheckoutDrawer';
import { Star } from 'lucide-react';
import { RatingReviews } from '@/components/teacher/RatingReviews';
import { TeacherFAQSection } from '@/components/teacher/TeacherFAQSection';
import { BookingWidget } from '@/components/teacher/BookingWidget';
import { CourseEnrollWidget } from '@/components/teacher/CourseEnrollWidget';
import { ReviewFormModal } from '@/components/dashboard/ReviewFormModal';
import { ErrorState, Skeleton } from '@/components/ui';
import { Drawer } from '@/components/ui/Drawer';
import { useAuth } from '@/hooks/useAuth';
import { useFavorites, useToggleFavoriteTeacher } from '@/hooks/useFavorites';
import { useTeacher } from '@/hooks/useTeachers';
import { usePackages, useCourses, useRatingSummary, useReviews, useTeacherSupportPackages } from '@/hooks/useMeta';
import { useMyReviews, useCreateTeacherReview } from '@/hooks/useMyReviews';
import { useT } from '@/hooks/useT';
import { useProfileT } from '@/hooks/useProfileT';
import { trackViewContent } from '@/lib/metaPixel';
import { gtmViewItem } from '@/lib/gtm';
import { teacherProfilePath } from '@/lib/teacherPath';
import { readBookingDraft } from '@/lib/bookingDraft';


/** عنوان ووصف Meta من بيانات المعلم الحقيقية فقط — مادة/مدينة/منهج/لغات/خبرة، لا نص عام مكرر لكل معلم */
function buildTeacherSeo(teacher) {
  const subjects = (teacher.subjects ?? []).slice(0, 3).join('، ');
  const curricula = (teacher.curricula ?? []).slice(0, 2).join('، ');
  const languages = (teacher.languages ?? []).map((l) => l.label).join('، ');
  const countryPart = teacher.country ? ` في ${teacher.country}` : '';
  // المركز التدريبي لا يوصف بـ"مدرس"
  const role = teacher.type === 'training_center' ? 'مركز تدريبي' : 'مدرس';

  const title = subjects
    ? `${teacher.name} | ${role} ${subjects}${countryPart} - TAALAM`
    : `${teacher.name} | TAALAM`;

  const descParts = [
    subjects && `${role} ${subjects}${countryPart}`,
    curricula && `${teacher.type === 'training_center' ? 'يقدّم' : 'يُدرّس'} مناهج ${curricula}`,
    languages && `بلغات ${languages}`,
    teacher.reviewsCount > 0 && `تقييم ${teacher.rating} من ${teacher.reviewsCount} تقييم`,
    teacher.experienceLabel, // يتضمّن كلمة "خبرة" نفسها بالفعل (راجع EXPERIENCE_LABELS)
  ].filter(Boolean);

  const description = descParts.length > 0 ? `${descParts.join(' — ')}. احجز حصتك الآن عبر TAALAM.` : teacher.bio;

  return { title, description };
}

export function TeacherProfilePage() {
  const t = useT();
  // slug المعلم (أو معرّفه الرقمي في الروابط القديمة) — الباك يقبل الاثنين في كل مسارات /teachers/{teacher} العامة
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();
  const { data: favorites } = useFavorites();
  const toggleFavoriteTeacher = useToggleFavoriteTeacher();

  const { data: teacher, isLoading: teacherLoading, isError: teacherError, refetch: refetchTeacher } = useTeacher(id);
  const teacherId = teacher?.id;
  const isFavorite = (favorites ?? []).some((f) => f.kind === 'teacher' && f.id === teacherId);

  const handleToggleFavorite = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    toggleFavoriteTeacher.mutate(teacherId);
  };
  const isCenter = teacher?.type === 'training_center';
  // المدرس الجامعي قد يقدّم دورات تدريبية إضافة لباقاته
  const offersCourses = isCenter || teacher?.type === 'university';
  const pt = useProfileT(teacher);
  const {
    data: packages,
    isLoading: packagesLoading,
    isError: packagesError,
    refetch: refetchPackages,
  } = usePackages(isCenter ? undefined : id);
  const {
    data: courses,
    isLoading: coursesLoading,
    isError: coursesError,
    refetch: refetchCourses,
  } = useCourses(offersCourses ? id : undefined);
  // باقات الدعم الأكاديمي (يضيفها الأدمن للمدرس الجامعي) — تُعرض للجميع كبقية باقاته
  const { data: supportPackages } = useTeacherSupportPackages(teacher?.type === 'university' ? id : undefined);
  const { data: reviews, isLoading: reviewsLoading, isError: reviewsError, refetch: refetchReviews } = useReviews(id);
  const { data: ratingSummary, isLoading: summaryLoading } = useRatingSummary(id);

  // "قيّم هذا المعلم" من بروفايله العامة مباشرة، بأي وقت وبصرف النظر عن وجود
  // جلسة فعلية معه (طلب صريح) — عبر POST /teachers/{teacher}/reviews، upsert
  // منفصل تماماً عن تقييمات الجلسات الحقيقية (StudentReviewsPage.jsx، التي
  // تبقى كما هي بلا أي تغيير). إن كان للطالب تقييم حر سابق لهذا المعلم تحديداً
  // (class_session_id فارغة) يُفتح النموذج مُعبَّأً بقيمته الحالية للتعديل.
  const isStudent = isAuthenticated && user?.role === 'student';
  const { data: myReviews } = useMyReviews();
  const createTeacherReview = useCreateTeacherReview();
  const [isRatingOpen, setIsRatingOpen] = useState(false);

  const myFreeReview = (myReviews ?? []).find((r) => r.teacherId === teacherId && r.classSessionId === null) ?? null;

  const [selectedPackageId, setSelectedPackageId] = useState(null);
  const [supportPackageToBuy, setSupportPackageToBuy] = useState(null);
  const [supportPackageDetails, setSupportPackageDetails] = useState(null);
  const [guestSupportPackage, setGuestSupportPackage] = useState(null);

  /**
   * عرض باقة الدعم للجميع، لكن شراؤها للطالب الجامعي فقط (الباك يتحقق أيضاً):
   * الزائر (لا حساب) → دفع ضيف برقم هاتفه عبر رمز واتساب (رابط الباقة لا يُشارَك
   * أصلاً إلا مع طالب جامعي، قرار عمل — راجع GuestSupportPackageCheckoutDrawer)،
   * الحساب المسجَّل غير الطالب الجامعي → رسالة توضيحية.
   */
  const handleBuySupportPackage = (pkg) => {
    if (!isAuthenticated) {
      setGuestSupportPackage(pkg);
      return;
    }
    if (user?.student?.education_type !== 'university') {
      window.alert(t('teacher.supportPackages.universityOnly'));
      return;
    }
    setSupportPackageToBuy(pkg);
  };
  const [selectedCourseId, setSelectedCourseId] = useState(null);

  const selectedPackage = packages?.find((p) => p.id === selectedPackageId) ?? null;
  const selectedCourse = courses?.find((c) => c.id === selectedCourseId) ?? null;

  // لا يُتتبَّع المعلمون/الأدمن وهم يتصفحون — الجمهور المستهدف بالإعلانات زوار وطلاب فقط
  const isTrackedVisitor = !isAuthenticated || isStudent;

  useEffect(() => {
    if (!teacher || !isTrackedVisitor) return;
    const content = { contentId: `teacher-${teacher.id}`, contentName: teacher.name, contentCategory: 'teacher' };
    trackViewContent(content);
    gtmViewItem(content);
  }, [teacher?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // الروابط القديمة /teacher/{id} (إعلانات ورسائل منشورة) تُستبدل بالـ slug مع الإبقاء
  // على query/hash (UTM وغيرها) — replace كي لا يعود زر الرجوع للرابط الرقمي
  useEffect(() => {
    if (teacher?.slug && id !== teacher.slug) {
      navigate({ pathname: teacherProfilePath(teacher), search: location.search, hash: location.hash }, { replace: true });
    }
  }, [teacher?.slug, id]); // eslint-disable-line react-hooks/exhaustive-deps

  // "حجز جلسة/دورة" ببطاقة نتائج البحث يحمل #packages أو #courses — تنقّل SPA
  // لا يحرّك المتصفح لمرساة الهاش تلقائياً كالتنقّل الكامل، فنفعلها يدوياً بعد
  // استقرار تخطيط القسم (انتهاء التحميل) لا فوراً كي لا يُحسَب الموضع بارتفاع
  // الهيكل العظمي (skeleton) بدل المحتوى الفعلي.
  useEffect(() => {
    if (!teacher || !location.hash || packagesLoading || coursesLoading) return;
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [teacher?.id, location.hash, packagesLoading, coursesLoading]);

  // زر "احجز الباقة" بويدجت "عرض خاص" بالهيرو يحمل ?openPackage=<id> — يفتح
  // دروار حجز هذه الباقة تحديداً فوراً بدل مجرد التمرير لقسم الباقات
  useEffect(() => {
    if (packagesLoading) return;
    const openPackageId = new URLSearchParams(location.search).get('openPackage');
    if (!openPackageId) return;
    if ((packages ?? []).some((p) => String(p.id) === openPackageId)) {
      setSelectedPackageId(Number(openPackageId));
    }
  }, [location.search, packages, packagesLoading]);

  // عائد من تسجيل الدخول أثناء الحجز — نعيد فتح دروار الباقة نفسها، والويدجت يسترجع اختياراته
  useEffect(() => {
    if (packagesLoading) return;
    const draft = readBookingDraft(location.pathname);
    if (draft && (packages ?? []).some((p) => p.id === draft.packageId)) {
      setSelectedPackageId(draft.packageId);
    }
  }, [location.pathname, packages, packagesLoading]);

  // رابط مشاركة باقة دعم (ShareButton بـSupportPackagesSection) — فتح الصفحة
  // بـ ?supportPackage=اسم-الباقة يفتح درّج حجزها تلقائياً مرة واحدة، تماماً متل
  // ?package= لباقات المعلم العادية (راجع useEffect المماثل بـPackagesSection.jsx)
  const autoOpenedSharedSupportPackage = useRef(false);
  useEffect(() => {
    if (autoOpenedSharedSupportPackage.current) return;
    const params = new URLSearchParams(location.search);
    const sharedSlug = params.get('supportPackage');
    if (!sharedSlug || !supportPackages?.length) return;
    const found = supportPackages.find((p) => slugifySupportPackageTitle(p.title) === sharedSlug);
    if (!found) return;
    autoOpenedSharedSupportPackage.current = true;
    handleBuySupportPackage(found);
    params.delete('supportPackage');
    navigate(
      { pathname: location.pathname, search: params.toString(), hash: location.hash },
      { replace: true },
    );
  }, [supportPackages, location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  // الدورة بلا صفحة مستقلة — تُعرض في Drawer عند اختيارها، فاختيارها هو "مشاهدتها"
  useEffect(() => {
    if (!selectedCourse || !isTrackedVisitor) return;
    const content = {
      contentId: `course-${selectedCourse.id}`,
      contentName: selectedCourse.title,
      contentCategory: 'course',
      value: selectedCourse.price,
    };
    trackViewContent(content);
    gtmViewItem(content);
  }, [selectedCourse?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (teacherLoading) {
    return (
      <PageContainer>
        <div className="container-app space-y-4 py-8">
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
        </div>
      </PageContainer>
    );
  }

  if (teacherError || !teacher) {
    return (
      <PageContainer>
        <div className="container-app py-16">
          <ErrorState onRetry={refetchTeacher} />
        </div>
      </PageContainer>
    );
  }

  const { title, description } = buildTeacherSeo(teacher);

  return (
    <PageContainer>
      <Seo
        title={title}
        description={description}
        path={teacherProfilePath(teacher)}
        image={teacher.avatar}
        type="profile"
        jsonLd={[
          teacherJsonLd(teacher),
          breadcrumbJsonLd([
            { name: 'الرئيسية', path: '/' },
            { name: 'ابحث عن معلم', path: '/search' },
            { name: teacher.name, path: teacherProfilePath(teacher) },
          ]),
          ...(faqJsonLd(teacher.faqs) ? [faqJsonLd(teacher.faqs)] : []),
        ]}
      />

      {/* Breadcrumb */}
      <div className="container-app flex items-center gap-3 pt-6 text-sm">
        <span className="font-medium text-primary">{teacher.name}</span>
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <Link to="/search" className="font-bold text-[#2D2D2D] hover:text-primary">
          {t('nav.search')}
        </Link>
      </div>

      {/* Full-width stacked layout — heading, then every section below it at
          full container width. Booking/enrollment isn't inline or a side rail
          anymore — picking a package/course opens the drawer below instead. */}
      <div className="container-app mt-4 pb-16">
      <div className="rounded-[28px] bg-white p-5 pt-4 shadow-card sm:p-8 sm:pt-5">
        <TeacherVideosAndPackagesRow
          introYoutubeId={teacher.introYoutubeId}
          packages={!isCenter ? (packages ?? []) : []}
          onSelectPackage={(pkg) => setSelectedPackageId(pkg.id)}
        >
          <TeacherInfoCard
            teacher={teacher}
            packages={!isCenter ? (packages ?? []) : []}
            isFavorite={isFavorite}
            onToggleFavorite={handleToggleFavorite}
            onSubmitReview={({ rating, comment }) => createTeacherReview.mutate({ teacherId, rating, comment })}
            isReviewPending={createTeacherReview.isPending}
            reviewError={createTeacherReview.isError ? createTeacherReview.error : null}
          />
        </TeacherVideosAndPackagesRow>

        <TeacherOtherVideosSection videos={teacher.videos ?? []} />

        <TeacherCredentialsSection teacher={teacher} />

        {!isCenter && (
          <div id="packages" className="border-t border-line/60 pt-2">
            <PackagesSection
              packages={packages ?? []}
              isLoading={packagesLoading}
              isError={packagesError}
              refetch={refetchPackages}
              selectedPackageId={selectedPackageId}
              onSelect={(pkg) => setSelectedPackageId(pkg.id)}
              teacherId={teacher.slug || teacherId}
              chatTeacherId={teacher.id}
            />
          </div>
        )}

        <TeacherExperienceSection teacher={teacher} />

        <div id="support-packages">
          <SupportPackagesSection
            supportPackages={supportPackages ?? []}
            sharePath={`/teacher/${teacher.slug || teacherId}`}
            onBookNow={handleBuySupportPackage}
            onViewDetails={setSupportPackageDetails}
          />
        </div>

        {/* المركز: قسم الدورات دائماً؛ المدرس الجامعي: فقط إن كانت له دورات منشورة */}
        {(isCenter || (offersCourses && courses?.length > 0)) && (
          <div id="courses">
            <CoursesSection
              courses={courses ?? []}
              isLoading={coursesLoading}
              isError={coursesError}
              refetch={refetchCourses}
              selectedCourseId={selectedCourseId}
              onSelect={(course) => setSelectedCourseId(course.id)}
            />
          </div>
        )}

        <RatingReviews
          summary={ratingSummary}
          reviews={reviews ?? []}
          isLoading={reviewsLoading || summaryLoading}
          isError={reviewsError}
          refetch={refetchReviews}
          addReviewCta={
            isStudent && (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:h-10 sm:w-10">
                  <Star size={14} className="sm:hidden" />
                  <Star size={18} className="hidden sm:block" />
                </span>
                <div className="text-start">
                  <div className="text-sm font-bold text-ink">{pt('teacher.rateCtaTitle')}</div>
                  <div className="text-xs text-ink-soft">{pt('teacher.rateCtaSubtitle')}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRatingOpen(true)}
                  className="shrink-0 rounded-lg border border-primary px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                >
                  {myFreeReview ? t('studentReviews.edit') : t('studentReviews.addReview')}
                </button>
              </div>
            )
          }
        />

        <TeacherFAQSection teacher={teacher} />
      </div>
      </div>

      {/* Booking / enrollment drawer — opens when a package or course is picked above. */}
      {offersCourses && (
        <Drawer open={Boolean(selectedCourse)} onClose={() => setSelectedCourseId(null)} title={t('teacher.course.enrollTitle')}>
          <CourseEnrollWidget selectedCourse={selectedCourse} bare />
        </Drawer>
      )}
      {!isCenter && (
        <Drawer open={Boolean(selectedPackage)} onClose={() => setSelectedPackageId(null)} title={t('booking.title')} size="lg">
          <BookingWidget
            selectedPackage={selectedPackage}
            teacherAvailabilityTimes={teacher.availabilityTimes}
            teacherTimezone={teacher.timezone}
            teacherId={teacher.id}
            bare
          />
        </Drawer>
      )}

      <SupportPackageDetailsDrawer supportPackage={supportPackageToBuy} onClose={() => setSupportPackageToBuy(null)} />
      <GuestSupportPackageCheckoutDrawer supportPackage={guestSupportPackage} onClose={() => setGuestSupportPackage(null)} />
      <SupportPackageFullDetailsDrawer
        supportPackage={supportPackageDetails}
        onClose={() => setSupportPackageDetails(null)}
        onBookNow={(pkg) => {
          setSupportPackageDetails(null);
          handleBuySupportPackage(pkg);
        }}
      />

      {isRatingOpen && (
        <ReviewFormModal
          title={pt('teacher.rateModalTitle')}
          initialRating={myFreeReview?.rating ?? 0}
          initialComment={myFreeReview?.comment ?? ''}
          isPending={createTeacherReview.isPending}
          error={createTeacherReview.isError ? createTeacherReview.error : null}
          onSubmit={({ rating, comment }) =>
            createTeacherReview.mutate(
              { teacherId, rating, comment },
              { onSuccess: () => setIsRatingOpen(false) },
            )
          }
          onClose={() => setIsRatingOpen(false)}
        />
      )}
    </PageContainer>
  );
}
