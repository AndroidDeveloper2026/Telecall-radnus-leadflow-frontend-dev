import { useState } from 'react';
import { Plus, Power, Pencil } from 'lucide-react';
import { get, patch, post } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import { DeptInfo, loadDepartments } from '../../services/departments';
import { Badge, ErrorState, Field, Loading, Modal, PageHeader } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { errMsg } from '../../utils/format';

/** Add department names (Admission, Loan, ...). Active departments show on every sign-in screen and in all department pickers. */
export default function Departments() {
  const toast = useToast(); const { user, refreshDepartments } = useAuth(); const isAdmin = user!.role === 'ADMIN';
  const { data, loading, error, reload } = useFetch(() => get<{ items: DeptInfo[] }>('/departments'), []);
  const [form, setForm] = useState<{ key?: string; name: string } | null>(null); const [busy, setBusy] = useState(false);
  const done = async () => { await loadDepartments().catch(() => {}); await refreshDepartments(); reload(); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return; setBusy(true);
    try {
      if (form.key) await patch(`/departments/${form.key}`, { name: form.name }); else await post('/departments', { name: form.name });
      toast.ok(form.key ? 'Department renamed' : 'Department added'); setForm(null); await done();
    } catch (x) { toast.err(errMsg(x)); } finally { setBusy(false); }
  };
  const toggle = async (d: DeptInfo) => { try { await patch(`/departments/${d.key}`, { active: !d.active }); toast.ok(d.active ? 'Department deactivated' : 'Department activated'); await done(); } catch (x) { toast.err(errMsg(x)); } };
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorState msg={error} retry={reload} />;
  return (
    <div className="space-y-5">
      <PageHeader title="Departments" sub="Add a department name once; it then appears on the sign-in screen and in every department filter" actions={<button className="btn-primary" onClick={() => setForm({ name: '' })}><Plus size={16} />Add department</button>} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[520px]">
          <thead className="bg-slate-50"><tr><th className="p-3 text-left text-xs font-bold uppercase text-slate-500">Department</th><th className="p-3 text-left text-xs font-bold uppercase text-slate-500">Code</th><th className="p-3 text-left text-xs font-bold uppercase text-slate-500">Status</th>{isAdmin && <th className="p-3" />}</tr></thead>
          <tbody>{(data?.items || []).map((d) => (
            <tr key={d.key} className="border-t border-slate-100">
              <td className="p-3 font-semibold">{d.name}</td><td className="p-3 text-sm text-slate-500">{d.key}</td>
              <td className="p-3"><Badge tone={d.active ? 'green' : 'slate'} dot>{d.active ? 'Active' : 'Inactive'}</Badge></td>
              {isAdmin && <td className="p-3 text-right"><button className="btn-ghost" title="Rename" onClick={() => setForm({ key: d.key, name: d.name })}><Pencil size={15} /></button><button className="btn-ghost" title={d.active ? 'Deactivate' : 'Activate'} onClick={() => toggle(d)}><Power size={15} /></button></td>}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.key ? 'Rename department' : 'Add department'}>
        {form && <form onSubmit={save} className="space-y-4">
          <Field label="Department name"><input className="input" required autoFocus minLength={2} maxLength={40} placeholder="e.g. Insurance" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <button className="btn-primary w-full" disabled={busy || form.name.trim().length < 2}>{form.key ? 'Save' : 'Add department'}</button>
        </form>}
      </Modal>
    </div>
  );
}
