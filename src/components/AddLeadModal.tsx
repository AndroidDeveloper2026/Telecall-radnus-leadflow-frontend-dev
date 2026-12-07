import { FormEvent, useState } from 'react';
import { Plus } from 'lucide-react';
import { post } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Department } from '../types';
import { DeptBadge, Field, Modal, Spinner } from './ui';
import { notifyCallsChanged } from '../hooks/useCallAlerts';
import { errMsg } from '../utils/format';

const EMPTY = { name: '', phone: '', email: '', company: '', city: '', priority: '2' };
/** A telecaller adds a lead of their own department; it is assigned to them automatically and shows up as a fresh call. */
export default function AddLeadModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone?: () => void }) {
  const { user } = useAuth(); const toast = useToast(); const dept = user?.departments?.[0] as Department | undefined;
  const [f, setF] = useState(EMPTY); const [busy, setBusy] = useState(false); const set = (k: keyof typeof EMPTY, v: string) => setF((o) => ({ ...o, [k]: v }));
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!dept) return toast.err('Your account has no department yet. Ask your admin to set one.');
    setBusy(true);
    try {
      await post('/contacts', { department: dept, name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() || undefined, company: f.company.trim() || undefined, city: f.city.trim() || undefined, priority: Number(f.priority) });
      toast.ok('Lead added to your queue'); setF(EMPTY); notifyCallsChanged(); onDone?.(); onClose();
    } catch (err) { toast.err(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Add lead">
      <form onSubmit={submit} className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-slate-600">Department <DeptBadge d={dept} /><span className="ml-auto text-xs">Assigned to you automatically</span></div>
        <Field label="Name"><input className="input" required maxLength={120} value={f.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Field>
        <Field label="Phone"><input className="input" required inputMode="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email (optional)"><input type="email" className="input" value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label="Company (optional)"><input className="input" value={f.company} onChange={(e) => set('company', e.target.value)} /></Field>
          <Field label="District (optional)"><input className="input" value={f.city} onChange={(e) => set('city', e.target.value)} /></Field>
          <Field label="Priority"><select className="input" value={f.priority} onChange={(e) => set('priority', e.target.value)}><option value="1">High</option><option value="2">Medium</option><option value="3">Low</option></select></Field>
        </div>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={busy || !dept}>{busy ? <Spinner className="!text-white" /> : <Plus size={16} />}Add lead</button></div>
      </form>
    </Modal>
  );
}
