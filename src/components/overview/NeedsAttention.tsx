'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/global/Button';
import { QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions';
import type { RankingResult } from '@/server/algorithms/priority';
import type { Task } from '@/types';
import { cn } from '@/utils/cn';

/** Only reasons the user can fix right here (plan B8): missing estimate, paused. */
export function NeedsAttention({ ranking, byId }: { ranking: RankingResult; byId: Map<string, Task> }) {
  const editor = useTaskEditor();
  const run = useTaskActions();
  const [open, setOpen] = useState<'missing_estimate' | 'paused' | null>(null);
  const groups = (['missing_estimate', 'paused'] as const)
    .map((reason) => ({
      reason,
      tasks: ranking.excluded
        .filter((e) => e.reasons.includes(reason) && !e.reasons.some((r) => r === 'completed' || r === 'cancelled' || r === 'deleted' || r === 'archived'))
        .map((e) => byId.get(e.task_id))
        .filter((t): t is Task => Boolean(t)),
    }))
    .filter((g) => g.tasks.length > 0);
  if (groups.length === 0) return null;

  const copy = {
    missing_estimate: (n: number) => `${n} ${n === 1 ? 'task needs' : 'tasks need'} an estimate before they can be recommended.`,
    paused: (n: number) => `${n} paused ${n === 1 ? 'task is' : 'tasks are'} waiting for you to resume.`,
  };

  return (
    <section aria-labelledby="attn-title" className="rounded-xl bg-surface-subtle p-4">
      <h2 id="attn-title" className="mb-2 text-title font-medium">
        Needs your attention
      </h2>
      <ul className="flex flex-col gap-1">
        {groups.map(({ reason, tasks }) => (
          <li key={reason}>
            <button
              type="button"
              aria-expanded={open === reason}
              onClick={() => setOpen(open === reason ? null : reason)}
              className="flex w-full items-center justify-between gap-2 py-1 text-left text-body-sm font-normal text-text-secondary-on-subtle hover:text-text-primary"
            >
              {copy[reason](tasks.length)}
              <ChevronDown className={cn('size-3.5 shrink-0 transition-transform', open === reason && 'rotate-180')} strokeWidth={1.5} />
            </button>
            {open === reason && (
              <ul className="mt-1 mb-2 flex flex-col gap-1">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 rounded-md bg-surface-panel px-3 py-1.5">
                    <span className={QUADRANT_TONE[t.quadrant].ink}>
                      <QuadrantMark quadrant={t.quadrant} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-body-sm">{t.title}</span>
                    {reason === 'paused' ? (
                      <Button size="sm" onClick={() => run(t, 'resume')}>
                        Resume
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => editor.openEdit(t)}>
                        Add estimate
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
