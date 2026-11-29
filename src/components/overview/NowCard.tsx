'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/global/Button';
import { QUADRANT_LABEL, QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { formatMinutes, formatTime, relativeDue } from '@/features/tasks/format';
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions';
import type { RankedTask, RankingResult } from '@/server/algorithms/priority';
import type { Task, TimeZoneId } from '@/types';
import { cn } from '@/utils/cn';

const PARTS: ReadonlyArray<{ key: keyof RankedTask['components']; label: string }> = [
  { key: 'quadrant_base', label: 'Quadrant' },
  { key: 'deadline_pressure', label: 'Deadline' },
  { key: 'overdue_pressure', label: 'Overdue' },
  { key: 'continuity_bonus', label: 'In progress' },
];

/** The top recommendation and why it ranks first (spec §11.3). */
export function NowCard({ ranked, task, ranking, tz }: { ranked: RankedTask; task: Task; ranking: RankingResult; tz: TimeZoneId }) {
  const editor = useTaskEditor();
  const run = useTaskActions();
  const [why, setWhy] = useState(false);
  const tone = QUADRANT_TONE[task.quadrant];
  const { deadline } = ranked;

  return (
    <section aria-labelledby="now-title" className={cn('rounded-xl p-5', tone.bg, tone.ink)}>
      <div className="mb-3 flex items-center justify-between">
        <span className="inline-flex h-6 items-center rounded-md bg-now-pill-bg px-2 text-caption text-now-pill-fg">Do this now</span>
        <span className={cn('text-caption font-normal tabular', tone.muted)}>Calculated {formatTime(ranking.calculated_at, tz)}</span>
      </div>
      <h2 id="now-title" className="text-title-lg font-medium">
        {task.title}
      </h2>
      <p className={cn('mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption', tone.muted)}>
        <QuadrantMark quadrant={task.quadrant} />
        <span>{QUADRANT_LABEL[task.quadrant]}</span>
        <span aria-hidden>·</span>
        <span>{formatMinutes(task.estimated_duration_minutes)}</span>
        {deadline.hours !== null && (deadline.kind === 'approaching' || deadline.kind === 'overdue') && (
          <>
            <span aria-hidden>·</span>
            <span className={deadline.kind === 'overdue' ? 'font-medium' : undefined}>{relativeDue(deadline.hours, deadline.kind)}</span>
          </>
        )}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {task.status === 'not_started' && (
          <Button variant="primary" onClick={() => run(task, 'start', { ranking })}>
            Start
          </Button>
        )}
        <Button variant={task.status === 'in_progress' ? 'primary' : 'secondary'} onClick={() => run(task, 'complete', { ranking })}>
          Complete
        </Button>
        <Button variant="ghost" onClick={() => editor.openEdit(task)}>
          Edit
        </Button>
      </div>

      <button type="button" aria-expanded={why} onClick={() => setWhy((v) => !v)} className="mt-5 flex items-center gap-1 text-caption font-medium">
        Why this is first
        <ChevronDown className={cn('size-3.5 transition-transform duration-200', why && 'rotate-180')} strokeWidth={1.5} />
      </button>
      {why && (
        <div className="mt-3">
          <div className="flex h-2 overflow-hidden rounded-sm bg-white/50" aria-hidden>
            {PARTS.map(({ key }, i) => (
              <span key={key} className="h-full bg-current" style={{ width: `${(ranked.components[key] / 135) * 100}%`, opacity: 1 - i * 0.22 }} />
            ))}
          </div>
          <dl className="mt-3 grid grid-cols-4 gap-2 text-caption tabular">
            {PARTS.map(({ key, label }) => (
              <div key={key} className="rounded-md bg-white/60 px-2 py-1.5">
                <dt className="font-normal">{label}</dt>
                <dd className="text-body-sm">{ranked.components[key]}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-caption font-normal">
            Score {ranked.score} · {ranking.algorithm_version}
            {ranked.importance_factor !== 1 && ' · deadline pressure ×0.4 because it is not important'}
          </p>
        </div>
      )}
    </section>
  );
}
