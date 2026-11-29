/**
 * Calendar events and scheduled blocks (spec §5, §5.4, §10.7).
 * The system never moves or cancels a block without the user's confirmation; conflicts
 * and over-estimate plans are reported back so the UI can ask first.
 */
import type { AccountId, CalendarEvent, Instant, ScheduledBlock, Task } from '@/types';
import { compareInstant, diffMs } from '@/utils/time';
import { DomainError } from './errors';

export interface CalendarEventInput {
  title: string;
  description?: string;
  location?: string;
  starts_at: Instant;
  ends_at: Instant;
  all_day?: boolean;
  is_busy?: boolean;
  project_id?: string | null;
}

function validateInterval(starts_at: Instant, ends_at: Instant, field = 'ends_at'): void {
  if (compareInstant(ends_at, starts_at) <= 0)
    throw new DomainError('VALIDATION_FAILED', 'End must be after start.', { [field]: 'End must be after start.' });
}

export function createCalendarEvent(input: CalendarEventInput, ctx: { id: string; accountId: AccountId; now: Instant }): CalendarEvent {
  if (!input.title.trim()) throw new DomainError('VALIDATION_FAILED', 'Title is required.', { title: 'Title is required.' });
  validateInterval(input.starts_at, input.ends_at);
  return {
    id: ctx.id,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    location: input.location?.trim() ?? '',
    project_id: input.project_id ?? null,
    owner_account_id: ctx.accountId,
    all_day: input.all_day ?? false,
    starts_at: input.starts_at,
    ends_at: input.ends_at,
    is_busy: input.is_busy ?? true,
    version: 1,
    created_by: ctx.accountId,
    created_at: ctx.now,
    updated_at: ctx.now,
    deleted_at: null,
  };
}

export function isSchedulable(task: Task): boolean {
  return !task.deleted_at && !task.archived_at && task.status !== 'completed' && task.status !== 'cancelled';
}

/** Validates a block's time range; blocks that already ended cannot be created (R-31). */
export function checkBlockTimes(task: Task, starts_at: Instant, ends_at: Instant, now: Instant, isNew: boolean): void {
  if (!isSchedulable(task)) throw new DomainError('INVALID_TRANSITION', 'Only open tasks can be scheduled.');
  validateInterval(starts_at, ends_at);
  if (isNew && compareInstant(ends_at, now) <= 0)
    throw new DomainError('BLOCK_IN_PAST', 'That time has already passed. Pick a time that ends in the future.', {
      ends_at: 'That time has already passed.',
    });
}

export function overlaps(a: { starts_at: Instant; ends_at: Instant }, b: { starts_at: Instant; ends_at: Instant }): boolean {
  return compareInstant(a.starts_at, b.ends_at) < 0 && compareInstant(b.starts_at, a.ends_at) < 0;
}

export interface Conflict {
  kind: 'event' | 'block';
  id: string;
  title: string;
  starts_at: Instant;
  ends_at: Instant;
}

/** Busy events and other planned blocks (of live tasks) that overlap the interval. */
export function findConflicts(
  interval: { starts_at: Instant; ends_at: Instant },
  events: readonly CalendarEvent[],
  blocks: readonly ScheduledBlock[],
  tasksById: ReadonlyMap<string, Task>,
  excludeBlockId?: string,
): Conflict[] {
  const out: Conflict[] = [];
  for (const e of events)
    if (!e.deleted_at && e.is_busy && overlaps(interval, e))
      out.push({ kind: 'event', id: e.id, title: e.title, starts_at: e.starts_at, ends_at: e.ends_at });
  for (const b of blocks) {
    const t = tasksById.get(b.task_id);
    if (b.id === excludeBlockId || b.status !== 'planned' || !t || t.deleted_at) continue;
    if (overlaps(interval, b)) out.push({ kind: 'block', id: b.id, title: t.title, starts_at: b.starts_at, ends_at: b.ends_at });
  }
  return out.sort((x, y) => compareInstant(x.starts_at, y.starts_at));
}

export interface ScheduleSummary {
  estimate: number | null;
  scheduled: number;
  /** null when the task has no estimate. */
  unscheduled: number | null;
}

export function scheduleSummary(task: Task, blocks: readonly ScheduledBlock[], excludeBlockId?: string): ScheduleSummary {
  const scheduled = blocks
    .filter((b) => b.task_id === task.id && b.status === 'planned' && b.id !== excludeBlockId)
    .reduce((sum, b) => sum + Math.round(diffMs(b.ends_at, b.starts_at) / 60_000), 0);
  const estimate = task.estimated_duration_minutes;
  return { estimate, scheduled, unscheduled: estimate === null ? null : Math.max(0, estimate - scheduled) };
}

/** Planned blocks of a task that have not started yet — suggested for cancellation on complete/cancel. */
export function futureBlocks(taskId: string, blocks: readonly ScheduledBlock[], now: Instant): ScheduledBlock[] {
  return blocks.filter((b) => b.task_id === taskId && b.status === 'planned' && compareInstant(b.starts_at, now) > 0);
}
