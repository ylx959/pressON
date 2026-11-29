/**
 * Recommendation algorithm priority-v1 (spec §11, incl. the 2026-11-28 importance factor;
 * rounding/tie-break/boundaries per review R-11/R-12/R-13).
 * Deterministic: same tasks + same `calculatedAt` → same result. Frozen once released.
 */
import type { Instant, Quadrant, Task, TaskId } from '@/types';
import { isImportant } from '@/server/domain/quadrant';
import { compareInstant, hoursBetween } from '@/utils/time';

export const PRIORITY_ALGORITHM_VERSION = 'priority-v1' as const;

export const QUADRANT_BASE: Record<Quadrant, number> = {
  important_urgent: 60,
  important_not_urgent: 45,
  not_important_urgent: 25,
  not_important_not_urgent: 10,
};

const HORIZON_HOURS = 168;
const MAX_DEADLINE = 40;
const MAX_OVERDUE = 30;
const CONTINUITY_BONUS = 5;

export type ImportanceFactor = 1 | 0.4;

export interface ScoreComponents {
  quadrant_base: number;
  deadline_pressure: number;
  overdue_pressure: number;
  continuity_bonus: number;
}

export type DeadlineKind = 'none' | 'far' | 'approaching' | 'overdue';

export interface RankedTask {
  task_id: TaskId;
  rank: number;
  score: number;
  components: ScoreComponents;
  importance_factor: ImportanceFactor;
  deadline: { kind: DeadlineKind; hours: number | null };
}

export type EligibilityReason =
  | 'archived'
  | 'deleted'
  | 'completed'
  | 'cancelled'
  | 'paused'
  | 'not_yet_available'
  | 'blocked'
  | 'missing_estimate';

export interface ExcludedTask {
  task_id: TaskId;
  reasons: EligibilityReason[];
}

export interface RankingResult {
  algorithm_version: typeof PRIORITY_ALGORITHM_VERSION;
  calculated_at: Instant;
  ranked: RankedTask[];
  excluded: ExcludedTask[];
}

/** Round half away from zero to 2 decimals, with an epsilon for float noise (R-11). */
export function round2(x: number): number {
  return (Math.sign(x) * Math.floor(Math.abs(x) * 100 + 0.5 + 1e-9)) / 100;
}

function eligibilityReasons(
  task: Task,
  calculatedAt: Instant,
  activeBlockers: ReadonlySet<TaskId>,
): EligibilityReason[] {
  const r: EligibilityReason[] = [];
  if (task.archived_at) r.push('archived');
  if (task.deleted_at) r.push('deleted');
  if (task.status === 'completed') r.push('completed');
  if (task.status === 'cancelled') r.push('cancelled');
  if (task.status === 'paused') r.push('paused');
  if (task.available_from && compareInstant(task.available_from, calculatedAt) > 0) r.push('not_yet_available');
  if (activeBlockers.has(task.id)) r.push('blocked');
  if (task.estimated_duration_minutes === null) r.push('missing_estimate');
  return r;
}

export function scoreTask(task: Task, calculatedAt: Instant): Omit<RankedTask, 'rank'> {
  const factor: ImportanceFactor = isImportant(task.quadrant) ? 1 : 0.4;
  let deadline = 0;
  let overdue = 0;
  let kind: DeadlineKind = 'none';
  let hours: number | null = null;

  if (task.due_at) {
    const remaining = hoursBetween(task.due_at, calculatedAt);
    if (remaining >= HORIZON_HOURS) {
      kind = 'far';
    } else if (remaining >= 0) {
      kind = 'approaching';
      hours = round2(remaining);
      deadline = MAX_DEADLINE * (1 - remaining / HORIZON_HOURS) ** 2;
    } else {
      kind = 'overdue';
      hours = round2(-remaining);
      deadline = MAX_DEADLINE;
      overdue = Math.min(MAX_OVERDUE, (-remaining / 24) * 3);
    }
  }

  const components: ScoreComponents = {
    quadrant_base: QUADRANT_BASE[task.quadrant],
    deadline_pressure: round2(deadline * factor),
    overdue_pressure: round2(overdue * factor),
    continuity_bonus: task.status === 'in_progress' ? CONTINUITY_BONUS : 0,
  };
  const score = round2(
    components.quadrant_base + components.deadline_pressure + components.overdue_pressure + components.continuity_bonus,
  );
  return { task_id: task.id, score, components, importance_factor: factor, deadline: { kind, hours } };
}

/** Byte/code-unit order, never locale-aware (R-12). */
function cmpId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** null due dates sort last; null available_from counts as "always available" and sorts first. */
function cmpNullable(a: Instant | null, b: Instant | null, nullFirst: boolean): number {
  if (a === b) return 0;
  if (a === null) return nullFirst ? -1 : 1;
  if (b === null) return nullFirst ? 1 : -1;
  return compareInstant(a, b);
}

export function rankTasks(input: {
  tasks: readonly Task[];
  blockers?: ReadonlyArray<{ task_id: TaskId; blocker_task_id: TaskId }>;
  calculatedAt: Instant;
}): RankingResult {
  const { tasks, calculatedAt } = input;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  // A blocker only blocks when it is present, not deleted, and not completed/cancelled (R-15).
  const activeBlockers = new Set<TaskId>();
  for (const dep of input.blockers ?? []) {
    const b = byId.get(dep.blocker_task_id);
    if (b && !b.deleted_at && b.status !== 'completed' && b.status !== 'cancelled') activeBlockers.add(dep.task_id);
  }

  const eligible: Task[] = [];
  const excluded: ExcludedTask[] = [];
  for (const t of tasks) {
    const reasons = eligibilityReasons(t, calculatedAt, activeBlockers);
    if (reasons.length) excluded.push({ task_id: t.id, reasons });
    else eligible.push(t);
  }

  const scored = eligible.map((t) => ({ task: t, s: scoreTask(t, calculatedAt) }));
  scored.sort(
    (a, b) =>
      b.s.score - a.s.score ||
      cmpNullable(a.task.due_at, b.task.due_at, false) ||
      cmpNullable(a.task.available_from, b.task.available_from, true) ||
      compareInstant(a.task.created_at, b.task.created_at) ||
      cmpId(a.task.id, b.task.id),
  );

  return {
    algorithm_version: PRIORITY_ALGORITHM_VERSION,
    calculated_at: calculatedAt,
    ranked: scored.map(({ s }, i) => ({ ...s, rank: i + 1 })),
    excluded,
  };
}
