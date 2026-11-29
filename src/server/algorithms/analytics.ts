/**
 * Analytics v1 (first slice of spec §7): execution reliability, Eisenhower mix,
 * escalation signal (§6.3) and value calibration (§7.8). Pure: `now` is passed in.
 */
import type { AuditLogEntry, Instant, Quadrant, Task } from '@/types';
import { QUADRANTS } from '@/types';
import { diffMs } from '@/utils/time';

/** Below this many finished tasks we show "not enough data" instead of rates. */
export const MIN_FINISHED = 5;

export interface AnalyticsSummary {
  windowDays: number;
  finished: number;
  completed: number;
  cancelled: number;
  completionRate: number | null;
  medianCycleHours: number | null;
  completedByQuadrant: Record<Quadrant, number>;
  /** "Important, not urgent" tasks later moved to "important & urgent" (§6.3 signal). */
  escalations: number;
  valueReviewed: number;
  /** Mean of realized − expected; negative = over-estimated value. */
  valueBias: number | null;
  enoughData: boolean;
}

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

export function summarize(input: { tasks: readonly Task[]; audit: readonly AuditLogEntry[]; now: Instant; windowDays?: number }): AnalyticsSummary {
  const windowDays = input.windowDays ?? 30;
  const since = Date.parse(input.now) - windowDays * 86_400_000;
  const inWindow = (t: Instant | null) => t !== null && Date.parse(t) >= since;
  const live = input.tasks.filter((t) => !t.deleted_at);

  const completed = live.filter((t) => t.status === 'completed' && inWindow(t.completed_at));
  // Cancellation time = when the status changed; updated_at is a close proxy for the guest store.
  const cancelled = live.filter((t) => t.status === 'cancelled' && inWindow(t.updated_at));
  const finished = completed.length + cancelled.length;

  const cycles = completed.filter((t) => t.started_at && t.completed_at).map((t) => diffMs(t.completed_at!, t.started_at!) / 3_600_000);

  const completedByQuadrant = Object.fromEntries(QUADRANTS.map((q) => [q, 0])) as Record<Quadrant, number>;
  for (const t of completed) completedByQuadrant[t.quadrant] += 1;

  const escalations = input.audit.filter(
    (e) =>
      e.event_type === 'task.quadrant_changed' &&
      inWindow(e.occurred_at) &&
      e.before?.quadrant === 'important_not_urgent' &&
      e.after?.quadrant === 'important_urgent',
  ).length;

  const reviewed = live.filter((t) => t.realized_value_score !== null && t.expected_value_score !== null && inWindow(t.value_reviewed_at));
  const valueBias = reviewed.length
    ? Math.round((reviewed.reduce((s, t) => s + (t.realized_value_score! - t.expected_value_score!), 0) / reviewed.length) * 100) / 100
    : null;

  return {
    windowDays,
    finished,
    completed: completed.length,
    cancelled: cancelled.length,
    completionRate: finished ? completed.length / finished : null,
    medianCycleHours: median(cycles),
    completedByQuadrant,
    escalations,
    valueReviewed: reviewed.length,
    valueBias,
    enoughData: finished >= MIN_FINISHED,
  };
}
