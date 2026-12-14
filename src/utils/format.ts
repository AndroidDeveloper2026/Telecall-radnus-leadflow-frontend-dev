export const fmtDuration = (s = 0) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
export const fmtTalk = (s = 0) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return `${h}h ${String(m).padStart(2, '0')}m`; };
export const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const title = (k?: string) => (k ? k.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—');
export const PRIORITY = { 1: { label: 'High Priority', cls: 'bg-[#ffe3ea] text-accent-600' }, 2: { label: 'Medium Priority', cls: 'bg-[#fff0cf] text-amber-700' }, 3: { label: 'Low Priority', cls: 'bg-[#e1e9ff] text-[#2f4fd0]' } } as Record<number, { label: string; cls: string }>;
export const errMsg = (e: any) => { if (e?.code === 'ERR_NETWORK' || (e?.request && !e?.response)) return 'Cannot reach the server. Make sure the backend is running on the configured API URL.'; const m = e?.response?.data?.message; return Array.isArray(m) ? m.join(', ') : m || e?.message || 'Something went wrong'; };
export const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
/** Milliseconds as "2h 05m" (or "12m" under an hour, "—" for nothing). */
export const fmtMs = (ms = 0) => { const m = Math.round(ms / 60000); if (m <= 0) return ms > 0 ? '<1m' : '—'; const h = Math.floor(m / 60); return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`; };
export const fmtClock = (d?: string | null) => (d ? new Date(d).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtAgo = (d?: string | null) => { if (!d) return 'never'; const s = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 1000)); if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`; return `${Math.floor(s / 86400)}d ago`; };
export const todayStr = () => new Date().toLocaleDateString('en-CA');

export const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export const fmtDateTime = (d?: string | null) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
