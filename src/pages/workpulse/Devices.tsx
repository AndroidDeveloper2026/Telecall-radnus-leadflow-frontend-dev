import { useMemo } from 'react';
import { Laptop, Monitor, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { get } from '../../services/api';
import { useDebounce, useFetch, useSocketEvent } from '../../hooks/hooks';
import { Empty, ErrorState, Loading } from '../../components/ui';
import { WpDevStatus, WpPerson, WpState } from '../../types';
import { fmtAgo, fmtDateTime } from '../../utils/format';
import { CatBadge, DevBadge, Filters, FilterBar, Kpi, StateBadge, toParams, useLookups } from './common';

interface Dev { employee: WpPerson; device: { _id: string; name: string; os?: string; version?: string; model?: string; firstSeenAt?: string; appState?: string } | null; type: 'DESKTOP' | 'MOBILE' | null; status: WpDevStatus; online: boolean; lastSeenAt: string | null; lastSyncAt: string | null; state: WpState }
interface Resp { items: Dev[]; summary: { total: number; online: number; background: number; offline: number; desktop: number; mobile: number; neverConnected: number } }
export function Devices({ admin, f, set }: { admin: boolean; f: Filters; set: (p: Partial<Filters>) => void }) {
  const lookups = useLookups(admin), search = useDebounce(f.search), params = useMemo(() => toParams({ ...f, search, from: '', to: '' }), [f, search]);
  const { data, loading, error, reload } = useFetch(() => get<Resp>('/workpulse/devices', params), [params]);
  useSocketEvent('workpulse.updated', () => reload(true));
  const s = data?.summary;
  return (
    <>
      <FilterBar f={f} set={set} admin={admin} lookups={lookups} showState={false} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi tone="slate" icon={<Monitor />} label="Registered devices" value={s?.total ?? '—'} /><Kpi tone="blue" icon={<Laptop />} label="Desktops" value={s?.desktop ?? '—'} /><Kpi tone="purple" icon={<Smartphone />} label="Phones" value={s?.mobile ?? '—'} />
        <Kpi tone="green" icon={<Wifi />} label="Online" value={s?.online ?? '—'} /><Kpi tone="yellow" icon={<Wifi />} label="Online (background)" value={s?.background ?? '—'} /><Kpi tone="red" icon={<WifiOff />} label="Offline" value={s?.offline ?? '—'} />
      </div>
      <div className="card overflow-hidden">
        {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
          <div className="overflow-x-auto px-3 py-2 sm:px-5">
            <table className="w-full min-w-[960px]">
              <thead><tr><th>Employee</th><th>Category · Department</th><th>Device</th><th>OS / version</th><th>Connection</th><th>Last heartbeat</th><th>Last synchronized</th></tr></thead>
              <tbody>{data?.items.map((r, i) => (
                <tr key={(r.device?._id || 'none') + r.employee._id + i}>
                  <td><p className="font-bold">{r.employee.name}</p><p className="text-xs text-slate-500">{r.employee.code}</p></td>
                  <td><CatBadge c={r.employee.category} /><p className="mt-1 text-xs text-slate-600">{r.employee.department}</p></td>
                  <td>{r.device ? <span className="flex items-center gap-2.5"><span className={`grid h-9 w-9 place-items-center rounded-xl ${r.type === 'MOBILE' ? 'bg-purple-50 text-purple-600' : 'bg-sky-50 text-sky-600'}`}>{r.type === 'MOBILE' ? <Smartphone size={17} /> : <Laptop size={17} />}</span><span><p className="font-semibold">{r.device.name}</p><p className="text-xs text-slate-500">{r.type === 'MOBILE' ? 'Mobile' : 'Desktop'}{r.device.model && r.device.model !== r.device.name ? ` · ${r.device.model}` : ''}</p></span></span> : <span className="text-slate-400">No device registered</span>}</td>
                  <td className="text-sm">{r.device ? <>{r.device.os || '—'}<span className="block text-xs text-slate-500">{r.device.version ? `v${r.device.version}` : ''}</span></> : '—'}</td>
                  <td>{r.device ? <span className="flex flex-wrap items-center gap-1.5"><DevBadge s={r.status} />{!r.online && r.state !== 'NOT_STARTED' && r.state !== 'ENDED' && <StateBadge s={r.state} />}</span> : '—'}</td>
                  <td className="text-sm">{r.lastSeenAt ? <>{fmtAgo(r.lastSeenAt)}<span className="block text-xs text-slate-400">{fmtDateTime(r.lastSeenAt)}</span></> : '—'}</td>
                  <td className="text-sm">{r.lastSyncAt ? <>{fmtAgo(r.lastSyncAt)}<span className="block text-xs text-slate-400">{fmtDateTime(r.lastSyncAt)}</span></> : '—'}</td>
                </tr>))}</tbody>
            </table>
            {!data?.items.length && <Empty text="No devices found" hint="Devices appear after an employee signs in to the desktop or mobile app." />}
          </div>
        )}
      </div>
    </>
  );
}
