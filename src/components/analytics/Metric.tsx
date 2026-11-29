import type { ReactNode } from 'react';
import { QUADRANT_SHORT, QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import type { Quadrant } from '@/types';
import { QUADRANTS } from '@/types';
import { cn } from '@/utils/cn';

export function Metric({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl p-5 inset-shadow-hairline">
      <span className="text-caption text-text-secondary">{label}</span>
      <span className="text-display font-medium tabular">{value}</span>
      {note && <span className="text-caption font-normal text-text-secondary">{note}</span>}
    </div>
  );
}

/** Completed tasks per quadrant as a single stacked bar plus legend. */
export function QuadrantMix({ counts }: { counts: Record<Quadrant, number> }) {
  const total = QUADRANTS.reduce((s, q) => s + counts[q], 0);
  return (
    <section aria-labelledby="mix-h" className="rounded-xl p-5 inset-shadow-hairline">
      <h2 id="mix-h" className="mb-1 text-title font-medium">
        Where your finished work came from
      </h2>
      <p className="mb-4 text-caption font-normal text-text-secondary">A healthy week spends real time in “Schedule” (important, not urgent).</p>
      {total === 0 ? (
        <p className="text-body-sm font-normal text-text-secondary">Complete a few tasks to see the mix.</p>
      ) : (
        <>
          <div className="flex h-3 overflow-hidden rounded-sm" aria-hidden>
            {QUADRANTS.map((q) => (counts[q] ? <span key={q} className={QUADRANT_TONE[q].solid} style={{ width: `${(counts[q] / total) * 100}%` }} /> : null))}
          </div>
          <ul className="mt-4 grid grid-cols-4 gap-2">
            {QUADRANTS.map((q) => (
              <li key={q} className={cn('flex items-center gap-2 rounded-md px-2.5 py-2 text-caption', QUADRANT_TONE[q].bg, QUADRANT_TONE[q].ink)}>
                <QuadrantMark quadrant={q} />
                <span className="flex-1">{QUADRANT_SHORT[q]}</span>
                <span className="tabular">
                  {counts[q]} · {Math.round((counts[q] / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
