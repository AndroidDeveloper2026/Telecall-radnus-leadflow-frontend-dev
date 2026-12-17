import { useState } from 'react';
import { patch, post } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { loadDepartments, useDepartments } from '../../hooks/useDepartments';
import { errMsg } from '../../utils/format';
import { Field, Modal, PageHeader, StatusBadge } from '../../components/ui';
import { DeptItem } from '../../types';

export default function LeadDepartments() {
  const list = useDepartments(); const admin = useAuth().user!.role === 'ADMIN'; const toast = useToast();
  const [form, setForm] = useState<{ _id?: string; name: string } | null>(null); const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); await loadDepartments(); setForm(null); } catch (x) { toast.err(errMsg(x)); } finally { setBusy(false); } };
  const save = (e: React.FormEvent) => { e.preventDefault(); run(() => form!._id ? patch(`/departments/${form!._id}`, { name: form!.name }) : post('/departments', { name: form!.name })); };
  const toggle = (d: DeptItem) => run(() => patch(`/departments/${d._id}`, { active: !d.active }));
  return (
    <>
      <PageHeader title="Departments" sub="Added departments appear on the sign-in screen and in department lists" actions={<button className="btn-primary" onClick={() => setForm({ name: '' })}>+ Add department</button>} />
      <div className="card overflow-x-auto"><table className="w-full min-w-[480px]"><thead><tr className="text-left text-xs uppercase text-slate-500"><th className="p-4">Department</th><th className="p-4">Code</th><th className="p-4">Status</th><th /></tr></thead>
        <tbody className="divide-y divide-slate-100">{list.map((d) => <tr key={d._id}><td className="p-4 font-bold">{d.name}</td><td className="p-4 text-slate-500">{d.code}</td><td className="p-4"><StatusBadge s={d.active ? 'ACTIVE' : 'INACTIVE'} /></td>
          <td className="p-4 text-right">{admin && <><button className="btn-ghost" onClick={() => setForm({ _id: d._id, name: d.name })}>Edit</button><button className="btn-ghost" disabled={busy} onClick={() => toggle(d)}>{d.active ? 'Deactivate' : 'Activate'}</button></>}</td></tr>)}</tbody></table></div>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? 'Edit department' : 'Add department'}>
        <form onSubmit={save} className="space-y-4"><Field label="Department name"><input className="input" required minLength={2} maxLength={40} value={form?.name || ''} onChange={(e) => setForm({ ...form!, name: e.target.value })} /></Field>
          <button className="btn-primary w-full" disabled={busy}>Save</button></form>
      </Modal>
    </>
  );
}
