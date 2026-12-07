import { useCallback, useEffect, useRef, useState } from 'react';
import { get } from '../services/api';
import { useSocketEvent } from './hooks';
import { CallAlerts, nextCheckDelay, shouldOpenPopup } from '../utils/callAlerts';

export const CALLS_CHANGED = 'calls:changed';
/** Tell the alert popup that something changed (a call was saved, a lead was added …). */
export const notifyCallsChanged = () => window.dispatchEvent(new Event(CALLS_CHANGED));

/** Live pending / fresh counts for a telecaller + whether the popup should be showing. */
export function useCallAlerts(enabled: boolean) {
  const [alerts, setAlerts] = useState<CallAlerts | null>(null); const [open, setOpen] = useState(false);
  const prev = useRef<CallAlerts | null>(null); const timer = useRef<number>(); const alive = useRef(true);
  const load = useCallback(async () => {
    if (!enabled) return; window.clearTimeout(timer.current);
    try {
      const n = await get<CallAlerts>('/contacts/call-alerts'); if (!alive.current) return;
      if (shouldOpenPopup(prev.current, n)) setOpen(true); if (n.mode === 'NONE') setOpen(false);
      prev.current = n; setAlerts(n);
    } catch { /* keep the last known state; retry on the next tick */ }
    timer.current = window.setTimeout(load, nextCheckDelay(prev.current));
  }, [enabled]);
  useEffect(() => {
    alive.current = true; if (!enabled) { prev.current = null; setAlerts(null); setOpen(false); return; }
    load(); const f = () => load(); const v = () => document.visibilityState === 'visible' && load();
    window.addEventListener(CALLS_CHANGED, f); document.addEventListener('visibilitychange', v);
    return () => { alive.current = false; window.clearTimeout(timer.current); window.removeEventListener(CALLS_CHANGED, f); document.removeEventListener('visibilitychange', v); };
  }, [enabled, load]);
  useSocketEvent('assignment.updated', () => load()); useSocketEvent('contact.updated', () => load()); useSocketEvent('call.updated', () => load());
  return { alerts, open, close: () => setOpen(false), show: () => setOpen(true), reload: load };
}
export type CallAlertState = ReturnType<typeof useCallAlerts>;
