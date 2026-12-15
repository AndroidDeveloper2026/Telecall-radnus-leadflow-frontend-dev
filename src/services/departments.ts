import { get, tokens } from './api';
import { DEPARTMENTS, DEPT_LABEL } from '../types';

export interface DeptInfo { key: string; name: string; active: boolean }

/**
 * Loads the business departments (Admission, Loan, plus any added by an admin / coordinator) and refreshes the live
 * DEPARTMENTS (active keys, for pickers) and DEPT_LABEL (all names, for badges) in place. Public before sign-in.
 */
export async function loadDepartments(): Promise<DeptInfo[]> {
  const rows = tokens.access ? (await get<{ items: DeptInfo[] }>('/departments')).items : await get<DeptInfo[]>('/departments/public');
  DEPARTMENTS.splice(0, DEPARTMENTS.length, ...rows.filter((d) => d.active).map((d) => d.key));
  for (const k of Object.keys(DEPT_LABEL)) delete DEPT_LABEL[k];
  rows.forEach((d) => { DEPT_LABEL[d.key] = d.name; });
  return rows;
}
