import { useEffect, useMemo } from 'react';
import { Activity, AlarmClock, Coffee, Gauge, Hourglass, Phone, Smartphone, Timer, UserCheck, UserMinus, Users, UserX, WifiOff, ClipboardX } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { get } from '../../services/api';
import { useDebounce, useFetch, useSocketEvent } from '../../hooks/hooks';
import { Empty, ErrorState, Loading } from '../../components/ui';
import { WpOverview } from '../../types';
import { fmtAgo, fmtClock, fmtMs, todayStr } from '../../utils/format';
import { Bar, CAT, CatBadge, DeviceChips, Filters, FilterBar, Kpi, StateBadge, toParams, useLookups } from './common';
import { EmployeeDetail } from './EmployeeDetail';

export function Monitor({ admin, f, set }: { admin: boolean; f: Filters; set: (p: Partial<Filters>) => void }) {
  const [sp, setSp] = useSearchParams(); const id = sp.get('emp');
  const lookups = useLookups(admin), search = useDebounce(f.search);
  const params = useMemo(() => toParams({ ...f, search }), [f, search]);
  const { data, loading, error, reload } = useFetch(() => get<WpOverview>('/workpulse/overview', params), [params]);
  const live = f.to === todayStr();
  const refresh = () => reload(true);
  useSocketEvent('workpulse.updated', refresh);
  useEffect(() => { if (!live) return; const t = setInterval(refresh, 30000); return () => clearInterval(t); }, [live, params]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = data?.summary, range = f.from !== f.to, open = (eid: string) => { const n = new URLSearchParams(sp); n.set('emp', eid); setSp(n); };
  const toggle = (k: 'state' | 'attendance', v: string) => set({ [k]: f[k] === v ? '' : v } as Partial<Filters>);

  return (
    <>
      <FilterBar f={f} set={set} admin={admin} lookups={lookups} />
      <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-7">
        <Kpi tone="slate" icon={<Users />} label="Total employees" value={s?.total ?? '—'} />
        <Kpi tone="green" icon={<UserCheck />} label={range ? 'Present (any day)' : 'Present'} value={s?.present ?? '—'} onClick={() => toggle('attendance', 'PRESENT')} active={f.attendance === 'PRESENT'} />
        <Kpi tone="green" icon={<Activity />} label="Working now" value={s?.working ?? '—'} onClick={() => toggle('state', 'WORKING')} active={f.state === 'WORKING'} />
        <Kpi tone="yellow" icon={<Hourglass />} label="Idle now" value={s?.idle ?? '—'} onClick={() => toggle('state', 'IDLE')} active={f.state === 'IDLE'} />
        <Kpi tone="blue" icon={<Coffee />} label="On break" value={s?.onBreak ?? '—'} onClick={() => toggle('state', 'ON_BREAK')} active={f.state === 'ON_BREAK'} />
        <Kpi tone="red" icon={<UserX />} label="Absent" value={s?.absent ?? '—'} onClick={() => toggle('attendance', 'ABSENT')} active={f.attendance === 'ABSENT'} />
        <Kpi tone="red" icon={<WifiOff />} label="Offline now" value={s?.offline ?? '—'} onClick={() => toggle('state', 'OFFLINE')} active={f.state === 'OFFLINE'} />
        <Kpi tone="red" icon={<AlarmClock />} label="Late arrivals" value={s?.late ?? '—'} onClick={() => toggle('attendance', 'LATE')} active={f.attendance === 'LATE'} />
        <Kpi tone="purple" icon={<ClipboardX />} label="Missed End Day" value={s?.missedEnd ?? '—'} onClick={() => toggle('attendance', 'MISSED_END')} active={f.attendance === 'MISSED_END'} />
        <Kpi tone="green" icon={<Timer />} label="Total working time" value={s ? fmtMs(s.activeMs) : '—'} />
        <Kpi tone="yellow" icon={<UserMinus />} label="Total idle time" value={s ? fmtMs(s.idleMs) : '—'} />
        <Kpi tone="blue" icon={<Gauge />} label="Total break time" value={s ? fmtMs(s.breakMs) : '—'} />
        <Kpi tone="purple" icon={<Phone />} label="Total call time" value={s ? fmtMs(s.callMs) : '—'} />
        <Kpi tone="purple" icon={<Smartphone />} label="Mobile active time" value={s ? fmtMs(s.mobileActiveMs) : '—'} />
      </div>
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        {s?.byCategory.map((c) => { const C = CAT[c.category], Icon = C.icon; return (
          <button key={c.category} onClick={() => set({ category: f.category === c.category ? '' : c.category, department: '' })} className={`flex items-center gap-4 rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:shadow-md ${f.category === c.category ? 'border-[#d41528] ring-2 ring-[#d41528]/15' : 'border-slate-100'}`}>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0f0f14] text-white"><Icon size={22} /></span>
            <span className="flex-1"><span className="block text-sm font-extrabold text-ink">{C.label}</span><span className="block text-xs text-slate-500">{c.present} present of {c.total}{live && !range ? ` · ${c.working} working` : ''}</span><span className="mt-1.5 block"><Bar pct={c.total ? (c.present / c.total) * 100 : 0} tone="bg-[#d41528]" /></span></span>
          </button>); })}
      </div>

      <div className="card overflow-hidden">
        {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
          <div className="overflow-x-auto px-3 py-2 sm:px-5">
            <table className="w-full min-w-[1240px]">
              <thead><tr><th>Employee</th><th>Category · Department</th><th>Coordinator</th><th>Status</th><th>Devices</th>{range ? <><th>Present</th><th>Late</th><th>Missed End</th></> : <><th>Check-in</th><th>Check-out</th></>}<th>Working</th><th>Call</th><th>Idle</th><th>Break</th><th className="w-36">Productivity</th>{!range && <th>Heartbeat</th>}</tr></thead>
              <tbody>{data?.items.map((r) => (
                <tr key={r.employee._id} onClick={() => open(r.employee._id)} className="cursor-pointer transition-colors hover:bg-slate-50">
                  <td><p className="font-bold text-ink">{r.employee.name}</p><p className="text-xs text-slate-500">{r.employee.code || r.employee.email}</p></td>
                  <td><CatBadge c={r.employee.category} /><p className="mt-1 text-xs font-medium text-slate-600">{r.employee.department}</p></td>
                  <td className="text-sm text-slate-600">{r.employee.coordinator?.name || <span className="text-slate-400">Unassigned</span>}</td>
                  <td><StateBadge s={r.state} />{r.missedEnd && !range && <span className="mt-1 block text-[11px] font-semibold text-brand-600">Missed End Day</span>}</td>
                  <td><DeviceChips devices={r.devices} /></td>
                  {range ? <><td className="tabular-nums">{r.daysPresent}</td><td className="tabular-nums">{r.lateDays || '—'}</td><td className="tabular-nums">{r.missedEndDays || '—'}</td></> : <>
                    <td className="whitespace-nowrap tabular-nums">{fmtClock(r.startAt)}{r.lateByMin > 0 && <span className="ml-1.5 rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-500">+{r.lateByMin}m</span>}</td>
                    <td className="whitespace-nowrap tabular-nums">{r.endAt ? fmtClock(r.endAt) : '—'}</td></>}
                  <td className="font-semibold tabular-nums">{fmtMs(r.activeMs)}</td><td className="tabular-nums text-fuchsia-600">{fmtMs(r.callMs)}</td><td className="tabular-nums text-amber-600">{fmtMs(r.idleMs)}</td><td className="tabular-nums text-blue-600">{fmtMs(r.breakMs)}</td>
                  <td>{r.productivity.trackedMs ? <div className="flex items-center gap-2"><Bar pct={r.productivity.pct} /><span className="w-12 shrink-0 text-right text-xs font-bold tabular-nums">{r.productivity.pct}%</span></div> : <span className="text-slate-400">—</span>}</td>
                  {!range && <td className="whitespace-nowrap text-xs text-slate-500"><span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${r.online ? 'bg-emerald-500' : 'bg-slate-300'}`} />{r.lastSeenAt ? fmtAgo(r.lastSeenAt) : 'never'}</td>}
                </tr>))}</tbody>
            </table>
            {!data?.items.length && <Empty text={data?.totalInScope ? 'No employees match these filters' : 'No employees to monitor yet'} hint={data?.totalInScope ? 'Clear a filter to see more.' : 'Employees appear here after they sign in to the WorkPulse desktop app.'} />}
          </div>
        )}
      </div>
      <EmployeeDetail id={id} day={f.to} onClose={() => { const n = new URLSearchParams(sp); n.delete('emp'); setSp(n); }} />
    </>
  );
}
