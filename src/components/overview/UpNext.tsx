'use client';

import { useState } from 'react';
import { QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { formatMinutes } from '@/features/tasks/format';
import type { RankedTask } from '@/server/algorithms/priority';
import type { Task } from '@/types';

export function UpNext({ ranked, byId }: { ranked: RankedTask[]; byId: Map<string, Task> }) {
  const editor = useTaskEditor();
  const [all, setAll] = useState(false);
  const shown = all ? ranked : ranked.slice(0, 4);

  return (
    <section aria-labelledby="next-title">
      <h2 id="next-title" className="mb-3 text-title font-medium">
        Up next
      </h2>
      {ranked.length === 0 ? (
        <p className="text-body-sm font-normal text-text-secondary">Nothing else is ready.</p>
      ) : (
        <>
          <ol className="flex flex-col gap-1.5">
            {shown.map((r) => {
              const t = byId.get(r.task_id);
              if (!t) return null;
              return (
                <li key={r.task_id}>
                  <button
                    type="button"
                    onClick={() => editor.openEdit(t)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left inset-shadow-hairline transition-shadow hover:inset-shadow-default"
                  >
                    <span className="w-4 text-caption text-text-secondary tabular">{r.rank}</span>
                    <span className={QUADRANT_TONE[t.quadrant].ink}>
                      <QuadrantMark quadrant={t.quadrant} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-body-sm">{t.title}</span>
                    <span className="text-caption font-normal text-text-secondary tabular">{formatMinutes(t.estimated_duration_minutes)}</span>
                    <span className="w-12 text-right text-caption text-text-secondary tabular">{r.score}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {ranked.length > 4 && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-2 text-caption text-link-fg">
              {all ? 'Show less' : `Show ${ranked.length - 4} more`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
