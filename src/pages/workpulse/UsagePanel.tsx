import { useMemo, useState } from 'react';

import { AppWindow, Globe, Search } from 'lucide-react';
import { Badge, Empty, Modal } from '../../components/ui';
import { WpClass, WpUsageRow } from '../../types';
import { fmtAgo, fmtMs } from '../../utils/format';
import { Bar, CLASS_BAR, CLASS_LABEL, CLASS_TONE } from './common';

const CLASSES: WpClass[] = ['productive', 'neutral', 'unproductive'];
const initial = (n: string) => n.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '?';
function Tile({ r, kind }: { r: WpUsageRow; kind: 'app' | 'site' }) {
  const [bad, setBad] = useState(false);
  return <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-[11px] font-bold text-slate-500">{r.icon && !bad ? <img src={r.icon} alt="" className="h-7 w-7 object-contain" onError={() => setBad(true)} /> : kind === 'site' ? <Globe size={17} /> : initial(r.name)}</span>;
}

/** Compact usage list: app icon / favicon-style tile, name, duration, share, classification, last active. */
export function UsageList({ rows, kind, limit }: { rows: WpUsageRow[]; kind: 'app' | 'site'; limit?: number }) {
  const list = limit ? rows.slice(0, limit) : rows, max = Math.max(1, ...rows.map((r) => r.ms));
  if (!list.length) return <Empty text={kind === 'app' ? 'No application usage reported' : 'No website usage reported'} hint="Usage appears after the employee starts the day in the desktop app." />;
  return (
    <ul className="divide-y divide-slate-100">
      {list.map((r) => (
        <li key={r.name} className="flex items-center gap-3 py-2.5">
          <Tile r={r} kind={kind} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3"><span className="truncate text-sm font-semibold text-ink" title={r.name}>{r.name}</span><span className="shrink-0 text-sm font-bold tabular-nums">{fmtMs(r.ms)}</span></div>
            <div className="mt-1.5 flex items-center gap-3"><div className="flex-1"><Bar pct={(r.ms / max) * 100} tone={CLASS_BAR[r.category]} /></div><span className="w-11 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-500">{r.pct}%</span></div>
          </div>
          <div className="hidden w-28 shrink-0 flex-col items-end gap-1 sm:flex"><Badge tone={CLASS_TONE[r.category]}>{CLASS_LABEL[r.category]}</Badge><span className="text-[11px] text-slate-400">{r.lastAt ? `Active ${fmtAgo(r.lastAt)}` : '—'}</span></div>
        </li>
      ))}
    </ul>
  );
}

/** Popup with totals, search and category filter. Works for applications and websites. */
export function UsageModal({ open, onClose, kind, rows, who }: { open: boolean; onClose: () => void; kind: 'app' | 'site'; rows: WpUsageRow[]; who: string }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState<WpClass | ''>('');
  const tot = useMemo(() => { const t = { all: 0, productive: 0, neutral: 0, unproductive: 0 }; rows.forEach((r) => { t.all += r.ms; t[r.category] += r.ms; }); return t; }, [rows]);
  const shown = rows.filter((r) => (!cat || r.category === cat) && (!q || r.name.toLowerCase().includes(q.toLowerCase())));
  const Icon = kind === 'app' ? AppWindow : Globe, label = kind === 'app' ? 'Application' : 'Website';
  return (
    <Modal open={open} onClose={onClose} title={`${label} usage · ${who}`} wide>
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Total', tot.all, 'text-ink', ''], ['Productive', tot.productive, 'text-emerald-600', 'productive'], ['Neutral', tot.neutral, 'text-slate-600', 'neutral'], ['Unproductive', tot.unproductive, 'text-[#d41528]', 'unproductive']].map(([l, v, c, k]) => (
          <button key={l as string} onClick={() => setCat(k === cat ? '' : (k as WpClass | ''))} className={`rounded-2xl border p-3 text-left transition ${cat === k && k ? 'border-[#d41528] ring-2 ring-[#d41528]/15' : 'border-slate-100 hover:border-slate-200'}`}>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{l as string}</span><span className={`block text-xl font-extrabold ${c}`}>{fmtMs(v as number)}</span>
          </button>
        ))}
      </div>
      <div className="mb-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100" aria-label="Productivity split">{CLASSES.map((c) => <div key={c} className={CLASS_BAR[c]} style={{ width: `${tot.all ? (tot[c] / tot.all) * 100 : 0}%` }} title={`${CLASS_LABEL[c]} ${fmtMs(tot[c])}`} />)}</div>
      <div className="relative mb-2"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className="input pl-10" placeholder={`Search ${label.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="max-h-[48vh] overflow-y-auto pr-1"><UsageList rows={shown} kind={kind} /></div>
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><Icon size={13} />{kind === 'site' ? 'Only the website domain is recorded. Page titles, URLs and content are never collected.' : 'Application names and active time only. No screen capture or keystroke logging.'}</p>
    </Modal>
  );
}

/* ---------------- inline tabbed usage panel: Top Apps | Top Websites | Mobile Usage | Calls ---------------- */
import { Phone, Smartphone as Phone2 } from 'lucide-react';
import { WpCall } from '../../types';
import { fmtClock } from '../../utils/format';

type UTab = 'apps' | 'sites' | 'mobile' | 'calls';
export function UsageTabs({ apps, sites, mobile, calls }: { apps: WpUsageRow[]; sites: WpUsageRow[]; mobile: { screens: { name: string; ms: number }[]; sessions: { ms: number }[]; activeMs: number }; calls: WpCall[] }) {
  const [tab, setTab] = useState<UTab>('apps'), [q, setQ] = useState(''), [cat, setCat] = useState<WpClass | ''>('');
  const rows = tab === 'apps' ? apps : sites, tot = useMemo(() => { const t = { all: 0, productive: 0, neutral: 0, unproductive: 0 }; rows.forEach((r) => { t.all += r.ms; t[r.category] += r.ms; }); return t; }, [rows]);
  const shown = rows.filter((r) => (!cat || r.category === cat) && (!q || r.name.toLowerCase().includes(q.toLowerCase())));
  const TABS: [UTab, string, number][] = [['apps', 'Top Apps', apps.length], ['sites', 'Top Websites', sites.length], ['mobile', 'Mobile Usage', mobile.screens.length], ['calls', 'Calls', calls.length]];
  const callMs = calls.reduce((n, c) => n + c.durationSec * 1000, 0);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="tablist">{TABS.map(([k, l, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === k ? 'bg-[#d41528] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{l} <span className="opacity-70">{n}</span></button>)}</div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><input className="input pl-10" placeholder={tab === 'calls' ? 'Search calls…' : 'Search…'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search usage" /></div>
        {(tab === 'apps' || tab === 'sites') && <div className="flex flex-wrap gap-1.5">{(['', ...CLASSES] as const).map((c) => <button key={c || 'all'} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${cat === c ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600'}`}>{c ? CLASS_LABEL[c] : 'All'}</button>)}</div>}
      </div>
      {(tab === 'apps' || tab === 'sites') && <>
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Total', tot.all, 'text-ink'], ['Productive', tot.productive, 'text-emerald-600'], ['Neutral', tot.neutral, 'text-slate-600'], ['Unproductive', tot.unproductive, 'text-[#d41528]']].map(([l, v, c]) => <div key={l as string} className="rounded-xl border border-slate-100 px-3 py-2"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{l as string}</span><span className={`text-lg font-extrabold ${c}`}>{fmtMs(v as number)}</span></div>)}</div>
        <div className="mb-3 flex h-2.5 overflow-hidden rounded-full bg-slate-100">{CLASSES.map((c) => <div key={c} className={CLASS_BAR[c]} style={{ width: `${tot.all ? (tot[c] / tot.all) * 100 : 0}%` }} />)}</div>
        <UsageList rows={shown} kind={tab === 'apps' ? 'app' : 'site'} />
      </>}
      {tab === 'mobile' && (() => { const l = mobile.screens.filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase())); return (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2"><div className="rounded-xl border border-slate-100 px-3 py-2"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">Mobile active</span><span className="text-lg font-extrabold">{fmtMs(mobile.activeMs)}</span></div><div className="rounded-xl border border-slate-100 px-3 py-2"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">App sessions</span><span className="text-lg font-extrabold">{mobile.sessions.length}</span></div></div>
          {!l.length ? <Empty text="No mobile activity recorded" hint="Appears when the employee uses the RADNUS mobile app." /> : <ul className="divide-y divide-slate-100">{l.map((s) => <li key={s.name} className="flex items-center gap-3 py-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-purple-50 text-purple-600"><Phone2 size={17} /></span><div className="min-w-0 flex-1"><div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{s.name}</span><span className="font-bold tabular-nums">{fmtMs(s.ms)}</span></div><div className="mt-1.5"><Bar pct={mobile.activeMs ? (s.ms / mobile.activeMs) * 100 : 0} tone="bg-purple-500" /></div></div></li>)}</ul>}
        </>); })()}
      {tab === 'calls' && (() => { const l = calls.filter((c) => !q || `${c.disposition} ${c.status}`.toLowerCase().includes(q.toLowerCase())); return (
        <>
          <div className="mb-3 grid grid-cols-3 gap-2">{[['Calls', calls.length], ['Call time', fmtMs(callMs)], ['Verified', calls.filter((c) => c.verified).length]].map(([k, v]) => <div key={k as string} className="rounded-xl border border-slate-100 px-3 py-2"><span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k as string}</span><span className="text-lg font-extrabold">{v}</span></div>)}</div>
          {!l.length ? <Empty text="No calls" hint="Calls made through the RADNUS mobile app appear here." /> : <ul className="divide-y divide-slate-100">{l.map((c) => <li key={c.id} className="flex items-center gap-3 py-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-purple-50 text-purple-600"><Phone size={16} /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{c.disposition} · {c.status}</p><p className="text-xs text-slate-500">{fmtClock(c.startedAt)} – {fmtClock(c.endedAt)}</p></div><span className="text-sm font-bold tabular-nums">{fmtMs(c.durationSec * 1000)}</span><Badge tone={c.verified ? 'green' : 'slate'}>{c.verified ? 'Verified' : 'App timer'}</Badge></li>)}</ul>}
        </>); })()}
    </div>
  );
}
