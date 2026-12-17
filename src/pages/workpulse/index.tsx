import { Activity, Building2, CalendarCheck, FileBarChart, History, Monitor, Palette, Settings2, Users } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Attendance } from './Attendance';
import { Audit } from './Audit';
import { Brand, SubTabs, ThemeButton, useFilters, useWpTheme } from './common';
import { Departments } from './Departments';
import { Devices } from './Devices';
import { Monitor as MonitorTab } from './Monitor';
import { People } from './People';
import { Reports } from './Reports';
import { Classification, PolicyForm } from './Settings';

type Tab = 'monitor' | 'attendance' | 'devices' | 'reports' | 'departments' | 'people' | 'classification' | 'policy' | 'audit';
export default function WorkPulse() {
  const { user } = useAuth(); const admin = user!.role === 'ADMIN'; const [sp, setSp] = useSearchParams(); const { f, set } = useFilters(); const { dark, toggle } = useWpTheme();
  const all: { key: Tab; label: string; icon: JSX.Element; admin?: boolean }[] = [
    { key: 'monitor', label: 'Monitoring', icon: <Activity size={16} /> }, { key: 'attendance', label: 'Attendance', icon: <CalendarCheck size={16} /> }, { key: 'devices', label: 'Devices', icon: <Monitor size={16} /> }, { key: 'reports', label: 'Reports', icon: <FileBarChart size={16} /> },
    { key: 'departments', label: 'Departments', icon: <Building2 size={16} /> }, { key: 'people', label: 'Employees', icon: <Users size={16} />, admin: true }, { key: 'classification', label: 'Classification', icon: <Palette size={16} />, admin: true },
    { key: 'policy', label: 'Policy', icon: <Settings2 size={16} />, admin: true }, { key: 'audit', label: 'Audit log', icon: <History size={16} />, admin: true },
  ];
  const tabs = all.filter((t) => admin || !t.admin), cur = (tabs.find((t) => t.key === sp.get('tab'))?.key || 'monitor') as Tab;
  const go = (k: Tab) => { const n = new URLSearchParams(); if (k !== 'monitor') n.set('tab', k); setSp(n); };
  return (
    <div className={dark ? 'wp-dark -m-1 rounded-3xl bg-[#0d0d12] p-3 sm:p-4' : ''}>
      <Brand title="WorkPulse" sub={admin ? 'Telecalling, OC and Backend monitoring for the whole company' : 'Attendance, activity and productivity of the employees assigned to you'}><ThemeButton dark={dark} toggle={toggle} /></Brand>
      <SubTabs tabs={tabs} value={cur} onChange={go} />
      {cur === 'monitor' && <MonitorTab admin={admin} f={f} set={set} />}
      {cur === 'attendance' && <Attendance admin={admin} f={f} set={set} />}
      {cur === 'devices' && <Devices admin={admin} f={f} set={set} />}
      {cur === 'reports' && <Reports admin={admin} f={f} set={set} />}
      {cur === 'departments' && <Departments admin={admin} onOpen={(id) => { set({ category: 'BACKEND', department: id }); go('monitor'); }} />}
      {cur === 'people' && <People f={f} set={set} />}
      {cur === 'classification' && <Classification />}
      {cur === 'policy' && <PolicyForm />}
      {cur === 'audit' && <Audit />}
    </div>
  );
}
