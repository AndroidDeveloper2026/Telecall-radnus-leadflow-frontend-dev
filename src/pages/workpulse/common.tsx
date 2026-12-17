import { ReactNode, useMemo, useState } from 'react';
import { Briefcase, Headphones, Monitor, Moon, Network, Smartphone, Sun } from 'lucide-react';
import { Badge } from '../../components/ui';
import { Page, User, WpCategory, WpDept, WpDevStatus, WpState } from '../../types';
import { addDays, todayStr } from '../../utils/format';
import { get } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import logo from '../../assets/workpulse-logo.png';

export const RED = '#d41528';
export const STATE: Record<WpState, { label: string; tone: string }> = {
  WORKING: { label: 'Working', tone: 'green' }, IDLE: { label: 'Idle', tone: 'yellow' }, ON_BREAK: { label: 'On break', tone: 'blue' }, OFFLINE: { label: 'Offline', tone: 'red' },
  ENDED: { label: 'Day ended', tone: 'slate' }, NOT_ENDED: { label: 'Not ended', tone: 'purple' }, NOT_STARTED: { label: 'Not started', tone: 'slate' }, ABSENT: { label: 'Absent', tone: 'red' }, WEEK_OFF: { label: 'Week off', tone: 'slate' },
};
export const CAT: Record<WpCategory, { label: string; tone: string; icon: typeof Headphones }> = {
  TELECALLING: { label: 'Telecalling', tone: 'purple', icon: Headphones }, OC: { label: 'OC', tone: 'blue', icon: Network }, BACKEND: { label: 'Backend', tone: 'green', icon: Briefcase },
};
export const StateBadge = ({ s }: { s: WpState }) => <Badge tone={STATE[s]?.tone || 'slate'} dot>{STATE[s]?.label || s}</Badge>;
export const CatBadge = ({ c }: { c: WpCategory }) => <Badge tone={CAT[c].tone}>{CAT[c].label}</Badge>;
export const DEV_STATUS: Record<WpDevStatus, { label: string; tone: string }> = { ONLINE: { label: 'Online', tone: 'green' }, BACKGROUND: { label: 'Online (background)', tone: 'yellow' }, OFFLINE: { label: 'Offline', tone: 'red' }, NONE: { label: 'Not connected', tone: 'slate' } };
export const DevBadge = ({ s }: { s: WpDevStatus }) => <Badge tone={DEV_STATUS[s].tone} dot>{DEV_STATUS[s].label}</Badge>;
/** Small desktop / phone chips for tables: colour = connection state. */
export const DeviceChips = ({ devices }: { devices: { type: string; status: WpDevStatus }[] }) => {
  const by = (t: string) => { const l = devices.filter((d) => d.type === t); return l.some((d) => d.status === 'ONLINE') ? 'ONLINE' : l.some((d) => d.status === 'BACKGROUND') ? 'BACKGROUND' : l.length ? 'OFFLINE' : 'NONE'; };
  const cls: Record<string, string> = { ONLINE: 'bg-emerald-50 text-emerald-600', BACKGROUND: 'bg-amber-50 text-amber-600', OFFLINE: 'bg-red-50 text-[#d41528]', NONE: 'bg-slate-100 text-slate-300' };
  return <span className="inline-flex gap-1.5">{(['DESKTOP', 'MOBILE'] as const).map((t) => <span key={t} title={`${t === 'DESKTOP' ? 'Desktop' : 'Mobile'}: ${DEV_STATUS[by(t) as WpDevStatus].label}`} className={`grid h-7 w-7 place-items-center rounded-lg ${cls[by(t)]}`}>{t === 'DESKTOP' ? <Monitor size={14} /> : <Smartphone size={14} />}</span>)}</span>;
};
export function useWpTheme() { const [dark, setDark] = useState(() => { try { return localStorage.getItem('wp-theme') === 'dark'; } catch { return false; } }); const toggle = () => setDark((d) => { const n = !d; try { localStorage.setItem('wp-theme', n ? 'dark' : 'light'); } catch { /* ignore */ } return n; }); return { dark, toggle }; }
export const CLASS_TONE: Record<string, string> = { productive: 'green', neutral: 'slate', unproductive: 'red' };
export const CLASS_BAR: Record<string, string> = { productive: 'bg-emerald-500', neutral: 'bg-slate-400', unproductive: 'bg-[#d41528]' };
export const CLASS_LABEL: Record<string, string> = { productive: 'Productive', neutral: 'Neutral', unproductive: 'Unproductive' };

export const Bar = ({ pct, tone = 'bg-emerald-500' }: { pct: number; tone?: string }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></div>
);

/** WorkPulse-branded module header (dark + red, like the desktop app). */
export const ThemeButton = ({ dark, toggle }: { dark: boolean; toggle: () => void }) => <button onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white transition hover:bg-white/20">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>;
export const Brand = ({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) => (
  <div className="relative mb-6 overflow-hidden rounded-3xl bg-[#0f0f14] px-6 py-5 text-white shadow-card">
    <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#d41528]/30 blur-3xl" />
    <div className="relative flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <img src={logo} alt="RADNUS WorkPulse" className="h-12 w-auto max-w-[210px] rounded-xl object-contain sm:h-14" />
        <div className="min-w-0"><h1 className="text-2xl font-extrabold leading-tight tracking-tight">{title}</h1><p className="text-sm text-white/65">{sub}</p></div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  </div>
);

export const Kpi = ({ icon, label, value, tone = 'slate', onClick, active, sub }: { icon: ReactNode; label: string; value: ReactNode; tone?: string; onClick?: () => void; active?: boolean; sub?: string }) => {
  const T: Record<string, string> = { green: 'bg-[#e1f7ea] text-emerald-600', yellow: 'bg-[#fff1da] text-amber-500', blue: 'bg-[#e8ebff] text-[#4455e0]', red: 'bg-[#ffe6ee] text-[#d41528]', purple: 'bg-brand-100 text-brand-600', slate: 'bg-slate-100 text-slate-600' };
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className={`flex items-center gap-2.5 rounded-2xl border bg-white p-3 text-left shadow-sm transition ${onClick ? 'hover:border-[#d41528]/40 hover:shadow-md' : 'cursor-default'} ${active ? 'border-[#d41528] ring-2 ring-[#d41528]/15' : 'border-slate-100'}`}>
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px] ${T[tone]}`}>{icon}</span>
      <span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold uppercase leading-tight tracking-wide text-slate-500">{label}</span><span className="block whitespace-nowrap text-lg font-extrabold leading-tight text-ink">{value}</span>{sub && <span className="block text-[11px] leading-tight text-slate-500">{sub}</span>}</span>
    </button>
  );
};

export const SubTabs = <T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string; icon?: ReactNode }[]; value: T; onChange: (k: T) => void }) => (
  <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
    {tabs.map((t) => <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)} className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${value === t.key ? 'bg-[#d41528] text-white shadow' : 'text-slate-600 hover:bg-slate-50'}`}>{t.icon}{t.label}</button>)}
  </div>
);

/* ---------- filters ---------- */
export interface Filters { device: string; category: string; department: string; coordinatorId: string; search: string; state: string; online: string; attendance: string; from: string; to: string }
export const initFilters = (): Filters => ({ device: '', category: '', department: '', coordinatorId: '', search: '', state: '', online: '', attendance: '', from: todayStr(), to: todayStr() });
export const useFilters = () => { const [f, setF] = useState<Filters>(initFilters); return { f, set: (p: Partial<Filters>) => setF((x) => ({ ...x, ...p })), reset: () => setF(initFilters()) }; };
export const toParams = (f: Filters) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '')) as Record<string, string>;

export function useLookups(admin: boolean) {
  const depts = useFetch(() => get<{ items: WpDept[] }>('/workpulse/departments', { includeInactive: 'true' }), []);
  const coords = useFetch(() => (admin ? get<Page<User>>('/coordinators', { limit: 100, status: 'ACTIVE', sort: 'name', order: 'asc' }) : Promise.resolve(null)), [admin]);
  return { depts: depts.data?.items || [], coords: coords.data?.items || [] };
}

const PRESETS = [{ k: 'today', l: 'Today' }, { k: 'yesterday', l: 'Yesterday' }, { k: '7', l: 'Last 7 days' }, { k: '30', l: 'Last 30 days' }, { k: 'custom', l: 'Custom' }];
export function RangePicker({ from, to, onChange }: { from: string; to: string; onChange: (from: string, to: string) => void }) {
  const t = todayStr(); const [mode, setMode] = useState('today');
  const pick = (k: string) => { setMode(k); if (k === 'today') onChange(t, t); else if (k === 'yesterday') onChange(addDays(t, -1), addDays(t, -1)); else if (k === '7') onChange(addDays(t, -6), t); else if (k === '30') onChange(addDays(t, -29), t); };
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <select className="input w-full sm:!w-auto" value={mode} onChange={(e) => pick(e.target.value)} aria-label="Date range">{PRESETS.map((p) => <option key={p.k} value={p.k}>{p.l}</option>)}</select>
      {mode === 'custom' && <><input type="date" className="input !w-auto" value={from} max={to} onChange={(e) => e.target.value && onChange(e.target.value, to)} aria-label="From" /><span className="text-slate-400">to</span><input type="date" className="input !w-auto" value={to} min={from} max={t} onChange={(e) => e.target.value && onChange(from, e.target.value)} aria-label="To" /></>}
    </div>
  );
}

export function FilterBar({ f, set, admin, showState = true, lookups }: { f: Filters; set: (p: Partial<Filters>) => void; admin: boolean; showState?: boolean; lookups: ReturnType<typeof useLookups> }) {
  const deptOptions = useMemo(() => lookups.depts, [lookups.depts]);
  const sel = 'input w-full sm:!w-auto sm:min-w-[150px]';
  return (
    <div className="card mb-6 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <input className="input w-full sm:!w-auto sm:min-w-[220px] sm:flex-1" placeholder="Search name, email or employee ID…" value={f.search} onChange={(e) => set({ search: e.target.value })} aria-label="Search employee" />
        <RangePicker from={f.from} to={f.to} onChange={(from, to) => set({ from, to })} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <select className={sel} value={f.category} onChange={(e) => set({ category: e.target.value, department: '' })} aria-label="Category"><option value="">All categories</option><option value="TELECALLING">Telecalling</option><option value="OC">OC</option><option value="BACKEND">Backend</option></select>
        <select className={sel} value={f.department} onChange={(e) => set({ department: e.target.value })} aria-label="Department">
          <option value="">All departments</option>
          {(!f.category || f.category === 'TELECALLING' || f.category === 'OC') && <optgroup label="Telecalling / OC"><option value="ADMISSION">Admission</option><option value="LOAN">Loan</option></optgroup>}
          {(!f.category || f.category === 'BACKEND') && deptOptions.length > 0 && <optgroup label="Backend departments">{deptOptions.map((d) => <option key={d._id} value={d._id}>{d.name}{d.active ? '' : ' (inactive)'}</option>)}</optgroup>}
        </select>
        <select className={sel} value={f.device} onChange={(e) => set({ device: e.target.value })} aria-label="Device type"><option value="">Desktop + mobile</option><option value="DESKTOP">Has desktop</option><option value="MOBILE">Has mobile</option></select>
        {admin && <select className={sel} value={f.coordinatorId} onChange={(e) => set({ coordinatorId: e.target.value })} aria-label="Coordinator"><option value="">All coordinators</option>{lookups.coords.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>}
        {showState && <select className={sel} value={f.state} onChange={(e) => set({ state: e.target.value })} aria-label="Status"><option value="">Any status</option>{(['WORKING', 'IDLE', 'ON_BREAK', 'OFFLINE', 'NOT_STARTED', 'ENDED', 'ABSENT'] as WpState[]).map((s) => <option key={s} value={s}>{STATE[s].label}</option>)}</select>}
        <select className={sel} value={f.attendance} onChange={(e) => set({ attendance: e.target.value })} aria-label="Attendance"><option value="">Any attendance</option><option value="PRESENT">Present</option><option value="ABSENT">Absent</option><option value="LATE">Late arrivals</option><option value="MISSED_END">Missed End Day</option></select>
        <select className={sel} value={f.online} onChange={(e) => set({ online: e.target.value })} aria-label="Online"><option value="">Online + offline</option><option value="true">Online</option><option value="false">Offline</option></select>
        {(f.category || f.department || f.coordinatorId || f.search || f.state || f.online || f.attendance || f.device) && <button className="text-sm font-semibold text-[#d41528] hover:underline" onClick={() => set({ category: '', department: '', coordinatorId: '', search: '', state: '', online: '', attendance: '', device: '' })}>Clear filters</button>}
      </div>
    </div>
  );
}
