import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { download, get } from '../../services/api';
import { useDebounce, useFetch } from '../../hooks/hooks';
import { Empty, ErrorState, Loading } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { WpReportData } from '../../types';
import { errMsg, fmtDateTime } from '../../utils/format';
import { Filters, FilterBar, toParams, useLookups } from './common';

const GROUPS: { title: string; items: [string, string][] }[] = [
  { title: 'People', items: [['employee', 'Employee-wise performance'], ['department', 'Department-wise performance'], ['telecalling', 'Telecalling'], ['oc', 'OC'], ['backend', 'Backend'], ['backend-department', 'Backend departments']] },
  { title: 'Time & attendance', items: [['attendance', 'Attendance'], ['working-hours', 'Working hours'], ['idle', 'Idle time'], ['break', 'Break time'], ['missed-end-day', 'Missed End Day']] },
  { title: 'Calls, desktop & mobile', items: [['calls', 'Calls'], ['desktop-activity', 'Desktop activity'], ['mobile-activity', 'Mobile activity']] },
  { title: 'Usage & devices', items: [['applications', 'Application usage'], ['websites', 'Website usage'], ['offline-devices', 'Device offline records']] },
];
const cell = (v: any, t?: string) => (v === '' || v == null ? '—' : t === 'dt' ? fmtDateTime(v) : t === 'pct' ? `${v}%` : v);

export function Reports({ admin, f, set }: { admin: boolean; f: Filters; set: (p: Partial<Filters>) => void }) {
  const toast = useToast(), lookups = useLookups(admin), [type, setType] = useState('employee'), [busy, setBusy] = useState(false), search = useDebounce(f.search);
  const params = useMemo(() => toParams({ ...f, search, state: '', online: '' }), [f, search]);
  const { data, loading, error, reload } = useFetch(() => get<WpReportData>(`/workpulse/reports/${type}`, { ...params, format: 'json' }), [type, params]);
  const exp = async (format: 'csv' | 'xlsx') => { setBusy(true); try { await download(`/workpulse/reports/${type}`, { ...params, format }, `workpulse-${type}-${f.from}.${format}`); } catch (e) { toast.err(errMsg(e)); } finally { setBusy(false); } };
  return (
    <div className="grid gap-6 lg:grid-cols-[230px,1fr]">
      <aside className="space-y-4">{GROUPS.map((g) => <div key={g.title} className="card p-3"><p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">{g.title}</p>
        {g.items.map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${type === k ? 'bg-[#d41528] text-white' : 'text-slate-600 hover:bg-slate-50'}`}>{l}</button>)}</div>)}</aside>
      <div className="min-w-0">
        <FilterBar f={f} set={set} admin={admin} lookups={lookups} showState={false} />
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div><h3 className="font-extrabold text-ink">{data?.title || 'Report'}</h3><p className="text-xs text-slate-500">{data ? `${data.rows.length} rows · real records from the database` : 'Loading…'}</p></div>
            <div className="flex gap-2"><button className="btn-ghost" disabled={busy} onClick={() => exp('csv')}><Download size={16} />CSV</button><button className="btn-ghost" disabled={busy} onClick={() => exp('xlsx')}><Download size={16} />Excel</button></div>
          </div>
          {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
            <div className="max-h-[60vh] overflow-auto px-3 py-2 sm:px-5">
              <table className="w-full min-w-[720px]"><thead><tr>{data?.columns.map((c) => <th key={c.key} className="sticky top-0">{c.label}</th>)}</tr></thead>
                <tbody>{data?.rows.slice(0, 500).map((r, i) => <tr key={i}>{data.columns.map((c) => <td key={c.key} className={`!py-2.5 ${c.type === 'min' || c.type === 'num' || c.type === 'pct' ? 'tabular-nums' : ''}`}>{cell(r[c.key], c.type)}</td>)}</tr>)}</tbody></table>
              {!data?.rows.length && <Empty text="No data for these filters" hint="Change the date range or filters." />}
              {(data?.rows.length || 0) > 500 && <p className="py-3 text-center text-xs text-slate-500">Showing the first 500 rows. Export for the full report.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
