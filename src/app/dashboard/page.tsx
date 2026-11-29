'use client';

import { House, Plus } from 'lucide-react';
import { PageHeader, TopBar } from '@/components/layout/TopBar';
import { Button } from '@/components/ui/Button';
import { EmptyState, Spinner } from '@/components/ui/EmptyState';
import { QUADRANT_LABEL, QUADRANT_TONE, QuadrantMark } from '@/components/ui/QuadrantMark';
import { useTaskEditor } from '@/features/tasks/components/TaskEditor';
import { formatMinutes, relativeDue } from '@/features/tasks/format';
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions';
import { useData } from '@/hooks/useData';
import { cn } from '@/utils/cn';

export default function DashboardPage() {
  const editor = useTaskEditor();
  const run = useTaskActions();
  const data = useData(async (c) => ({ ranking: await c.getRanking(), tasks: await c.listTasks() }));

  const newTask = (
    <Button variant="primary" onClick={() => editor.openNew()}>
      <Plus strokeWidth={1.75} /> New task
    </Button>
  );

  let body;
  if (data.status === 'loading') body = <Spinner />;
  else if (data.status === 'error') body = <EmptyState title="Couldn't load your tasks." body={data.error.message} />;
  else {
    const { ranking, tasks } = data.data;
    const byId = new Map(tasks.map((t) => [t.id, t]));
    const [first, ...rest] = ranking.ranked;
    const firstTask = first && byId.get(first.task_id);
    body = !first || !firstTask ? (
      <EmptyState
        title={tasks.length ? 'Nothing ready to do right now.' : 'No tasks yet.'}
        body={tasks.length ? 'Tasks need an estimate and must not be paused or scheduled for later.' : 'Add a task and Press On will tell you what is most worth doing now.'}
        action={newTask}
      />
    ) : (
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 px-2">
        <section aria-labelledby="now-h" className={cn('rounded-xl p-5', QUADRANT_TONE[firstTask.quadrant].bg, QUADRANT_TONE[firstTask.quadrant].ink)}>
          <p id="now-h" className="mb-3 inline-flex h-6 items-center rounded-md bg-now-pill-bg px-2 text-caption text-now-pill-fg">Do this now</p>
          <h2 className="text-title-lg font-medium">{firstTask.title}</h2>
          <p className={cn('mt-1 flex items-center gap-2 text-caption', QUADRANT_TONE[firstTask.quadrant].muted)}>
            <QuadrantMark quadrant={firstTask.quadrant} /> {QUADRANT_LABEL[firstTask.quadrant]} · {formatMinutes(firstTask.estimated_duration_minutes)}
            {first.deadline.hours !== null && (first.deadline.kind === 'approaching' || first.deadline.kind === 'overdue') && ` · ${relativeDue(first.deadline.hours, first.deadline.kind)}`}
          </p>
          <dl className="mt-4 grid grid-cols-4 gap-2 text-caption tabular">
            {([
              ['Quadrant', first.components.quadrant_base],
              ['Deadline', first.components.deadline_pressure],
              ['Overdue', first.components.overdue_pressure],
              ['In progress', first.components.continuity_bonus],
            ] as const).map(([k, v]) => (
              <div key={k} className="rounded-md bg-white/60 px-2 py-1.5">
                <dt className="font-normal">{k}</dt>
                <dd className="text-body-sm">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-caption font-normal">Score {first.score} · {ranking.algorithm_version}{first.importance_factor !== 1 && ' · deadline pressure ×0.4 (not important)'}</p>
          <div className="mt-4 flex gap-2">
            {firstTask.status === 'not_started' && <Button variant="primary" onClick={() => run(firstTask, 'start', { ranking })}>Start</Button>}
            <Button variant={firstTask.status === 'in_progress' ? 'primary' : 'secondary'} onClick={() => run(firstTask, 'complete', { ranking })}>Complete</Button>
            <Button variant="ghost" onClick={() => editor.openEdit(firstTask)}>Edit</Button>
          </div>
        </section>
        <section aria-labelledby="next-h">
          <h2 id="next-h" className="mb-3 text-title font-medium">Up next</h2>
          {rest.length === 0 ? (
            <p className="text-body-sm font-normal text-text-secondary">Nothing else is ready.</p>
          ) : (
            <ol className="flex flex-col gap-1.5">
              {rest.slice(0, 5).map((r) => {
                const t = byId.get(r.task_id)!;
                return (
                  <li key={r.task_id}>
                    <button type="button" onClick={() => editor.openEdit(t)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left inset-shadow-hairline hover:inset-shadow-default">
                      <span className="w-4 text-caption text-text-secondary tabular">{r.rank}</span>
                      <span className={QUADRANT_TONE[t.quadrant].ink}><QuadrantMark quadrant={t.quadrant} /></span>
                      <span className="min-w-0 flex-1 truncate text-body-sm">{t.title}</span>
                      <span className="text-caption text-text-secondary tabular">{r.score}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    );
  }

  return (
    <>
      <TopBar icon={House} crumbs={['Dashboard']} actions={newTask} />
      <PageHeader title="What's most worth doing now" />
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">{body}</div>
    </>
  );
}
