import { useMemo } from 'react';
import { Monitor, Wifi, WifiOff } from 'lucide-react';
import { get } from '../../services/api';
import { useDebounce, useFetch, useSocketEvent } from '../../hooks/hooks';
import { Empty, ErrorState, Loading } from '../../components/ui';
import { WpPerson, WpState } from '../../types';
import { fmtAgo, fmtDateTime } from '../../utils/format';
import { CatBadge, Filters, FilterBar, Kpi, StateBadge, toParams, useLookups } from './common';

interface Dev { employee: WpPerson; device: { hostname: string; platform: string; version: string; firstSeenAt?: string } | null; lastSeenAt: string | null; online: boolean; offlineForMin: number | null; state: WpState }
export function Devices({ admin, f, set }: { admin: boolean; f: Filters; set: (p: Partial<Filters>) => void }) {
  const lookups = useLookups(admin), search = useDebounce(f.search), params = useMemo(() => toParams({ ...f, search, from: '', to: '' }), [f, search]);
  const { data, loading, error, reload } = useFetch(() => get<{ items: Dev[]; summary: { total: number; online: number; offline: number; neverConnected: number } }>('/workpulse/devices', params), [params]);
  useSocketEvent('workpulse.updated', () => reload(true));
  const s = data?.summary;
  return (
    <>
      <FilterBar f={f} set={set} admin={admin} lookups={lookups} showState={false} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi tone="slate" icon={<Monitor />} label="Devices" value={s ? s.total - s.neverConnected : '—'} /><Kpi tone="green" icon={<Wifi />} label="Online" value={s?.online ?? '—'} />
        <Kpi tone="red" icon={<WifiOff />} label="Offline" value={s?.offline ?? '—'} /><Kpi tone="yellow" icon={<Monitor />} label="Never connected" value={s?.neverConnected ?? '—'} />
      </div>
      <div className="card overflow-hidden">
        {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
          <div className="overflow-x-auto px-3 py-2 sm:px-5">
            <table className="w-full min-w-[900px]">
              <thead><tr><th>Employee</th><th>Category · Department</th><th>Device</th><th>App version</th><th>Connection</th><th>Last heartbeat</th><th>First seen</th></tr></thead>
              <tbody>{data?.items.map((r) => (
                <tr key={r.employee._id}>
                  <td><p className="font-bold">{r.employee.name}</p><p className="text-xs text-slate-500">{r.employee.code}</p></td>
                  <td><CatBadge c={r.employee.category} /><p className="mt-1 text-xs text-slate-600">{r.employee.department}</p></td>
                  <td>{r.device ? <><p className="font-semibold">{r.device.hostname}</p><p className="text-xs text-slate-500">{r.device.platform}</p></> : <span className="text-slate-400">No desktop registered</span>}</td>
                  <td className="tabular-nums">{r.device?.version || '—'}</td>
                  <td>{r.device ? <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${r.online ? 'bg-emerald-500' : 'bg-slate-300'}`} /><span className="text-sm font-semibold">{r.online ? 'Online' : 'Offline'}</span>{!r.online && r.state !== 'NOT_STARTED' && <StateBadge s={r.state} />}</span> : '—'}</td>
                  <td className="text-sm">{r.lastSeenAt ? <>{fmtAgo(r.lastSeenAt)}<span className="block text-xs text-slate-400">{fmtDateTime(r.lastSeenAt)}</span></> : '—'}</td>
                  <td className="text-xs text-slate-500">{fmtDateTime(r.device?.firstSeenAt)}</td>
                </tr>))}</tbody>
            </table>
            {!data?.items.length && <Empty text="No devices found" />}
          </div>
        )}
      </div>
    </>
  );
}
