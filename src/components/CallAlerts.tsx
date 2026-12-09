import { AlertTriangle, PhoneCall, PhoneIncoming } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CallAlertState } from '../hooks/useCallAlerts';
import { REASON_LABEL } from '../utils/callAlerts';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Header counts: always visible for telecallers, click to reopen the popup. */
export function CallAlertChip({ ca }: { ca: CallAlertState }) {
  const a = ca.alerts; if (!a || (!a.pending && !a.fresh)) return null;
  return (
    <button onClick={ca.show} aria-label={`${plural(a.pending, 'pending call')}, ${plural(a.fresh, 'fresh call')}`} className="hidden items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 sm:flex">
      <span className={`flex items-center gap-1 ${a.pending ? 'text-amber-200' : 'text-white/70'}`}><i className={`h-2 w-2 rounded-full ${a.pending ? 'animate-pulse bg-amber-300' : 'bg-white/40'}`} />Pending {a.pending}</span>
      <span className="text-white/40">|</span><span className="text-emerald-200">Fresh {a.fresh}</span>
    </button>
  );
}

/** Pending follow-ups must be attended first; once cleared the popup switches to fresh calls. Counts update live. */
export function CallAlertModal({ ca }: { ca: CallAlertState }) {
  const nav = useNavigate(); const a = ca.alerts;
  if (!ca.open || !a || a.mode === 'NONE') return null;
  const pending = a.mode === 'PENDING'; const go = () => { ca.close(); nav('/'); };
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-[#1e0b3a]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => !pending && e.target === e.currentTarget && ca.close()}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="call-alert-title" className="card w-full max-w-md p-7 text-center">
        <span className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${pending ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>{pending ? <AlertTriangle size={30} /> : <PhoneIncoming size={30} />}</span>
        <h2 id="call-alert-title" className="mt-4 text-xl font-extrabold text-ink">{pending ? 'Pending calls' : 'Fresh calls ready'}</h2>
        <p className={`mt-2 text-5xl font-black ${pending ? 'text-amber-600' : 'text-emerald-600'}`} aria-live="polite">{pending ? a.pending : a.fresh}</p>
        <p className="mt-1 text-sm text-slate-600">{pending ? `${plural(a.pending, 'pending call')} waiting. Please attend ${a.pending === 1 ? 'it' : 'all of them'} first.` : `You have cleared all pending calls. ${plural(a.fresh, 'fresh call')} ${a.fresh === 1 ? 'is' : 'are'} ready.`}</p>
        {pending && a.pendingBy && <p className="mt-2 text-xs font-semibold text-slate-500">{[a.pendingBy.followUp && `${a.pendingBy.followUp} follow-up due`, a.pendingBy.retry && `${a.pendingBy.retry} retry`, a.pendingBy.carriedOver && `${a.pendingBy.carriedOver} carried over from earlier imports`].filter(Boolean).join(' · ')}</p>}
        {a.next && <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm"><span className="text-slate-500">Next: </span><b>{a.next.name}</b> <span className="text-slate-500">· {a.next.phone}{a.next.reason ? ` · ${REASON_LABEL[a.next.reason]}` : ''}</span></p>}
        {pending && a.fresh > 0 && <p className="mt-3 text-xs font-semibold text-slate-500">{plural(a.fresh, 'fresh call')} will unlock after your pending calls.</p>}
        <div className="mt-5 flex flex-col gap-2"><button className={pending ? 'btn-primary !py-3' : 'btn-green !py-3'} onClick={go}><PhoneCall size={18} />{pending ? 'Attend pending calls' : 'Start fresh calls'}</button>{!pending && <button className="btn-ghost" onClick={ca.close}>Later</button>}</div>
      </div>
    </div>
  );
}
