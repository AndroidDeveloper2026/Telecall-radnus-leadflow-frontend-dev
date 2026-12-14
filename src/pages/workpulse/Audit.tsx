import { useState } from 'react';
import { get } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import { Empty, ErrorState, Loading, Pagination } from '../../components/ui';
import { Page } from '../../types';
import { fmtDateTime } from '../../utils/format';

interface Row { _id: string; action: string; entity?: string; createdAt: string; meta?: Record<string, unknown>; actor?: { name: string; role: string } | null }
const LABEL: Record<string, string> = { 'department.create': 'Created department', 'department.rename': 'Renamed department', 'department.activate': 'Activated department', 'department.deactivate': 'Deactivated department', 'department.coordinators': 'Changed department coordinators', 'staff.create': 'Created backend employee', 'staff.transfer': 'Transferred employee', 'people.coordinator': 'Assigned coordinator', 'people.activate': 'Activated employee', 'people.deactivate': 'Deactivated employee', 'people.password_reset': 'Reset password', 'rule.set': 'Set classification rule', 'rule.delete': 'Deleted classification rule', 'workpulse.policy.update': 'Updated policy', 'workpulse.auto_close': 'Auto-closed a missed End Day', 'workpulse.login': 'Desktop sign-in' };
const detail = (m?: Record<string, unknown>) => (m ? Object.entries(m).filter(([, v]) => v !== null && v !== undefined && typeof v !== 'object').map(([k, v]) => `${k}: ${String(v)}`).join(' · ') : '');
export function Audit() {
  const [page, setPage] = useState(1), [filter, setFilter] = useState('');
  const { data, loading, error, reload } = useFetch(() => get<Page<Row>>('/workpulse/audit', { page, limit: 25, ...(filter ? { action: filter } : {}) }), [page, filter]);
  return (
    <>
      <div className="mb-4 flex gap-2">{[['', 'All'], ['department', 'Departments'], ['staff', 'Employees'], ['rule', 'Classification'], ['workpulse', 'System']].map(([k, l]) => <button key={k} onClick={() => { setFilter(k); setPage(1); }} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${filter === k ? 'bg-[#d41528] text-white' : 'bg-white text-slate-600 shadow-sm'}`}>{l}</button>)}</div>
      <div className="card overflow-hidden">{error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
        <div className="overflow-x-auto px-3 py-2 sm:px-5"><table className="w-full min-w-[720px]"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Details</th></tr></thead>
          <tbody>{data?.items.map((r) => <tr key={r._id}><td className="whitespace-nowrap text-sm">{fmtDateTime(r.createdAt)}</td><td className="text-sm font-semibold">{r.actor?.name || 'System'}</td><td className="text-sm">{LABEL[r.action] || r.action}</td><td className="max-w-md truncate text-xs text-slate-500" title={detail(r.meta)}>{detail(r.meta) || '—'}</td></tr>)}</tbody></table>
          {!data?.items.length && <Empty text="No audit entries yet" />}</div>)}</div>
      {data && data.pages > 1 && <Pagination page={data} onChange={setPage} />}
    </>
  );
}
