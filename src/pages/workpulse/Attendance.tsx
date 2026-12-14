import { useMemo } from 'react';
import { get } from '../../services/api';
import { useDebounce, useFetch } from '../../hooks/hooks';
import { Empty, ErrorState, Loading } from '../../components/ui';
import { WpRow } from '../../types';
import { fmtClock, fmtDay, fmtMs } from '../../utils/format';
import { Badge } from '../../components/ui';
import { CatBadge, Filters, FilterBar, StateBadge, toParams, useLookups } from './common';

export function Attendance({ admin, f, set }: { admin: boolean; f: Filters; set: (p: Partial<Filters>) => void }) {
  const lookups = useLookups(admin), search = useDebounce(f.search), params = useMemo(() => toParams({ ...f, search }), [f, search]);
  const { data, loading, error, reload } = useFetch(() => get<{ items: WpRow[] }>('/workpulse/attendance', params), [params]);
  return (
    <>
      <FilterBar f={f} set={set} admin={admin} lookups={lookups} showState={false} />
      <div className="card overflow-hidden">
        {error ? <ErrorState msg={error} retry={reload} /> : loading && !data ? <Loading /> : (
          <div className="overflow-x-auto px-3 py-2 sm:px-5">
            <table className="w-full min-w-[960px]">
              <thead><tr><th>Date</th><th>Employee</th><th>Category · Department</th><th>Attendance</th><th>Check-in</th><th>Check-out</th><th>Working</th><th>Break</th><th>Flags</th></tr></thead>
              <tbody>{data?.items.map((r) => (
                <tr key={r.day + r.employee._id}>
                  <td className="whitespace-nowrap font-medium">{fmtDay(r.day)}</td>
                  <td><p className="font-bold">{r.employee.name}</p><p className="text-xs text-slate-500">{r.employee.code}</p></td>
                  <td><CatBadge c={r.employee.category} /><p className="mt-1 text-xs text-slate-600">{r.employee.department}</p></td>
                  <td>{r.attendance === 'PRESENT' ? <Badge tone="green" dot>Present</Badge> : r.attendance === 'ABSENT' ? <Badge tone="red" dot>Absent</Badge> : <StateBadge s={r.state} />}</td>
                  <td className="tabular-nums">{fmtClock(r.startAt)}</td><td className="tabular-nums">{fmtClock(r.endAt)}</td>
                  <td className="font-semibold tabular-nums">{fmtMs(r.activeMs)}</td><td className="tabular-nums text-blue-600">{fmtMs(r.breakMs)}</td>
                  <td className="space-x-1 whitespace-nowrap">{r.lateByMin > 0 && <Badge tone="red">Late {r.lateByMin}m</Badge>}{r.missedEnd && <Badge tone="purple">Missed End Day</Badge>}{r.earlyByMin > 0 && <Badge tone="yellow">Early {r.earlyByMin}m</Badge>}</td>
                </tr>))}</tbody>
            </table>
            {!data?.items.length && <Empty text="No attendance records" hint="Try a wider date range." />}
          </div>
        )}
      </div>
    </>
  );
}
