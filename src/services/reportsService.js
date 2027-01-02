import { config } from '@/config/env';
import { client, mockDelay } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** تقارير مالية مشتركة بين الأدمن والمحاسب (Gate: view-finance-reports). */
/** فلاتر الواجهة (camelCase) → باراميترات تقرير الموقع؛ الفارغ لا يُرسَل */
function locationReportParams({ countryId, regionId, curriculumId, educationType, grade, subjectId, from, to } = {}) {
  return {
    country_id: countryId || undefined,
    region_id: regionId || undefined,
    curriculum_id: curriculumId || undefined,
    education_type: educationType || undefined,
    grade: grade || undefined,
    subject_id: subjectId || undefined,
    from: from || undefined,
    to: to || undefined,
  };
}

function teachersLocationParams({ countryId, curriculumId, subjectId, teacherType, status, from, to } = {}) {
  return {
    country_id: countryId || undefined,
    curriculum_id: curriculumId || undefined,
    subject_id: subjectId || undefined,
    teacher_type: teacherType || undefined,
    status: status || undefined,
    from: from || undefined,
    to: to || undefined,
  };
}

/** فلاتر تقرير طلاب المعلمين (camelCase) → باراميترات الباك؛ الأشهر بصيغة YYYY-MM */
function teacherStudentsParams({ from, to, teacherId } = {}) {
  return { from: from || undefined, to: to || undefined, teacher_id: teacherId || undefined };
}

export const reportsService = {
  /** طلاب كل معلم: من دفع اشتراكاً عنده خلال الفترة — صف لكل (معلم، طالب) وباقاته مجموعة */
  async getTeacherStudentsReport(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { rows: [], totals: { teachersCount: 0, studentsCount: 0, subscriptionsCount: 0, sessionsUsed: 0, amountPaid: 0 }, teacherOptions: [] };
    }
    const { data } = await client.get(endpoints.reports.teacherStudents, { params: teacherStudentsParams(filters) });
    return data.data;
  },

  async exportTeacherStudentsReport(filters = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportTeacherStudents, {
      params: teacherStudentsParams(filters),
      responseType: 'blob',
    });
    return data;
  },

  /** كل مدرس: الحصص التي استحق عنها، ومستحقه مطابقاً لكشوف المستحقات (مُدرَج/لم يُدرَج بعد)، وعائدها للمنصة */
  async getTeacherSessionsReport({ from, to, teacherId } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { rows: [], totals: { sessionsCount: 0, teacherRevenue: 0, inPayoutsAmount: 0, notInPayoutsAmount: 0, platformRevenue: 0 } };
    }
    const { data } = await client.get(endpoints.reports.teacherSessions, {
      params: { from: from || undefined, to: to || undefined, teacher_id: teacherId || undefined },
    });
    return data.data;
  },

  async exportTeacherSessionsReport({ from, to, teacherId } = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportTeacherSessions, {
      params: { from: from || undefined, to: to || undefined, teacher_id: teacherId || undefined },
      responseType: 'blob',
    });
    return data;
  },

  /** المحاسبة المالية للدعم الأكاديمي: أرباح المنصة والتزاماتها تجاه كل داعم، لكل داعم وباقة واشتراك مدفوع */
  async getAcademicSupportFinanceReport({ from, to, supporterId } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        totals: { purchasesCount: 0, supportersCount: 0, studentsPaid: 0, discountAmount: 0, supporterAmount: 0, platformAmount: 0 },
        supporters: [],
        packages: [],
        purchases: [],
        supporterOptions: [],
      };
    }
    const { data } = await client.get(endpoints.reports.academicSupportFinance, {
      params: { from: from || undefined, to: to || undefined, supporter_id: supporterId || undefined },
    });
    return data.data;
  },

  /** sheet (supporters|packages|purchases) يصدّر جدولاً واحداً؛ بدونه التقرير الشامل */
  async exportAcademicSupportFinanceReport({ from, to, supporterId, sheet } = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportAcademicSupportFinance, {
      params: { from: from || undefined, to: to || undefined, supporter_id: supporterId || undefined, sheet: sheet || undefined },
      responseType: 'blob',
    });
    return data;
  },

  /** نمو المنصة: مؤشرات الفترة مقابل السابقة المماثلة + اتجاه 12 شهراً (المحاسب يتلقى المالية فقط) */
  async getGrowthReport({ from, to }, { fresh = false } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return { currency: 'AED', period: { from: from ?? '', to: to ?? '', compareFrom: '', compareTo: '' }, kpis: {}, trend: [] };
    }
    // fresh: زر التحديث — يتجاوز كاش الباك (10 دقائق)
    const { data } = await client.get(endpoints.reports.growth, {
      params: { from: from || undefined, to: to || undefined, fresh: fresh ? 1 : undefined },
    });
    return data.data;
  },

  /** مقارنة شهرين يختارهما المستخدم (YYYY-MM) بنفس مؤشرات النمو — الشهر الجاري حتى اليوم */
  async getGrowthMonths({ first, second }) {
    if (config.useMocks) {
      await mockDelay(300);
      return { currency: 'AED', months: null, kpis: {}, estimatedSalaryMonths: {} };
    }
    const { data } = await client.get(endpoints.reports.growthMonths, { params: { first, second } });
    return data.data;
  },

  /** لائحة الطلاب المطابقين لفلتر توزيع ضمن "نمو المنصة" — نفس دلالات has_sessions/curriculum_id/grade/subject_id بالتوزيع تماماً */
  async getGrowthStudents(filters = {}) {
    const { page = 1, per_page: perPage = 10, ...rest } = filters;

    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], total: 0, currentPage: page, lastPage: 1 };
    }
    const { data } = await client.get(endpoints.reports.growthStudents, {
      params: { ...rest, page, per_page: perPage },
    });
    return {
      data: data.data,
      total: data.meta?.total ?? data.data.length,
      currentPage: data.meta?.current_page ?? page,
      lastPage: data.meta?.last_page ?? 1,
    };
  },

  /** تصدير نمو المنصة Excel — mode: 'period' ({from,to}) أو 'months' ({first,second}) */
  async exportGrowthReport(mode, params) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const url = mode === 'months' ? endpoints.reports.exportGrowthMonths : endpoints.reports.exportGrowth;
    const { data } = await client.get(url, {
      params: mode === 'months' ? params : { from: params.from || undefined, to: params.to || undefined },
      responseType: 'blob',
    });
    return data;
  },

  /** صافي أرباح المنصة: أرباح الحصص + أرباح الدعم الأكاديمي − رواتب الموظفين (افتراضياً الشهر الحالي) */
  async getPlatformNetProfitReport({ from, to } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        currency: 'AED',
        filters: { from: from ?? '', to: to ?? '' },
        totals: { sessionsProfit: 0, supportProfit: 0, totalProfit: 0, salaries: 0, expenses: 0, netProfit: 0, sessionsCount: 0, supportPurchasesCount: 0 },
        months: [],
      };
    }
    const { data } = await client.get(endpoints.reports.platformNetProfit, {
      params: { from: from || undefined, to: to || undefined },
    });
    return data.data;
  },

  async exportPlatformNetProfitReport({ from, to } = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportPlatformNetProfit, {
      params: { from: from || undefined, to: to || undefined },
      responseType: 'blob',
    });
    return data;
  },

  /** تقارير الطلاب (أدمن فقط): من انتهت باقاتهم ولم يجددوا، توزيع المناهج، والنشطون أسبوعياً حسب المرحلة */
  async getStudentsReport({ weekStart } = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        totals: { studentsCount: 0 },
        expiredWithoutRenewal: [],
        curricula: [],
        educationTypes: [],
        weeklyActive: { weekStart: null, weekEnd: null, totalActive: 0, previousWeekTotalActive: 0, rows: [] },
      };
    }
    const { data } = await client.get(endpoints.reports.students, {
      params: { week_start: weekStart || undefined },
    });
    return data.data;
  },

  /** تقرير التسويق: الموقع × المنهج بنفس الفلاتر (الدولة، الولاية، المنهج، نوع التعليم، فترة التسجيل) */
  async getStudentsLocationReport(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        totals: { students: 0, paying: 0, running: 0, revenue: 0, conversionRate: 0, withoutLocation: 0 },
        byLocation: [],
        byCurriculum: [],
        matrix: { columns: [], rows: [] },
      };
    }
    const { data } = await client.get(endpoints.reports.studentsLocation, { params: locationReportParams(filters) });
    return data.data;
  },

  async getStudentsLocationStudents(filters = {}, page = 1) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], meta: { current_page: 1, last_page: 1, total: 0 } };
    }
    const { data } = await client.get(endpoints.reports.studentsLocationStudents, {
      params: { ...locationReportParams(filters), page, per_page: 25 },
    });
    return { data: data.data, meta: data.meta };
  },

  async exportStudentsLocationReport(filters = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportStudentsLocation, {
      params: locationReportParams(filters),
      responseType: 'blob',
    });
    return data;
  },

  /** تقرير التسويق للمعلمين: الدولة × المنهج/المادة بنفس الفلاتر (الدولة، المنهج، المادة، النوع، الحالة، فترة التسجيل) */
  async getTeachersLocationReport(filters = {}) {
    if (config.useMocks) {
      await mockDelay(300);
      return {
        totals: { teachers: 0, selling: 0, running: 0, students: 0, revenue: 0, conversionRate: 0, withoutLocation: 0 },
        byLocation: [],
        byCurriculum: [],
        bySubject: [],
        byType: [],
        byStatus: [],
        matrix: { columns: [], rows: [] },
        subjectMatrix: { columns: [], rows: [] },
      };
    }
    const { data } = await client.get(endpoints.reports.teachersLocation, { params: teachersLocationParams(filters) });
    return data.data;
  },

  async getTeachersLocationTeachers(filters = {}, page = 1) {
    if (config.useMocks) {
      await mockDelay(300);
      return { data: [], meta: { current_page: 1, last_page: 1, total: 0 } };
    }
    const { data } = await client.get(endpoints.reports.teachersLocationTeachers, {
      params: { ...teachersLocationParams(filters), page, per_page: 25 },
    });
    return { data: data.data, meta: data.meta };
  },

  async exportTeachersLocationReport(filters = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportTeachersLocation, {
      params: teachersLocationParams(filters),
      responseType: 'blob',
    });
    return data;
  },

  /** sheet (expired|curricula|weekly) يصدّر جدولاً واحداً؛ بدونه التقرير الشامل */
  async exportStudentsReport({ weekStart, sheet } = {}) {
    if (config.useMocks) {
      await mockDelay(500);
      return new Blob(['Demo mode — no real export available.'], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    }
    const { data } = await client.get(endpoints.reports.exportStudents, {
      params: { week_start: weekStart || undefined, sheet: sheet || undefined },
      responseType: 'blob',
    });
    return data;
  },
};
