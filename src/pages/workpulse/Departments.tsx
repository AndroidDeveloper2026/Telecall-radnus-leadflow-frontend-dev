import { useState } from 'react';
import { Building2, Pencil, Plus, Power } from 'lucide-react';
import { get, patch, post } from '../../services/api';
import { useFetch } from '../../hooks/hooks';
import { Badge, Empty, ErrorState, Field, Loading, Modal } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { Page, User, WpDept } from '../../types';
import { errMsg } from '../../utils/format';

export function Departments({ admin, onOpen }: { admin: boolean; onOpen: (deptId: string) => void }) {
  const toast = useToast(), { data, loading, error, reload } = useFetch(() => get<{ items: WpDept[] }>('/workpulse/departments', { includeInactive: 'true' }), []);
  const coords = useFetch(() => (admin ? get<Page<User>>('/coordinators', { limit: 100, status: 'ACTIVE', sort: 'name', order: 'asc' }) : Promise.resolve(null)), [admin]);
  const [edit, setEdit] = useState<Partial<WpDept> | null>(null), [name, setName] = useState(''), [sel, setSel] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const openForm = (d?: WpDept) => { setEdit(d || {}); setName(d?.name || ''); setSel(d?.coordinators.map((c) => c._id) || []); };
  const save = async () => {
    setBusy(true);
    try { if (edit?._id) await patch(`/workpulse/departments/${edit._id}`, { name, coordinators: sel }); else await post('/workpulse/departments', { name, coordinators: sel }); toast.ok(edit?._id ? 'Department updated' : 'Department created'); setEdit(null); reload(true); }
    catch (e) { toast.err(errMsg(e)); } finally { setBusy(false); }
  };
  const toggle = async (d: WpDept) => { try { await patch(`/workpulse/departments/${d._id}`, { active: !d.active }); toast.ok(d.active ? 'Department deactivated' : 'Department activated'); reload(true); } catch (e) { toast.err(errMsg(e)); } };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-sm text-slate-600">Backend departments are monitored under the <b>Backend</b> category but keep their own name (Loan, Admission, HR, Accounts…). {admin ? 'Create as many as you need.' : 'You see only the departments assigned to you.'}</p>
        {admin && <button className="btn bg-[#d41528] text-white hover:brightness-110" onClick={() => openForm()}><Plus size={16} />New department</button>}</div>
      {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : !data?.items.length ? <div className="card"><Empty text="No backend departments yet" hint="Create one, then add backend employees to it." /></div> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.items.map((d) => (
          <div key={d._id} className={`card p-5 ${d.active ? '' : 'opacity-70'}`}>
            <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0f0f14] text-white"><Building2 size={20} /></span><div className="min-w-0"><h3 className="truncate font-extrabold text-ink" title={d.name}>{d.name}</h3><Badge tone={d.active ? 'green' : 'slate'} dot>{d.active ? 'Active' : 'Inactive'}</Badge></div></div>
              {admin && <div className="flex gap-1"><button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => openForm(d)} aria-label="Edit"><Pencil size={16} /></button><button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => toggle(d)} aria-label={d.active ? 'Deactivate' : 'Activate'}><Power size={16} /></button></div>}</div>
            <dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><dt className="text-slate-500">Employees</dt><dd className="font-bold">{d.employees}</dd></div>
              <div className="flex justify-between gap-3"><dt className="shrink-0 text-slate-500">Coordinators</dt><dd className="truncate text-right font-semibold" title={d.coordinators.map((c) => c.name).join(', ')}>{d.coordinators.length ? d.coordinators.map((c) => c.name).join(', ') : <span className="font-normal text-slate-400">None assigned</span>}</dd></div></dl>
            <button className="mt-4 w-full rounded-xl border border-slate-200 py-2 text-sm font-semibold text-ink transition hover:border-[#d41528] hover:text-[#d41528]" onClick={() => onOpen(d._id)}>View attendance &amp; activity</button>
          </div>))}</div>)}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? 'Edit department' : 'New department'}>
        <div className="space-y-4"><Field label="Department name"><input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="e.g. Accounts" autoFocus /></Field>
          <Field label="Coordinators who monitor this department"><div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-brand-100 p-2">{coords.data?.items.map((c) => <label key={c._id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50"><input type="checkbox" checked={sel.includes(c._id)} onChange={(e) => setSel(e.target.checked ? [...sel, c._id] : sel.filter((x) => x !== c._id))} /><span className="text-sm font-medium">{c.name}</span></label>)}{!coords.data?.items.length && <p className="p-2 text-sm text-slate-400">No coordinators available</p>}</div></Field></div>
        <div className="mt-6 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn bg-[#d41528] text-white" disabled={busy || name.trim().length < 2} onClick={save}>{busy ? 'Saving…' : 'Save'}</button></div>
      </Modal>
    </>
  );
}
