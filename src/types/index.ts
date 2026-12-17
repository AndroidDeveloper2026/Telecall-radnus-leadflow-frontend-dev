export type Role = 'ADMIN' | 'COORDINATOR' | 'EMPLOYEE';
export const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Admin', COORDINATOR: 'Operations Coordinator', EMPLOYEE: 'Telecaller' };
export type Department = string;
export interface DeptItem { _id: string; code: string; name: string; active: boolean }
export const DEPARTMENTS: Department[] = ['ADMISSION', 'LOAN']; // active codes, filled from the API
export const DEPT_LABEL: Record<Department, string> = { ADMISSION: 'Admission', LOAN: 'Loan' };
export type Presence = 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'OFFLINE';
export interface User { _id: string; name: string; email: string; phone?: string; role: Role; departments?: Department[]; teamByDepartment?: Record<Department, number>; status: 'ACTIVE' | 'INACTIVE'; presence: Presence; assignedCount?: number; teamSize?: number; teamLead?: { _id: string; name: string } | string | null; team?: User[]; createdAt?: string; performance?: EmployeeStats }
export type CallType = 'PENDING' | 'FRESH' | 'OTHER';
export interface Contact { _id: string; department?: Department; callType?: CallType; pendingReason?: 'FOLLOW_UP' | 'RETRY' | 'CARRIED_OVER'; locked?: boolean; name: string; phone: string; email?: string; company?: string; city?: string; loanAmount?: number; leadDate?: string; status: string; priority: number; assignedTo?: { _id: string; name: string } | null; callCount: number; lastCalledAt?: string; lastDisposition?: string; lastNote?: string; followUpAt?: string; extra?: Record<string, string> }
export interface CallLog { _id: string; contact: { _id: string; name: string; phone: string; company?: string; email?: string; city?: string }; employee: { _id: string; name: string; email?: string }; startTime: string; endTime?: string; duration: number; callStatus: string; disposition: string; notes?: string; followUpAt?: string }
export interface Page<T> { items: T[]; total: number; page: number; limit: number; pages: number }
export interface Disposition { key: string; label: string; outcome: 'COMPLETED' | 'RETRY' | 'FOLLOW_UP'; success: boolean }
export interface Settings { dispositions: Disposition[]; companyName: string }
export interface EmployeeStats { assigned: number; pending: number; followUps: number; completed: number; totalCalls: number; avgDuration: number; successRate: number; callsToday: number; talkTimeToday: number; dispositions: { key: string; count: number }[]; daily: { date: string; calls: number; talk: number }[] }
export interface AdminStats {
  cards: { totalEmployees: number; activeEmployees: number; totalContacts: number; assignedContacts: number; pendingContacts: number; completedContacts: number; unassignedContacts?: number; totalCalls: number; completedCalls: number; todayCalls: number; avgDuration: number; successRate: number };
  byDepartment?: { department: Department; telecallers: number; contacts: number }[]; department?: Department | null;
  dispositions: { key: string; count: number }[]; daily: { date: string; calls: number; success: number }[]; monthly: { month: string; calls: number }[];
  performance: { employeeId: string; name: string; phone?: string; status: string; presence: Presence; assigned: number; called: number; pending: number; calls: number; successRate: number }[]; range: string;
}
export interface Notice { _id: string; title: string; message?: string; read: boolean; createdAt: string }

/* ---- WorkPulse (employee monitoring) ---- */
export type WpState = 'WORKING' | 'IDLE' | 'ON_BREAK' | 'OFFLINE' | 'ENDED' | 'NOT_ENDED' | 'NOT_STARTED' | 'ABSENT' | 'WEEK_OFF';
export type WpCategory = 'TELECALLING' | 'OC' | 'BACKEND';
export type WpClass = 'productive' | 'neutral' | 'unproductive';
export type WpDevStatus = 'ONLINE' | 'BACKGROUND' | 'OFFLINE' | 'NONE';
export interface WpProductivity { productive: number; neutral: number; unproductive: number; trackedMs: number; pct: number }
export interface WpPerson { _id: string; name: string; email: string; phone?: string; code: string; status: string; role: string; category: WpCategory; department: string; departmentId: string | null; coordinator: { _id: string; name: string } | null }
export interface WpRow {
  employee: WpPerson; day: string; state: WpState; attendance: 'PRESENT' | 'ABSENT' | 'PENDING' | 'WEEK_OFF'; status: string; online: boolean; lastSeenAt: string | null; startAt: string | null; endAt: string | null;
  endReason: string | null; autoClosed: boolean; closedAt: string | null; activeMs: number; breakMs: number; idleMs: number; offlineMs: number; breaks: number; idleCount: number;
  lateByMin: number; earlyByMin: number; missedEnd: boolean; productivity: WpProductivity; topApp: { name: string; ms: number; category: WpClass } | null; calls: number; talkSeconds: number;
  device: { hostname?: string; platform?: string; version?: string } | null; callMs: number; desktopActiveMs: number; desktopIdleMs: number; mobileActiveMs: number;
  devices: { type: 'DESKTOP' | 'MOBILE'; status: WpDevStatus }[]; deviceTypes: string[]; desktopDay: boolean;
  daysPresent?: number; daysAbsent?: number; lateDays?: number; missedEndDays?: number;
}
export interface WpPolicy { start: string; end: string; lunchStart: string; lunchEnd: string; cutoff: string; lateGraceMin: number; reminderMin: number; idleThresholdMin: number; offlineAfterSec: number; mobileBackgroundMin: number; weekOff: number[] }
export interface WpSummary {
  total: number; present: number; absent: number; working: number; idle: number; onBreak: number; offline: number; notStarted: number; late: number; missedEnd: number;
  activeMs: number; idleMs: number; breakMs: number; callMs: number; mobileActiveMs: number; desktopActiveMs: number; productivityPct: number; byCategory: { category: WpCategory; total: number; present: number; working: number }[];
}
export interface WpOverview { from: string; to: string; today: string; policy: WpPolicy; items: WpRow[]; summary: WpSummary; totalInScope: number }
export interface WpEvent { id: string; type: 'START_DAY' | 'TAKE_BREAK' | 'END_BREAK' | 'END_DAY' | 'IDLE_START' | 'IDLE_END' | 'OFFLINE_START' | 'OFFLINE_END'; ts: string; reason?: string }
export interface WpHistory { day: string; state: WpState; attendance: string; startAt: string | null; endAt: string | null; activeMs: number; breakMs: number; idleMs: number; lateByMin: number; missedEnd: boolean; productivityPct: number }
export interface WpUsageRow { name: string; ms: number; category: WpClass; pct: number; lastAt: string | null; icon?: string | null }
export type WpSeg = 'DESKTOP_ACTIVE' | 'MOBILE_APP' | 'MOBILE_CALL' | 'IDLE' | 'BREAK' | 'OFFLINE';
export interface WpDevice { _id: string; type: 'DESKTOP' | 'MOBILE'; name: string; os: string | null; model: string | null; version: string | null; appState: string | null; status: WpDevStatus; lastSeenAt: string | null; lastSyncAt: string | null; firstSeenAt: string | null }
export interface WpTimelineEntry { id: string; ts: string; kind: 'ATTENDANCE' | 'DESKTOP' | 'MOBILE' | 'CALL' | 'BREAK' | 'IDLE' | 'OFFLINE'; label: string; source: 'DESKTOP' | 'MOBILE' | 'SYSTEM'; detail?: string }
export interface WpCurrent { name: string; device: 'DESKTOP' | 'MOBILE'; status: string; since: string | null; durationMs: number; icon: string | null }
export interface WpCall { id: string; startedAt: string; endedAt: string; durationSec: number; status: string; disposition: string; verified: boolean }
export interface WpDetail extends WpRow {
  policy: WpPolicy; attendanceMs: number; devices: WpDevice[]; events: WpEvent[]; segments: { kind: WpSeg; from: string; to: string }[]; timeline: WpTimelineEntry[]; current: WpCurrent[];
  unified: { workMs: number; callMs: number; breakMs: number; idleMs: number; offlineMs: number; attendanceMs: number;
    desktop: { activeMs: number; idleMs: number; offlineMs: number; status: WpDevStatus; lastHeartbeat: string | null; used: boolean };
    mobile: { activeMs: number; callMs: number; status: WpDevStatus; lastHeartbeat: string | null; sessions: { from: string; to: string; ms: number }[]; screens: { name: string; ms: number }[] } };
  apps: WpUsageRow[]; sites: WpUsageRow[]; mobileUsage: { sessions: { from: string; to: string; ms: number }[]; screens: { name: string; ms: number }[]; activeMs: number }; callsList: WpCall[];
  history: (WpHistory & { callMs: number; desktopActiveMs: number; mobileActiveMs: number })[];
}
export interface WpDept { _id: string; name: string; active: boolean; coordinators: { _id: string; name: string }[]; employees: number; totalEmployees: number; createdAt: string }
export interface WpRule { _id: string; kind: 'app' | 'site'; match: string; category: WpClass }
export interface WpReportData { type: string; title: string; from: string; to: string; columns: { key: string; label: string; type?: 'text' | 'min' | 'pct' | 'dt' | 'num' }[]; rows: Record<string, any>[] }

//--------- second change --------
// export type Role = 'ADMIN' | 'COORDINATOR' | 'EMPLOYEE';
// export const ROLE_LABEL: Record<Role, string> = { ADMIN: 'Admin', COORDINATOR: 'Operations Coordinator', EMPLOYEE: 'Telecaller' };
// export type Presence = 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'OFFLINE';
// export interface User { _id: string; name: string; email: string; phone?: string; role: Role; status: 'ACTIVE' | 'INACTIVE'; presence: Presence; assignedCount?: number; teamSize?: number; teamLead?: { _id: string; name: string } | string | null; team?: User[]; createdAt?: string; performance?: EmployeeStats }
// export interface Contact { _id: string; name: string; phone: string; email?: string; company?: string; city?: string; status: string; priority: number; assignedTo?: { _id: string; name: string } | null; callCount: number; lastCalledAt?: string; lastDisposition?: string; lastNote?: string; followUpAt?: string; extra?: Record<string, string> }
// export interface CallLog { _id: string; contact: { _id: string; name: string; phone: string; company?: string; email?: string; city?: string }; employee: { _id: string; name: string; email?: string }; startTime: string; endTime?: string; duration: number; callStatus: string; disposition: string; notes?: string; followUpAt?: string }
// export interface Page<T> { items: T[]; total: number; page: number; limit: number; pages: number }
// export interface Disposition { key: string; label: string; outcome: 'COMPLETED' | 'RETRY' | 'FOLLOW_UP'; success: boolean }
// export interface Settings { dispositions: Disposition[]; companyName: string }
// export interface EmployeeStats { assigned: number; pending: number; followUps: number; completed: number; totalCalls: number; avgDuration: number; successRate: number; callsToday: number; talkTimeToday: number; dispositions: { key: string; count: number }[]; daily: { date: string; calls: number; talk: number }[] }
// export interface AdminStats {
//   cards: { totalEmployees: number; activeEmployees: number; totalContacts: number; assignedContacts: number; pendingContacts: number; completedContacts: number; totalCalls: number; completedCalls: number; todayCalls: number; avgDuration: number; successRate: number };
//   dispositions: { key: string; count: number }[]; daily: { date: string; calls: number; success: number }[]; monthly: { month: string; calls: number }[];
//   performance: { employeeId: string; name: string; phone?: string; status: string; presence: Presence; assigned: number; called: number; pending: number; calls: number; successRate: number }[]; range: string;
// }
// export interface Notice { _id: string; title: string; message?: string; read: boolean; createdAt: string }

//----- 12.11.2026 ---------
// export type Role = 'ADMIN' | 'EMPLOYEE';
// export type Presence = 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'OFFLINE';
// export interface User { _id: string; name: string; email: string; phone?: string; role: Role; status: 'ACTIVE' | 'INACTIVE'; presence: Presence; assignedCount?: number; createdAt?: string; performance?: EmployeeStats }
// export interface Contact { _id: string; name: string; phone: string; email?: string; company?: string; city?: string; status: string; priority: number; assignedTo?: { _id: string; name: string } | null; callCount: number; lastCalledAt?: string; lastDisposition?: string; lastNote?: string; followUpAt?: string; extra?: Record<string, string> }
// export interface CallLog { _id: string; contact: { _id: string; name: string; phone: string; company?: string; email?: string; city?: string }; employee: { _id: string; name: string; email?: string }; startTime: string; endTime?: string; duration: number; callStatus: string; disposition: string; notes?: string; followUpAt?: string }
// export interface Page<T> { items: T[]; total: number; page: number; limit: number; pages: number }
// export interface Disposition { key: string; label: string; outcome: 'COMPLETED' | 'RETRY' | 'FOLLOW_UP'; success: boolean }
// export interface Settings { dispositions: Disposition[]; companyName: string }
// export interface EmployeeStats { assigned: number; pending: number; followUps: number; completed: number; totalCalls: number; avgDuration: number; successRate: number; callsToday: number; talkTimeToday: number; dispositions: { key: string; count: number }[]; daily: { date: string; calls: number; talk: number }[] }
// export interface AdminStats {
//   cards: { totalEmployees: number; activeEmployees: number; totalContacts: number; assignedContacts: number; pendingContacts: number; completedContacts: number; totalCalls: number; completedCalls: number; todayCalls: number; avgDuration: number; successRate: number };
//   dispositions: { key: string; count: number }[]; daily: { date: string; calls: number; success: number }[]; monthly: { month: string; calls: number }[];
//   performance: { employeeId: string; name: string; status: string; presence: Presence; assigned: number; called: number; pending: number; calls: number; successRate: number }[]; range: string;
// }
// export interface Notice { _id: string; title: string; message?: string; read: boolean; createdAt: string }
