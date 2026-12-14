import { useMemo, useState } from 'react';
import { KeyRound, Pencil, Plus } from 'lucide-react';
import { get, patch, post } from '../../services/api';
import { useDebounce, useFetch } from '../../hooks/hooks';
import { Badge, Empty, ErrorState, Field, Loading, Modal } from '../../components/ui';
import { useToast } from '../../contexts/ToastContext';
import { Page, User, WpPerson, WpState } from '../../types';
import { errMsg } from '../../utils/format';
import { CatBadge, Filters, FilterBar, StateBadge, toParams, useLookups } from './common';

type P = WpPerson & { state: WpState; online: boolean };
export function People({ f, set }: { f: Filters; set: (p: Partial<Filters>) => void }) {
  const toast = useToast(), lookups = useLookups(true), search = useDebounce(f.search), params = useMemo(() => ({ ...toParams({ ...f, search, from: '', to: '', state: '', online: '', attendance: '' }), includeInactive: 'true' }), [f, search]);
  const { data, loading, error, reload } = useFetch(() => get<{ items: P[] }>('/workpulse/people', params), [params]);
  const coords = useFetch(() => get<Page<User>>('/coordinators', { limit: 100, status: 'ACTIVE' }), []);
  const [edit, setEdit] = useState<P | null>(null), [create, setCreate] = useState(false), [pw, setPw] = useState<P | null>(null), [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', status: 'ACTIVE', departmentId: '', coordinatorId: '' }), [nu, setNu] = useState({ name: '', email: '', phone: '', password: '', departmentId: '', coordinatorId: '' }), [pass, setPass] = useState('');
  const activeDepts = lookups.depts.filter((d) => d.active);
  const run = async (fn: () => Promise<unknown>, ok: string, done: () => void) => { setBusy(true); try { await fn(); toast.ok(ok); done(); reload(true); } catch (e) { toast.err(errMsg(e)); } finally { setBusy(false); } };
  const open = (p: P) => { setEdit(p); setForm({ name: p.name, phone: p.phone || '', status: p.status, departmentId: p.departmentId || '', coordinatorId: p.coordinator?._id || '' }); };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="max-w-2xl text-sm text-slate-600">Everyone WorkPulse monitors. Assign coordinators, transfer backend staff between departments, or add backend employees. Telecallers and OCs are still created in their own pages.</p>
        <button className="btn bg-[#d41528] text-white" onClick={() => { setNu({ name: '', email: '', phone: '', password: '', departmentId: '', coordinatorId: '' }); setCreate(true); }} disabled={!activeDepts.length} title={activeDepts.length ? '' : 'Create a department first'}><Plus size={16} />Add backend employee</button></div>
      <FilterBar f={f} set={set} admin lookups={lookups} showState={false} />
      <div className="card overflow-hidden">
        {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
          <div className="overflow-x-auto px-3 py-2 sm:px-5"><table className="w-full min-w-[860px]"><thead><tr><th>Employee</th><th>Category</th><th>Department</th><th>Coordinator</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
            <tbody>{data?.items.map((p) => (
              <tr key={p._id} className={p.status === 'ACTIVE' ? '' : 'opacity-60'}>
                <td><p className="font-bold">{p.name}</p><p className="text-xs text-slate-500">{p.code} · {p.email}</p></td><td><CatBadge c={p.category} /></td><td className="font-medium">{p.department}</td>
                <td>{p.coordinator?.name || <span className="text-slate-400">Unassigned</span>}</td><td>{p.status === 'ACTIVE' ? <StateBadge s={p.state} /> : <Badge tone="slate">Deactivated</Badge>}</td>
                <td className="text-right"><button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => open(p)} aria-label={`Edit ${p.name}`}><Pencil size={16} /></button><button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => { setPw(p); setPass(''); }} aria-label={`Reset password for ${p.name}`}><KeyRound size={16} /></button></td>
              </tr>))}</tbody></table>{!data?.items.length && <Empty text="No employees found" />}</div>
        )}
      </div>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit ? `Edit ${edit.name}` : ''}>
        {edit && <><div className="grid gap-4 sm:grid-cols-2"><Field label="Name"><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Phone"><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          {edit.category === 'BACKEND' ? <Field label="Department (transfer)"><select className="input" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>{lookups.depts.filter((d) => d.active || d._id === edit.departmentId).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field> : <Field label="Department"><input className="input" value={edit.department} disabled /></Field>}
          <Field label="Coordinator"><select className="input" value={form.coordinatorId} onChange={(e) => setForm({ ...form, coordinatorId: e.target.value })}><option value="">Unassigned</option>{coords.data?.items.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>
          <Field label="Account"><select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="ACTIVE">Active</option><option value="INACTIVE">Deactivated</option></select></Field></div>
          <div className="mt-6 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn bg-[#d41528] text-white" disabled={busy} onClick={() => run(() => patch(`/workpulse/people/${edit._id}`, { name: form.name, phone: form.phone, status: form.status, ...(edit.category === 'BACKEND' && form.departmentId !== edit.departmentId ? { departmentId: form.departmentId } : {}), ...((form.coordinatorId || '') !== (edit.coordinator?._id || '') ? { coordinatorId: form.coordinatorId || null } : {}) }), 'Employee updated', () => setEdit(null))}>{busy ? 'Saving…' : 'Save'}</button></div></>}
      </Modal>
      <Modal open={create} onClose={() => setCreate(false)} title="Add backend employee">
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name"><input className="input" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} /></Field><Field label="Email (sign-in)"><input type="email" className="input" value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} /></Field>
          <Field label="Phone"><input className="input" value={nu.phone} onChange={(e) => setNu({ ...nu, phone: e.target.value })} /></Field><Field label="Password (min 8)"><input type="password" className="input" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} autoComplete="new-password" /></Field>
          <Field label="Department"><select className="input" value={nu.departmentId} onChange={(e) => setNu({ ...nu, departmentId: e.target.value })}><option value="">Select…</option>{activeDepts.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></Field>
          <Field label="Coordinator (optional)"><select className="input" value={nu.coordinatorId} onChange={(e) => setNu({ ...nu, coordinatorId: e.target.value })}><option value="">Use department coordinators</option>{coords.data?.items.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field></div>
        <p className="mt-3 text-xs text-slate-500">Backend employees sign in to the WorkPulse desktop app only, not the web portal.</p>
        <div className="mt-6 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setCreate(false)}>Cancel</button><button className="btn bg-[#d41528] text-white" disabled={busy || !nu.name || !nu.email || nu.password.length < 8 || !nu.departmentId} onClick={() => run(() => post('/workpulse/staff', { name: nu.name, email: nu.email, password: nu.password, departmentId: nu.departmentId, ...(nu.phone ? { phone: nu.phone } : {}), ...(nu.coordinatorId ? { coordinatorId: nu.coordinatorId } : {}) }), 'Employee created', () => setCreate(false))}>{busy ? 'Creating…' : 'Create'}</button></div>
      </Modal>
      <Modal open={!!pw} onClose={() => setPw(null)} title={pw ? `Reset password · ${pw.name}` : ''}>
        <Field label="New password (min 8)"><input type="password" className="input" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" /></Field>
        <div className="mt-6 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setPw(null)}>Cancel</button><button className="btn bg-[#d41528] text-white" disabled={busy || pass.length < 8} onClick={() => run(() => post(`/workpulse/people/${pw!._id}/reset-password`, { password: pass }), 'Password reset. Existing sessions were signed out.', () => setPw(null))}>Reset</button></div>
      </Modal>
    </>
  );
}
