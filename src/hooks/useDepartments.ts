import { useEffect, useSyncExternalStore } from 'react';
import { get } from '../services/api';
import { DEPARTMENTS, DEPT_LABEL, DeptItem } from '../types';

let items: DeptItem[] = []; const subs = new Set<() => void>();
export async function loadDepartments() {
  const r = await get<{ items: DeptItem[] }>('/departments'); items = r.items;
  DEPARTMENTS.splice(0, DEPARTMENTS.length, ...items.filter((d) => d.active).map((d) => d.code));
  items.forEach((d) => { DEPT_LABEL[d.code] = d.name; }); subs.forEach((f) => f());
}
export function useDepartments() {
  const list = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => items);
  useEffect(() => { loadDepartments().catch(() => {}); }, []);
  return list;
}
