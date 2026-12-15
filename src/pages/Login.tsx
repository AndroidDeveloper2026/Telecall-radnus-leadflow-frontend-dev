import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { errMsg } from '../utils/format';
import { Logo } from '../components/ui';
import { ROLE_LABEL, Role } from '../types';
import { DeptInfo, loadDepartments } from '../services/departments';
const PORTALS: Role[] = ['EMPLOYEE', 'COORDINATOR', 'ADMIN'];

export default function Login() {
  const { user, login } = useAuth(); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<Role>(() => (localStorage.getItem('portal') as Role) || 'EMPLOYEE');
  const [dept, setDept] = useState(() => localStorage.getItem('deptPref') || '');
  const [depts, setDepts] = useState<DeptInfo[]>([]);
  useEffect(() => { loadDepartments().then((r) => { setDepts(r.filter((d) => d.active)); setDept((d) => (r.some((x) => x.active && x.key === d) ? d : '')); }).catch(() => {}); }, []);
  if (user) return <Navigate to="/" replace />;
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(''); try { localStorage.setItem('portal', role); localStorage.setItem('deptPref', dept); await login(email, password, role, dept); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-[#3d0f72] via-[#6a1b9f] to-[#b02a9d] p-4">
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-accent-500/25 blur-3xl" /><div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <form onSubmit={submit} className="card relative w-full max-w-sm space-y-5 p-8">
        <div className="flex justify-center"><Logo /></div>
        <div className="text-center"><h1 className="text-xl font-extrabold">Sign in</h1><p className="text-sm text-slate-500">Choose how you sign in.</p></div>
        <div role="tablist" aria-label="Sign in as" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">{PORTALS.map((p) => <button key={p} type="button" role="tab" aria-selected={role === p} onClick={() => { setRole(p); setErr(''); }} className={`rounded-lg px-2 py-2 text-xs font-bold leading-tight transition ${role === p ? 'bg-white text-brand-700 shadow' : 'text-slate-500 hover:text-slate-700'}`}>{p === 'COORDINATOR' ? 'Ops Coordinator' : ROLE_LABEL[p]}</button>)}</div>
        <label className="block"><span className="label">Department</span><select className="input" required={role === 'EMPLOYEE'} value={dept} onChange={(e) => { setDept(e.target.value); setErr(''); }} aria-label="Department"><option value="">{role === 'EMPLOYEE' ? 'Select your department' : role === 'ADMIN' ? 'All departments' : 'All my departments'}</option>{depts.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}</select></label>
        {err && <p role="alert" className="rounded-xl bg-accent-50 px-3 py-2 text-sm text-accent-600">{err}</p>}
        <label className="block"><span className="label">Email</span><input className="input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block"><span className="label">Password</span><input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />}Sign in</button>
      </form>
    </div>
  );
}
