'use client';

import { Button } from '@/components/global/Button';
import { QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { formatMinutes } from '@/features/tasks/format';
import type { ScheduleSummary } from '@/server/domain/schedule';
import type { Task } from '@/types';

/** Open tasks that still have unplanned minutes, including ones without a due date. */
export function UnscheduledPanel({
  items,
  onPlan,
}: {
  items: Array<{ task: Task; summary: ScheduleSummary }>;
  onPlan: (task: Task) => void;
}) {
  const editor = useTaskEditor();
  return (
    <aside aria-labelledby="unsched-h" className="flex w-[280px] shrink-0 flex-col overflow-hidden rounded-xl bg-surface-subtle max-[1179px]:w-[240px]">
      <h2 id="unsched-h" className="px-4 pt-4 pb-2 text-title font-medium">
        Not yet planned
      </h2>
      {items.length === 0 ? (
        <p className="px-4 text-body-sm font-normal text-text-secondary-on-subtle">Every open task is fully planned.</p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-3 pb-3">
          {items.map(({ task, summary }) => (
            <li key={task.id} className="rounded-lg bg-surface-panel p-3">
              <div className="flex items-start gap-2">
                <span className={QUADRANT_TONE[task.quadrant].ink}>
                  <QuadrantMark quadrant={task.quadrant} className="mt-1" />
                </span>
                <span className="min-w-0 flex-1 text-body-sm">{task.title}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-caption font-normal text-text-secondary tabular">
                  {summary.unscheduled === null ? 'No estimate' : `${formatMinutes(summary.unscheduled)} left of ${formatMinutes(summary.estimate)}`}
                </span>
                {summary.unscheduled === null ? (
                  <Button size="sm" onClick={() => editor.openEdit(task)}>
                    Add estimate
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => onPlan(task)}>
                    Plan
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
