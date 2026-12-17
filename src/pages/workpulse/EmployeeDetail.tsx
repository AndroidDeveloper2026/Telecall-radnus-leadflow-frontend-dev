import { useState } from 'react';
import { Activity, CalendarClock, Clock, Coffee, Hourglass, Laptop, Monitor, Phone, Smartphone } from 'lucide-react';
import { Bar, CartesianGrid, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { get } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import { Badge, ErrorState, Loading, Modal } from '../../components/ui';
import { WpDetail, WpSeg, WpTimelineEntry } from '../../types';
import { fmtAgo, fmtClock, fmtDateTime, fmtDay, fmtMs } from '../../utils/format';
import { CatBadge, DevBadge, Kpi, StateBadge } from './common';
import { UsageTabs } from './UsagePanel';

const SEG: Record<WpSeg, { cls: string; label: string }> = { DESKTOP_ACTIVE: { cls: 'bg-sky-500', label: 'Desktop active' }, MOBILE_APP: { cls: 'bg-purple-500', label: 'Mobile app' }, MOBILE_CALL: { cls: 'bg-fuchsia-600', label: 'Mobile call' }, IDLE: { cls: 'bg-amber-400', label: 'Idle' }, BREAK: { cls: 'bg-blue-300', label: 'Break' }, OFFLINE: { cls: 'bg-slate-300', label: 'Offline' } };
const KIND: Record<WpTimelineEntry['kind'], { dot: string; icon: typeof Clock }> = { ATTENDANCE: { dot: 'bg-emerald-500', icon: Clock }, DESKTOP: { dot: 'bg-sky-500', icon: Laptop }, MOBILE: { dot: 'bg-purple-500', icon: Smartphone }, CALL: { dot: 'bg-fuchsia-600', icon: Phone }, BREAK: { dot: 'bg-blue-400', icon: Coffee }, IDLE: { dot: 'bg-amber-400', icon: Hourglass }, OFFLINE: { dot: 'bg-slate-400', icon: Monitor } };
const SRC = { DESKTOP: 'bg-sky-50 text-sky-600', MOBILE: 'bg-purple-50 text-purple-600', SYSTEM: 'bg-slate-100 text-slate-500' } as const;

function Strip({ d }: { d: WpDetail }) {
  const segs = d.segments.map((s) => ({ ...s, a: Date.parse(s.from), b: Date.parse(s.to) }));
  if (!segs.length) return <p className="text-sm text-slate-400">No activity recorded for this day.</p>;
  const first = segs[0].a, last = segs[segs.length - 1].b, span = Math.max(last - first, 1), used = new Set(segs.map((s) => s.kind));
  return (
    <div>
      <div className="flex h-6 w-full overflow-hidden rounded-full bg-slate-100">{segs.map((s, i) => <div key={i} className={SEG[s.kind].cls} style={{ width: `${((s.b - s.a) / span) * 100}%` }} title={`${SEG[s.kind].label} · ${fmtMs(s.b - s.a)} · ${fmtClock(s.from)}–${fmtClock(s.to)}`} />)}</div>
      <div className="mt-1.5 flex justify-between text-[11px] text-slate-500"><span>{fmtClock(new Date(first).toISOString())}</span><span>{fmtClock(new Date(last).toISOString())}</span></div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">{(Object.keys(SEG) as WpSeg[]).filter((k) => used.has(k)).map((k) => <span key={k} className="flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full ${SEG[k].cls}`} />{SEG[k].label}</span>)}</div>
    </div>
  );
}

function Timeline({ items }: { items: WpTimelineEntry[] }) {
  const [all, setAll] = useState(false), list = [...items].reverse(), shown = all ? list : list.slice(0, 12);
  if (!items.length) return <p className="text-sm text-slate-400">No activity recorded for this day.</p>;
  return (
    <div>
      <ol className="relative space-y-0.5 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-slate-200">
        {shown.map((e) => { const K = KIND[e.kind], I = K.icon; return (
          <li key={e.id} className="relative flex items-start gap-3 rounded-xl px-1 py-1.5">
            <span className={`z-10 grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full text-white ${K.dot}`}><I size={14} /></span>
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink">{e.label}<span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${SRC[e.source]}`}>{e.source === 'SYSTEM' ? 'System' : e.source === 'MOBILE' ? 'Mobile' : 'Desktop'}</span></p>{e.detail && <p className="text-xs text-slate-500">{e.detail}</p>}</div>
            <span className="shrink-0 pt-1 text-sm tabular-nums text-slate-500">{fmtClock(e.ts)}</span>
          </li>); })}
      </ol>
      {list.length > 12 && <button className="mt-2 text-sm font-semibold text-[#d41528] hover:underline" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${list.length} events`}</button>}
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-sm last:border-0"><span className="text-slate-500">{k}</span><span className="font-semibold text-ink">{v}</span></div>;

export function EmployeeDetail({ id, day, onClose }: { id: string | null; day: string; onClose: () => void }) {
  const { data: d, loading, error, reload } = useFetch(() => (id ? get<WpDetail>(`/workpulse/employees/${id}`, { day, history: 7 }) : Promise.resolve(null)), [id, day]);
  const chart = d?.history.map((h) => ({ day: h.day.slice(5), Working: +(h.activeMs / 3600000).toFixed(2), Idle: +(h.idleMs / 3600000).toFixed(2), Break: +(h.breakMs / 3600000).toFixed(2), Calls: +(h.callMs / 3600000).toFixed(2) })) || [];
  const u = d?.unified;
  return (
    <Modal open={!!id} onClose={onClose} title={d?.employee.name || 'Employee'} wide="xl">
      {error ? <ErrorState msg={error} retry={reload} /> : loading || !d || !u ? <Loading /> : (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {([['Employee ID', d.employee.code || '—'], ['Email', d.employee.email], ['Department', d.employee.department], ['Coordinator', d.employee.coordinator?.name || 'Unassigned']] as const).map(([k, v]) => <div key={k} className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</p><p className="truncate text-sm font-semibold text-ink" title={String(v)}>{v}</p></div>)}
            <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Monitoring category</p><CatBadge c={d.employee.category} /></div>
            <div className="sm:col-span-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Attendance · {fmtDay(d.day)}</p><div className="flex flex-wrap items-center gap-1.5"><StateBadge s={d.state} />{d.lateByMin > 0 && <Badge tone="red">Late {d.lateByMin}m</Badge>}{d.earlyByMin > 0 && <Badge tone="yellow">Left {d.earlyByMin}m early</Badge>}{d.missedEnd && <Badge tone="purple">Missed End Day</Badge>}<span className="text-sm text-slate-600">Check-in <b>{fmtClock(d.startAt)}</b> · Check-out <b>{d.endAt ? fmtClock(d.endAt) : '—'}</b>{d.autoClosed && <> · closed by system {fmtDateTime(d.closedAt)}</>}</span></div></div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Kpi tone="slate" icon={<CalendarClock />} label="Attendance time" value={fmtMs(u.attendanceMs)} sub={`${fmtClock(d.startAt)} → ${d.endAt ? fmtClock(d.endAt) : 'now'}`} />
            <Kpi tone="green" icon={<Activity />} label="Total work time" value={fmtMs(u.workMs)} sub="desktop + mobile, counted once" />
            <Kpi tone="blue" icon={<Coffee />} label="Break time" value={fmtMs(u.breakMs)} sub={`${d.breaks} break${d.breaks === 1 ? '' : 's'}`} />
            <Kpi tone="yellow" icon={<Hourglass />} label="Idle time" value={fmtMs(u.idleMs)} sub={`${d.idleCount} idle period${d.idleCount === 1 ? '' : 's'}`} />
            <Kpi tone="purple" icon={<Phone />} label="Customer call time" value={fmtMs(u.callMs)} sub={u.workMs ? `${Math.round((u.callMs / u.workMs) * 100)}% of work time` : 'part of work time'} />
          </div>

          <section><h3 className="mb-3 text-sm font-extrabold text-ink">Unified activity timeline strip</h3><Strip d={d} />{u.offlineMs > 0 && <p className="mt-2 text-xs text-slate-500">Unobserved time (all devices offline): {fmtMs(u.offlineMs)}</p>}</section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-100 p-4">
              <div className="mb-1 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Laptop size={16} />Desktop</h3><DevBadge s={u.desktop.status} /></div>
              {u.desktop.status === 'NONE' ? <p className="py-3 text-sm text-slate-400">No desktop app registered for this employee.</p> : <>
                <Row k="Desktop active time" v={fmtMs(u.desktop.activeMs)} /><Row k="Desktop idle time" v={fmtMs(u.desktop.idleMs)} /><Row k="Applications tracked" v={`${d.apps.length} apps · ${d.sites.length} websites`} /><Row k="Last heartbeat" v={fmtAgo(u.desktop.lastHeartbeat)} /></>}
            </section>
            <section className="rounded-2xl border border-slate-100 p-4">
              <div className="mb-1 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Smartphone size={16} />Mobile</h3><DevBadge s={u.mobile.status} /></div>
              {u.mobile.status === 'NONE' ? <p className="py-3 text-sm text-slate-400">No mobile device registered for this employee.</p> : <>
                <Row k="Mobile app active time" v={fmtMs(u.mobile.activeMs)} /><Row k="Customer call time" v={fmtMs(u.mobile.callMs)} /><Row k="Mobile work activity" v={`${u.mobile.sessions.length} app session${u.mobile.sessions.length === 1 ? '' : 's'}`} /><Row k="Last mobile heartbeat" v={fmtAgo(u.mobile.lastHeartbeat)} /></>}
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-100 p-4">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-ink"><Activity size={16} />Current activity</h3>
              {!d.current.length ? <p className="py-2 text-sm text-slate-400">{d.state === 'OFFLINE' ? 'Employee is offline.' : d.state === 'ON_BREAK' ? 'On a break.' : d.day !== new Date().toLocaleDateString('en-CA') ? 'Live activity is shown for today only.' : 'No live activity right now.'}</p> : <ul className="space-y-2">{d.current.map((c) => (
                <li key={c.name + c.device} className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5"><span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">{c.icon ? <img src={c.icon} alt="" className="h-7 w-7 object-contain" /> : c.device === 'MOBILE' ? (c.status === 'On Call' ? <Phone size={18} className="text-fuchsia-600" /> : <Smartphone size={18} className="text-purple-600" />) : <Laptop size={18} className="text-sky-600" />}</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{c.name}</p><p className="text-xs text-slate-500">{c.device === 'MOBILE' ? 'Mobile' : 'Desktop'} · {fmtMs(c.durationMs)}</p></div><Badge tone={c.status === 'On Call' ? 'purple' : c.status.includes('Idle') ? 'yellow' : 'green'} dot>{c.status}</Badge></li>))}</ul>}
            </section>
            <section className="rounded-2xl border border-slate-100 p-4">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-ink"><Monitor size={16} />Connected devices</h3>
              {!d.devices.length ? <p className="py-2 text-sm text-slate-400">No devices registered.</p> : <ul className="space-y-2">{d.devices.map((v) => (
                <li key={v._id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white">{v.type === 'MOBILE' ? <Smartphone size={18} className="text-purple-600" /> : <Laptop size={18} className="text-sky-600" />}</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{v.name}{v.model && v.model !== v.name ? ` · ${v.model}` : ''}</p><p className="truncate text-xs text-slate-500">{v.type === 'MOBILE' ? 'Mobile' : 'Desktop'}{v.os ? ` · ${v.os}` : ''}{v.version ? ` · v${v.version}` : ''} · heartbeat {fmtAgo(v.lastSeenAt)} · synced {fmtAgo(v.lastSyncAt)}</p></div><DevBadge s={v.status} /></li>))}</ul>}
            </section>
          </div>

          <section><h3 className="mb-3 text-sm font-extrabold text-ink">Activity timeline</h3><Timeline items={d.timeline} /></section>
          <section><h3 className="mb-3 text-sm font-extrabold text-ink">Usage</h3><UsageTabs apps={d.apps} sites={d.sites} mobile={d.mobileUsage} calls={d.callsList} /></section>

          <section>
            <h3 className="mb-3 text-sm font-extrabold text-ink">Last 7 days</h3>
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="h-56"><ResponsiveContainer><BarChart data={chart} margin={{ left: -18, right: 4, top: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" /><XAxis dataKey="day" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} unit="h" /><Tooltip /><Bar dataKey="Working" stackId="a" fill="#10b981" /><Bar dataKey="Idle" stackId="a" fill="#fbbf24" /><Bar dataKey="Break" stackId="a" fill="#60a5fa" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th>Date</th><th>Status</th><th>Work</th><th>Call</th><th>Desktop</th><th>Mobile</th></tr></thead>
                <tbody>{[...d.history].reverse().map((h) => <tr key={h.day}><td className="!py-2 whitespace-nowrap">{fmtDay(h.day)}</td><td className="!py-2"><StateBadge s={h.state} /></td><td className="!py-2 font-semibold tabular-nums">{fmtMs(h.activeMs)}</td><td className="!py-2 tabular-nums">{fmtMs(h.callMs)}</td><td className="!py-2 tabular-nums">{fmtMs(h.desktopActiveMs)}</td><td className="!py-2 tabular-nums">{fmtMs(h.mobileActiveMs)}</td></tr>)}</tbody></table></div>
            </div>
          </section>
        </div>
      )}
    </Modal>
  );
}
