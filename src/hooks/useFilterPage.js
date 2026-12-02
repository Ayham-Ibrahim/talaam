import { useState } from 'react';

/**
 * رقم صفحة يعود للأولى تلقائياً عند تغيّر أي فلتر من filterValues — بلا useEffect: الصفحة المحفوظة
 * مربوطة بقيم الفلاتر التي اختيرت معها، وتُهمل إن تغيّرت.
 */
export function useFilterPage(...filterValues) {
  const key = JSON.stringify(filterValues);
  const [state, setState] = useState({ key, page: 1 });
  const page = state.key === key ? state.page : 1;

  return [page, (next) => setState({ key, page: next })];
}
