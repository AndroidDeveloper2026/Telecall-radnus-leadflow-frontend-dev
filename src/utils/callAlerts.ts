/** Call priority for telecallers: pending follow-ups first, then fresh calls. Mirrors GET /contacts/call-alerts. */
export type AlertMode = 'PENDING' | 'FRESH' | 'NONE';
export interface CallAlerts { pending: number; fresh: number; mode: AlertMode; next: { _id: string; name: string; phone: string } | null; nextFollowUpAt: string | null; serverTime: string }

/**
 * Should the popup (re)open after the counts changed?
 *  - first load                         -> yes (when something needs attention)
 *  - mode changed (pending cleared -> fresh, or a follow-up became due again) -> yes
 *  - more pending calls than before     -> yes
 *  - more fresh calls (new leads) while in fresh mode -> yes
 * Completing a call within the same mode only updates the numbers, it does not re-open a closed popup.
 */
export function shouldOpenPopup(prev: CallAlerts | null, next: CallAlerts): boolean {
  if (next.mode === 'NONE') return false;
  if (!prev) return true;
  if (prev.mode !== next.mode) return true;
  return next.mode === 'PENDING' ? next.pending > prev.pending : next.fresh > prev.fresh;
}

/** Milliseconds until the client should re-check: at the next follow-up due time, but at least every minute. */
export function nextCheckDelay(a: CallAlerts | null, now = Date.now()): number {
  const MAX = 60_000; const MIN = 2_000;
  if (!a?.nextFollowUpAt) return MAX;
  return Math.max(MIN, Math.min(MAX, new Date(a.nextFollowUpAt).getTime() - now + 1_500));
}
