'use client';

import { QUADRANT_LABEL, QUADRANT_SHORT, QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { STATUS_LABEL } from '@/features/tasks/format';
import type { TaskWithProject } from '@/lib/data-client';
import type { RankingResult } from '@/server/algorithms/priority';
import { QUADRANTS, type Quadrant } from '@/types';
import { cn } from '@/utils/cn';

export function QuadrantView({ ranking, tasks }: { ranking: RankingResult; tasks: TaskWithProject[] }) {
  const editor = useTaskEditor();
  const rank = new Map(ranking.ranked.map((r) => [r.task_id, r.rank]));
  const open = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const inQuadrant = (q: Quadrant) =>
    open
      .filter((t) => t.quadrant === q)
      .sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || a.created_at.localeCompare(b.created_at));

  return (
    <div className="grid grid-cols-2 grid-rows-2 gap-3">
      {QUADRANTS.map((q) => {
        const list = inQuadrant(q);
        const tone = QUADRANT_TONE[q];
        return (
          <section key={q} aria-label={QUADRANT_LABEL[q]} className={cn('flex min-h-48 flex-col rounded-xl p-4', tone.bg, tone.ink)}>
            <header className="mb-3 flex items-center gap-2">
              <QuadrantMark quadrant={q} />
              <h2 className="text-title font-medium">{QUADRANT_SHORT[q]}</h2>
              <span className={cn('text-caption font-normal', tone.muted)}>{QUADRANT_LABEL[q]}</span>
              <span className="ml-auto text-caption tabular">{list.length}</span>
            </header>
            {list.length === 0 ? (
              <p className={cn('text-caption font-normal', tone.muted)}>Nothing here.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {list.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => editor.openEdit(t)}
                      className="flex w-full items-center gap-2 rounded-lg bg-white/70 px-3 py-2 text-left text-body-sm transition-colors hover:bg-white"
                    >
                      <span className="w-5 text-caption tabular">{rank.get(t.id) ?? '–'}</span>
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      {t.status !== 'not_started' && <span className={cn('text-caption font-normal', tone.muted)}>{STATUS_LABEL[t.status]}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
