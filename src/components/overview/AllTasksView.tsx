'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Chip } from '@/components/global/Chip';
import { EmptyState } from '@/components/global/EmptyState';
import { QUADRANT_SHORT, QuadrantMark } from '@/components/global/QuadrantMark';
import { TaskRow } from '@/components/global/TaskRow';
import { STATUS_LABEL } from '@/features/tasks/format';
import type { TaskWithProject } from '@/lib/data-client';
import { QUADRANTS, TASK_STATUSES, type Quadrant, type TaskStatus, type TimeZoneId } from '@/types';

export function AllTasksView({ tasks, tz }: { tasks: TaskWithProject[]; tz: TimeZoneId }) {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get('status') as TaskStatus | null;
  const quadrant = params.get('q') as Quadrant | null;

  const setFilter = (key: 'status' | 'q', value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/overview?${next.toString()}`, { scroll: false });
  };

  const shown = tasks.filter((t) => (!status || t.status === status) && (!quadrant || t.quadrant === quadrant));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Chip pressed={!status} onClick={() => setFilter('status', null)}>
          Any status
        </Chip>
        {TASK_STATUSES.map((s) => (
          <Chip key={s} pressed={status === s} onClick={() => setFilter('status', status === s ? null : s)}>
            {STATUS_LABEL[s]}
          </Chip>
        ))}
        <span className="mx-1 h-4 w-px bg-border-default" aria-hidden />
        {QUADRANTS.map((q) => (
          <Chip key={q} pressed={quadrant === q} onClick={() => setFilter('q', quadrant === q ? null : q)}>
            <QuadrantMark quadrant={q} /> {QUADRANT_SHORT[q]}
          </Chip>
        ))}
      </div>
      {shown.length === 0 ? (
        <EmptyState title="No tasks match these filters." />
      ) : (
        <ul className="flex flex-col gap-1.5">
          {shown.map((t) => (
            <TaskRow key={t.id} task={t} tz={tz} projectName={t.project_name} />
          ))}
        </ul>
      )}
    </div>
  );
}
