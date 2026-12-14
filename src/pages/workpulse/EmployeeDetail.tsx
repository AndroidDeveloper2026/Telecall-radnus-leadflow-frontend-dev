import { useState } from 'react';
import { Activity, AppWindow, Coffee, Gauge, Globe, Hourglass, Monitor, Wifi, WifiOff } from 'lucide-react';
import { Bar, CartesianGrid, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { get } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import { Badge, ErrorState, Loading, Modal } from '../../components/ui';
import { WpDetail, WpEvent } from '../../types';
import { fmtAgo, fmtClock, fmtDateTime, fmtDay, fmtDuration, fmtMs } from '../../utils/format';
import { CatBadge, CLASS_BAR, Kpi, StateBadge } from './common';
import { UsageList, UsageModal } from './UsagePanel';

const EV: Record<WpEvent['type'], [string, string]> = {
  START_DAY: ['Started the day', 'bg-emerald-500'], TAKE_BREAK: ['Went on break', 'bg-blue-400'], END_BREAK: ['Back from break', 'bg-emerald-500'], END_DAY: ['Ended the day', 'bg-[#d41528]'],
  IDLE_START: ['Became idle (inactive since this time)', 'bg-amber-400'], IDLE_END: ['Activity resumed', 'bg-emerald-500'], OFFLINE_START: ['App / PC went offline', 'bg-slate-400'], OFFLINE_END: ['Back online', 'bg-emerald-500'],
};
const REASON: Record<string, string> = { AUTO_CUTOFF: 'closed automatically at cutoff', AUTO_NEW_DAY: 'closed automatically (not ended before next day)', APP_CLOSED: 'app closed', APP_STARTED: 'app restarted', sleep: 'computer slept' };
const SEG = { work: 'bg-emerald-500', idle: 'bg-amber-400', break: 'bg-blue-400', offline: 'bg-slate-300' };

function Timeline({ d }: { d: WpDetail }) {
  if (!d.events.length) return <p className="text-sm text-slate-400">No activity recorded for this day.</p>;
  const segs = d.intervals.map((i) => ({ ...i, a: Date.parse(i.from), b: Date.parse(i.to) })), first = segs.length ? segs[0].a : Date.parse(d.events[0].ts), last = segs.length ? segs[segs.length - 1].b : first, span = Math.max(last - first, 1);
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr,320px]">
      <div>
        <div className="flex h-6 w-full overflow-hidden rounded-full bg-slate-100">{segs.map((s, i) => <div key={i} className={SEG[s.kind]} style={{ width: `${((s.b - s.a) / span) * 100}%` }} title={`${s.kind} · ${fmtMs(s.b - s.a)} · ${fmtClock(s.from)}–${fmtClock(s.to)}`} />)}</div>
        <div className="mt-1.5 flex justify-between text-[11px] text-slate-500"><span>{fmtClock(new Date(first).toISOString())}</span><span>{fmtClock(new Date(last).toISOString())}</span></div>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">{([['work', 'Working'], ['idle', 'Idle'], ['break', 'Break'], ['offline', 'Offline']] as const).map(([k, l]) => <span key={k} className="flex items-center gap-1.5"><i className={`h-2.5 w-2.5 rounded-full ${SEG[k]}`} />{l}</span>)}</div>
      </div>
      <ol className="max-h-60 space-y-1.5 overflow-y-auto pr-1 text-sm">
        {[...d.events].reverse().map((e) => (
          <li key={e.id} className="flex items-start gap-2.5 rounded-xl px-2 py-1.5 odd:bg-slate-50"><i className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${EV[e.type][1]}`} /><span className="flex-1"><span className="font-medium">{EV[e.type][0]}</span>{e.reason && REASON[e.reason] && <span className="block text-[11px] text-slate-500">{REASON[e.reason]}</span>}</span><span className="tabular-nums text-slate-500">{fmtClock(e.ts)}</span></li>
        ))}
      </ol>
    </div>
  );
}

export function EmployeeDetail({ id, day, onClose }: { id: string | null; day: string; onClose: () => void }) {
  const { data: d, loading, error, reload } = useFetch(() => (id ? get<WpDetail>(`/workpulse/employees/${id}`, { day, history: 7 }) : Promise.resolve(null)), [id, day]);
  const [usage, setUsage] = useState<'app' | 'site' | null>(null);
  const chart = d?.history.map((h) => ({ day: h.day.slice(5), Working: +(h.activeMs / 3600000).toFixed(2), Idle: +(h.idleMs / 3600000).toFixed(2), Break: +(h.breakMs / 3600000).toFixed(2) })) || [];
  const p = d?.productivity;
  return (
    <>
      <Modal open={!!id} onClose={() => { if (!usage) onClose(); }} title={d?.employee.name || 'Employee'} wide="xl">
        {error ? <ErrorState msg={error} retry={reload} /> : loading || !d ? <Loading /> : (
          <div className="space-y-6">
            <div className="grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
              {([['Employee ID', d.employee.code || '—'], ['Email', d.employee.email], ['Department', d.employee.department], ['Coordinator', d.employee.coordinator?.name || 'Unassigned']] as const).map(([k, v]) => <div key={k} className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</p><p className="truncate text-sm font-semibold text-ink" title={String(v)}>{v}</p></div>)}
              <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Monitoring category</p><CatBadge c={d.employee.category} /></div>
              <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Attendance</p><div className="flex flex-wrap items-center gap-1.5"><StateBadge s={d.state} />{d.lateByMin > 0 && <Badge tone="red">Late {d.lateByMin}m</Badge>}{d.earlyByMin > 0 && <Badge tone="yellow">Left {d.earlyByMin}m early</Badge>}{d.missedEnd && <Badge tone="purple">Missed End Day</Badge>}</div></div>
              <div className="sm:col-span-2"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Device</p>
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">{d.online ? <Wifi size={15} className="text-emerald-600" /> : <WifiOff size={15} className="text-slate-400" />}{d.device?.hostname ? `${d.device.hostname} · ${d.device.platform} · v${d.device.version}` : d.device || d.lastSeenAt ? 'Desktop connected (device details pending)' : 'No desktop app registered'}<span className="text-xs font-normal text-slate-500">{d.online ? 'Online' : 'Offline'} · last heartbeat {fmtAgo(d.device?.lastSeenAt || d.lastSeenAt)}</span></p></div>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              <Kpi tone="slate" icon={<Monitor />} label="Check-in" value={fmtClock(d.startAt)} />
              <Kpi tone="slate" icon={<Monitor />} label="Check-out" value={d.endAt ? fmtClock(d.endAt) : '—'} />
              <Kpi tone="green" icon={<Activity />} label="Working" value={fmtMs(d.activeMs)} />
              <Kpi tone="yellow" icon={<Hourglass />} label={`Idle (${d.idleCount}×)`} value={fmtMs(d.idleMs)} />
              <Kpi tone="blue" icon={<Coffee />} label={`Break (${d.breaks}×)`} value={fmtMs(d.breakMs)} />
              <Kpi tone="purple" icon={<Gauge />} label="Productivity" value={p?.trackedMs ? `${p.pct}%` : '—'} />
            </div>
            {(d.offlineMs > 0 || d.calls > 0 || d.autoClosed) && <p className="text-sm text-slate-600">{d.offlineMs > 0 && <>Unobserved (app/PC off): <b>{fmtMs(d.offlineMs)}</b> · </>}{d.calls > 0 && <>Calls: <b>{d.calls}</b> · talk time <b>{fmtDuration(d.talkSeconds)}</b> · </>}{d.autoClosed && <>Day closed by the system at <b>{fmtClock(d.endAt)}</b> ({d.endReason === 'AUTO_NEW_DAY' ? 'not ended before next day' : 'cutoff time'}), recorded {fmtDateTime(d.closedAt)}</>}</p>}

            <section><h3 className="mb-3 text-sm font-extrabold text-ink">Daily activity timeline · {fmtDay(d.day)}</h3><Timeline d={d} /></section>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-100 p-4">
                <div className="mb-2 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><AppWindow size={16} />Application usage</h3><button className="text-sm font-semibold text-[#d41528] hover:underline" onClick={() => setUsage('app')}>View all ({d.apps.length})</button></div>
                {p && p.trackedMs > 0 && <div className="mb-2 flex h-2.5 overflow-hidden rounded-full bg-slate-100">{(['productive', 'neutral', 'unproductive'] as const).map((c) => <div key={c} className={CLASS_BAR[c]} style={{ width: `${(p[c] / p.trackedMs) * 100}%` }} />)}</div>}
                <UsageList rows={d.apps} kind="app" limit={5} />
              </section>
              <section className="rounded-2xl border border-slate-100 p-4">
                <div className="mb-2 flex items-center justify-between"><h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Globe size={16} />Website usage</h3><button className="text-sm font-semibold text-[#d41528] hover:underline" onClick={() => setUsage('site')}>View all ({d.sites.length})</button></div>
                <UsageList rows={d.sites} kind="site" limit={5} />
              </section>
            </div>

            <section>
              <h3 className="mb-3 text-sm font-extrabold text-ink">Last 7 days</h3>
              <div className="grid gap-5 lg:grid-cols-[1fr,1fr]">
                <div className="h-52"><ResponsiveContainer><BarChart data={chart} margin={{ left: -18, right: 4, top: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" /><XAxis dataKey="day" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} unit="h" /><Tooltip /><Bar dataKey="Working" stackId="a" fill="#10b981" /><Bar dataKey="Idle" stackId="a" fill="#fbbf24" /><Bar dataKey="Break" stackId="a" fill="#60a5fa" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
                <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th>Date</th><th>Status</th><th>In</th><th>Out</th><th>Working</th></tr></thead>
                  <tbody>{[...d.history].reverse().map((h) => <tr key={h.day}><td className="!py-2">{fmtDay(h.day)}</td><td className="!py-2"><StateBadge s={h.state} /></td><td className="!py-2 tabular-nums">{fmtClock(h.startAt)}</td><td className="!py-2 tabular-nums">{fmtClock(h.endAt)}{h.missedEnd && <span className="ml-1 text-[10px] font-bold text-brand-600">AUTO</span>}</td><td className="!py-2 font-semibold tabular-nums">{fmtMs(h.activeMs)}</td></tr>)}</tbody></table></div>
              </div>
            </section>
          </div>
        )}
      </Modal>
      {d && <UsageModal open={usage === 'app'} onClose={() => setUsage(null)} kind="app" rows={d.apps} who={d.employee.name} />}
      {d && <UsageModal open={usage === 'site'} onClose={() => setUsage(null)} kind="site" rows={d.sites} who={d.employee.name} />}
    </>
  );
}
