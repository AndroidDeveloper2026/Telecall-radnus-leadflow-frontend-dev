import { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { del, get, put } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import { Empty, ErrorState, Field, Loading, Badge } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { WpClass, WpPolicy, WpRule } from '../../types';
import { errMsg, fmtMs } from '../../utils/format';
import { CLASS_LABEL, CLASS_TONE } from './common';

interface Cat { name: string; ms: number; people: number; category: WpClass; icon?: string | null }
export function Classification() {
  const toast = useToast(), { data, loading, error, reload } = useFetch(() => get<{ apps: Cat[]; sites: Cat[] }>('/workpulse/catalog', { days: 30 }), []);
  const rules = useFetch(() => get<{ items: WpRule[] }>('/workpulse/rules'), []);
  const [kind, setKind] = useState<'app' | 'site'>('app'), [q, setQ] = useState(''), [match, setMatch] = useState(''), [cat, setCat] = useState<WpClass>('productive');
  const list = (kind === 'app' ? data?.apps : data?.sites) || [], shown = list.filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  const set = async (k: 'app' | 'site', m: string, c: WpClass) => { try { await put('/workpulse/rules', { kind: k, match: m, category: c }); toast.ok('Classification saved'); reload(true); rules.reload(true); } catch (e) { toast.err(errMsg(e)); } };
  const rm = async (r: WpRule) => { try { await del(`/workpulse/rules/${r._id}`); toast.ok('Rule removed'); reload(true); rules.reload(true); } catch (e) { toast.err(errMsg(e)); } };
  const isRule = (n: string) => rules.data?.items.some((r) => r.kind === kind && r.match === n.toLowerCase());
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr,380px]">
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3"><div className="flex rounded-xl bg-slate-100 p-1">{(['app', 'site'] as const).map((k) => <button key={k} onClick={() => setKind(k)} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${kind === k ? 'bg-white shadow' : 'text-slate-500'}`}>{k === 'app' ? 'Applications' : 'Websites'}</button>)}</div>
          <div className="relative min-w-[200px] flex-1"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className="input pl-10" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
        <p className="mb-3 text-xs text-slate-500">Seen in the last 30 days. Changing a classification applies to all employees and to past reports.</p>
        {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : !shown.length ? <Empty text={`No ${kind === 'app' ? 'applications' : 'websites'} recorded yet`} /> : (
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto pr-1">{shown.map((x) => (
            <li key={x.name} className="flex items-center gap-3 py-2.5"><span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-[11px] font-bold text-slate-500">{x.icon ? <img src={x.icon} alt="" className="h-7 w-7 object-contain" /> : x.name.slice(0, 2).toUpperCase()}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold" title={x.name}>{x.name}</p><p className="text-xs text-slate-500">{fmtMs(x.ms)} · {x.people} employee{x.people === 1 ? '' : 's'}{isRule(x.name) && <span className="ml-2 font-semibold text-[#d41528]">custom</span>}</p></div>
              <select className="input !w-auto !py-2" value={x.category} onChange={(e) => set(kind, x.name, e.target.value as WpClass)} aria-label={`Classification for ${x.name}`}>{(['productive', 'neutral', 'unproductive'] as const).map((c) => <option key={c} value={c}>{CLASS_LABEL[c]}</option>)}</select></li>))}</ul>)}
      </div>
      <div className="space-y-6">
        <div className="card p-5"><h3 className="mb-1 font-extrabold text-ink">Add a rule</h3><p className="mb-3 text-xs text-slate-500">Matches when the name equals or <b>contains</b> the text, e.g. “youtube” or “spotify”. The longest match wins.</p>
          <div className="space-y-3"><Field label="Name contains"><input className="input" value={match} onChange={(e) => setMatch(e.target.value)} placeholder={kind === 'app' ? 'e.g. whatsapp' : 'e.g. facebook.com'} /></Field>
            <Field label="Classification"><select className="input" value={cat} onChange={(e) => setCat(e.target.value as WpClass)}>{(['productive', 'neutral', 'unproductive'] as const).map((c) => <option key={c} value={c}>{CLASS_LABEL[c]}</option>)}</select></Field>
            <button className="btn w-full bg-[#d41528] text-white" disabled={match.trim().length < 2} onClick={() => { set(kind, match.trim(), cat); setMatch(''); }}>Add {kind === 'app' ? 'application' : 'website'} rule</button></div></div>
        <div className="card p-5"><h3 className="mb-3 font-extrabold text-ink">Active rules ({rules.data?.items.length ?? 0})</h3>
          {!rules.data?.items.length ? <p className="text-sm text-slate-400">No custom rules. The desktop's built-in defaults apply.</p> : <ul className="max-h-72 space-y-1.5 overflow-y-auto">{rules.data.items.map((r) => <li key={r._id} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm"><Badge tone={r.kind === 'app' ? 'blue' : 'purple'}>{r.kind}</Badge><span className="min-w-0 flex-1 truncate font-medium" title={r.match}>{r.match}</span><Badge tone={CLASS_TONE[r.category]}>{CLASS_LABEL[r.category]}</Badge><button className="text-slate-400 hover:text-red-500" onClick={() => rm(r)} aria-label={`Delete rule ${r.match}`}><Trash2 size={15} /></button></li>)}</ul>}</div>
      </div>
    </div>
  );
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function PolicyForm() {
  const toast = useToast(), { data, loading, error, reload } = useFetch(() => get<WpPolicy>('/workpulse/policy'), []);
  const [f, setF] = useState<WpPolicy | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setF(data); }, [data]);
  const save = async () => { setBusy(true); try { await put('/workpulse/policy', f); toast.ok('Policy saved. Desktops pick it up within a minute.'); reload(true); } catch (e) { toast.err(errMsg(e)); } finally { setBusy(false); } };
  if (error) return <ErrorState msg={error} retry={reload} />; if (loading || !f) return <Loading />;
  const t = (k: keyof WpPolicy, label: string, hint?: string) => <Field label={label}><input type="time" className="input" value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}</Field>;
  const n = (k: keyof WpPolicy, label: string, hint: string, min = 0, max = 999) => <Field label={label}><input type="number" min={min} max={max} className="input" value={f[k] as number} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /><span className="mt-1 block text-[11px] text-slate-500">{hint}</span></Field>;
  return (
    <div className="card max-w-4xl p-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {t('start', 'Workday starts')}{t('end', 'Workday ends')}{t('cutoff', 'Automatic End Day cutoff', 'Forgotten days are closed at this time')}
        {t('lunchStart', 'Lunch starts')}{t('lunchEnd', 'Lunch ends')}{n('lateGraceMin', 'Late grace (minutes)', 'Check-in later than start + grace is late', 0, 180)}
        {n('reminderMin', 'End Day reminder (minutes before end)', 'Shown in the desktop app', 1, 120)}{n('idleThresholdMin', 'Idle grace period (minutes)', 'Inactivity longer than this is idle for its WHOLE length; shorter is not idle', 1, 60)}{n('offlineAfterSec', 'Offline after (seconds)', 'No heartbeat for this long = device offline; working time stops counting', 30, 900)}{n('mobileBackgroundMin', 'Phone background window (minutes)', 'A phone with the app in the background stays connected this long; it is not marked offline', 5, 240)}
      </div>
      <div className="mt-5"><span className="label">Weekly off days</span><div className="flex flex-wrap gap-2">{DAYS.map((d, i) => <button key={d} type="button" onClick={() => setF({ ...f, weekOff: f.weekOff.includes(i) ? f.weekOff.filter((x) => x !== i) : [...f.weekOff, i] })} className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${f.weekOff.includes(i) ? 'bg-[#d41528] text-white' : 'bg-slate-100 text-slate-600'}`}>{d}</button>)}</div></div>
      <div className="mt-6 flex justify-end"><button className="btn bg-[#d41528] text-white" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save policy'}</button></div>
    </div>
  );
}
