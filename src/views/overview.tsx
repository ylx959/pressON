'use client';

import { House, Plus } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/global/Button';
import { Segmented } from '@/components/global/Chip';
import { EmptyState, Spinner } from '@/components/global/EmptyState';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { PageHeader, TopBar } from '@/components/global/TopBar';
import { AllTasksView } from '@/components/overview/AllTasksView';
import { NeedsAttention } from '@/components/overview/NeedsAttention';
import { NowCard } from '@/components/overview/NowCard';
import { QuadrantView } from '@/components/overview/QuadrantView';
import { UpNext } from '@/components/overview/UpNext';
import { useData } from '@/hooks/useData';
import type { TaskWithProject } from '@/lib/data-client';
import type { RankingResult } from '@/server/algorithms/priority';
import type { TimeZoneId } from '@/types';

type View = 'next' | 'quadrant' | 'all';
const VIEWS: ReadonlyArray<{ value: View; label: string }> = [
  { value: 'next', label: 'Up next' },
  { value: 'quadrant', label: 'Quadrants' },
  { value: 'all', label: 'All tasks' },
];

export function Overview() {
  const editor = useTaskEditor();
  const router = useRouter();
  const params = useSearchParams();
  const raw = params.get('view');
  const view: View = raw === 'quadrant' || raw === 'all' ? raw : 'next';
  const data = useData(async (c) => {
    const [account, ranking, tasks] = await Promise.all([c.getAccount(), c.getRanking(), c.listTasks()]);
    return { tz: account.timezone, ranking, tasks };
  });

  const newTask = (
    <Button variant="primary" onClick={() => editor.openNew()}>
      <Plus strokeWidth={1.75} /> New task
    </Button>
  );

  let body;
  if (data.status === 'loading') body = <Spinner />;
  else if (data.status === 'error') body = <EmptyState title="Couldn't load your tasks." body={data.error.message} />;
  else if (data.data.tasks.length === 0)
    body = <EmptyState title="No tasks yet." body="Add a task and Press On will tell you what is most worth doing now." action={newTask} />;
  else if (view === 'quadrant') body = <QuadrantView ranking={data.data.ranking} tasks={data.data.tasks} />;
  else if (view === 'all') body = <AllTasksView tasks={data.data.tasks} tz={data.data.tz} />;
  else body = <NextView ranking={data.data.ranking} tasks={data.data.tasks} tz={data.data.tz} />;

  return (
    <>
      <TopBar icon={House} crumbs={['Overview']} actions={newTask} />
      <PageHeader title="What's most worth doing now">
        <Segmented
          label="Dashboard view"
          value={view}
          options={VIEWS}
          onChange={(v) => router.replace(v === 'next' ? '/overview' : `/overview?view=${v}`, { scroll: false })}
        />
      </PageHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">{body}</div>
    </>
  );
}

// ---- Up next ---------------------------------------------------------------

function NextView({ ranking, tasks, tz }: { ranking: RankingResult; tasks: TaskWithProject[]; tz: TimeZoneId }) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const [first, ...rest] = ranking.ranked;
  const firstTask = first && byId.get(first.task_id);

  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-6">
      <div className="flex flex-col gap-6">
        {first && firstTask ? (
          <NowCard ranked={first} task={firstTask} ranking={ranking} tz={tz} />
        ) : (
          <EmptyState title="Nothing is ready to do right now." body="Fix the items below, or add a task with an estimate." />
        )}
        <NeedsAttention ranking={ranking} byId={byId} />
      </div>
      <UpNext ranked={rest} byId={byId} />
    </div>
  );
}
