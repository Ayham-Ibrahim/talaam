import { client } from '@/api/client';
import { endpoints } from '@/api/endpoints';

/** إدارة "خانات" منهج+صف → مواد صحيحة (شاشة الأدمن) — راجع CurriculumSubjectAdminController */
export const adminCurriculumSubjectService = {
  async list({ curriculumId, grade } = {}) {
    const { data } = await client.get(endpoints.admin.curriculumSubjects, {
      params: { curriculum_id: curriculumId, grade },
    });
    return data.data;
  },

  async create(payload) {
    const { data } = await client.post(endpoints.admin.curriculumSubjects, payload);
    return data.data;
  },

  /** تعديل خانة كاملة بطلب واحد — إن فشل تبقى الخانة القديمة كما هي */
  async updateSlot(payload) {
    const { data } = await client.put(endpoints.admin.curriculumSubjectSlot, payload);
    return data.data;
  },

  async remove(id) {
    const { data } = await client.delete(endpoints.admin.curriculumSubjectItem(id));
    return data.data;
  },

  /** @returns {Promise<{imported:number, skipped_existing:number, failed:number, errors:Array<{row:number, errors:object}>}>} */
  async importFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await client.post(endpoints.admin.curriculumSubjectsImport, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return data.data;
  },
};
