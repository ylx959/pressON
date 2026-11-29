import type { Quadrant } from '@/types';
import { quadrantCode } from '@/server/domain/quadrant';
import { cn } from '@/utils/cn';

export const QUADRANT_LABEL: Record<Quadrant, string> = {
  important_urgent: 'Important · Urgent',
  important_not_urgent: 'Important · Not urgent',
  not_important_urgent: 'Not important · Urgent',
  not_important_not_urgent: 'Not important · Not urgent',
};

export const QUADRANT_SHORT: Record<Quadrant, string> = {
  important_urgent: 'Do first',
  important_not_urgent: 'Schedule',
  not_important_urgent: 'Delegate',
  not_important_not_urgent: 'Later',
};

/** Tailwind classes per quadrant (pastel bg + readable ink). */
export const QUADRANT_TONE: Record<Quadrant, { bg: string; ink: string; muted: string; solid: string }> = {
  important_urgent: { bg: 'bg-q1-bg', ink: 'text-q1-ink', muted: 'text-q1-ink-muted', solid: 'bg-q1-solid' },
  important_not_urgent: { bg: 'bg-q2-bg', ink: 'text-q2-ink', muted: 'text-q2-ink-muted', solid: 'bg-q2-solid' },
  not_important_urgent: { bg: 'bg-q3-bg', ink: 'text-q3-ink', muted: 'text-q3-ink-muted', solid: 'bg-q3-solid' },
  not_important_not_urgent: { bg: 'bg-q4-bg', ink: 'text-q4-ink', muted: 'text-q4-ink-muted', solid: 'bg-q4-solid' },
};

const CELL_INDEX: Record<'q1' | 'q2' | 'q3' | 'q4', number> = { q1: 0, q2: 1, q3: 2, q4: 3 };

/**
 * 2×2 grid with the task's cell filled (design-system §3.1), so quadrant never depends
 * on color alone.
 */
export function QuadrantMark({ quadrant, className }: { quadrant: Quadrant; className?: string }) {
  const lit = CELL_INDEX[quadrantCode(quadrant)];
  return (
    <span
      role="img"
      aria-label={QUADRANT_LABEL[quadrant]}
      className={cn('inline-grid size-3 shrink-0 grid-cols-2 gap-px', className)}
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn('rounded-[1px]', i === lit ? 'bg-current' : 'bg-current opacity-20')}
        />
      ))}
    </span>
  );
}
