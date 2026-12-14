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
