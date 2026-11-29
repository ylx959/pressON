/**
 * Task rules: validation, editing and the status state machine (spec §5.2, §10.5;
 * plan §2.2 transition matrix incl. gate-0 overrides A1–A3).
 */
import type { AccountId, Instant, Quadrant, Task, TaskAction, TaskId, TaskStatus, TaskStatusChange } from '@/types';
import { QUADRANTS } from '@/types';
import { diffMs } from '@/utils/time';
import { DomainError } from './errors';

export interface TaskInput {
  title: string;
  description?: string;
  quadrant: Quadrant;
  project_id?: string | null;
  available_from?: Instant | null;
  due_at?: Instant | null;
  due_is_all_day?: boolean;
  estimated_duration_minutes?: number | null;
  expected_value_score?: number | null;
}

export type TaskPatch = Partial<TaskInput>;

function validate(t: Pick<Task, 'title' | 'quadrant' | 'available_from' | 'due_at' | 'estimated_duration_minutes' | 'expected_value_score'>): void {
  const fields: Record<string, string> = {};
  if (!t.title.trim()) fields.title = 'Title is required.';
  else if (t.title.length > 200) fields.title = 'Keep the title under 200 characters.';
  if (!QUADRANTS.includes(t.quadrant)) fields.quadrant = 'Pick a quadrant.';
  if (t.available_from && t.due_at && diffMs(t.due_at, t.available_from) <= 0)
    fields.due_at = 'Due date must be after the start date.';
  const est = t.estimated_duration_minutes;
  if (est !== null && (!Number.isInteger(est) || est <= 0 || est > 60 * 24 * 30))
    fields.estimated_duration_minutes = 'Estimate must be a whole number of minutes.';
  const v = t.expected_value_score;
  if (v !== null && (!Number.isInteger(v) || v < 1 || v > 5)) fields.expected_value_score = 'Value is 1–5.';
  if (Object.keys(fields).length > 0) throw new DomainError('VALIDATION_FAILED', 'Task is invalid.', fields);
}

export function createTask(input: TaskInput, ctx: { id: TaskId; accountId: AccountId; now: Instant }): Task {
  const task: Task = {
    id: ctx.id,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    scope: 'individual',
    project_id: input.project_id ?? null,
    created_by: ctx.accountId,
    status: 'not_started',
    status_before_cancel: null,
    quadrant: input.quadrant,
    available_from: input.available_from ?? null,
    due_at: input.due_at ?? null,
    due_is_all_day: input.due_at ? (input.due_is_all_day ?? false) : false,
    started_at: null,
    completed_at: null,
    pause_count: 0,
    paused_total_ms: 0,
    paused_since: null,
    reopen_count: 0,
    estimated_duration_minutes: input.estimated_duration_minutes ?? null,
    expected_value_score: input.expected_value_score ?? null,
    realized_value_score: null,
    value_reviewed_at: null,
    version: 1,
    created_at: ctx.now,
    updated_at: ctx.now,
    archived_at: null,
    deleted_at: null,
  };
  validate(task);
  return task;
}

export function isMutable(task: Task): boolean {
  return task.archived_at === null && task.deleted_at === null;
}

export function editTask(task: Task, patch: TaskPatch, now: Instant): Task {
  if (!isMutable(task)) throw new DomainError('TASK_NOT_MUTABLE', 'This task is archived or deleted.');
  const next: Task = { ...task };
  if (patch.title !== undefined) next.title = patch.title.trim();
  if (patch.description !== undefined) next.description = patch.description.trim();
  if (patch.quadrant !== undefined) next.quadrant = patch.quadrant;
  if (patch.project_id !== undefined) next.project_id = patch.project_id;
  if (patch.available_from !== undefined) next.available_from = patch.available_from;
  if (patch.due_at !== undefined) next.due_at = patch.due_at;
  if (patch.due_is_all_day !== undefined) next.due_is_all_day = patch.due_is_all_day;
  if (next.due_at === null) next.due_is_all_day = false;
  if (patch.estimated_duration_minutes !== undefined) next.estimated_duration_minutes = patch.estimated_duration_minutes;
  if (patch.expected_value_score !== undefined) next.expected_value_score = patch.expected_value_score;
  validate(next);
  next.version = task.version + 1;
  next.updated_at = now;
  return next;
}

const TRANSITIONS: Record<TaskStatus, readonly TaskAction[]> = {
  not_started: ['start', 'complete', 'cancel'],
  in_progress: ['pause', 'complete', 'cancel'],
  paused: ['resume', 'complete', 'cancel'],
  completed: ['reopen'],
  cancelled: ['restore'],
};

export function allowedActions(task: Task): readonly TaskAction[] {
  return isMutable(task) ? TRANSITIONS[task.status] : [];
}

/** Close an open pause interval, accumulating its duration. */
function endPause(t: Task, now: Instant): void {
  if (t.paused_since) {
    t.paused_total_ms += Math.max(0, diffMs(now, t.paused_since));
    t.paused_since = null;
  }
}

export function applyAction(
  task: Task,
  action: TaskAction,
  ctx: { now: Instant; accountId: AccountId; changeId: string },
): { task: Task; change: TaskStatusChange } {
  if (!isMutable(task)) throw new DomainError('TASK_NOT_MUTABLE', 'This task is archived or deleted.');
  if (!TRANSITIONS[task.status].includes(action))
    throw new DomainError('INVALID_TRANSITION', `Cannot ${action} a ${task.status.replace('_', ' ')} task.`);

  const { now } = ctx;
  const t: Task = { ...task };
  switch (action) {
    case 'start':
      t.status = 'in_progress';
      t.started_at ??= now;
      break;
    case 'pause':
      t.status = 'paused';
      t.pause_count += 1;
      t.paused_since = now;
      break;
    case 'resume':
      endPause(t, now);
      t.status = 'in_progress';
      break;
    case 'complete':
      endPause(t, now);
      t.status = 'completed';
      t.completed_at = now;
      break;
    case 'cancel':
      endPause(t, now);
      t.status_before_cancel = task.status;
      t.status = 'cancelled';
      break;
    case 'reopen':
      t.status = 'in_progress';
      t.completed_at = null;
      t.reopen_count += 1;
      t.started_at ??= now;
      break;
    case 'restore': {
      const prev = task.status_before_cancel;
      if (prev === 'in_progress' || prev === 'paused') {
        t.status = 'paused';
        t.paused_since = now;
        if (prev === 'in_progress') t.pause_count += 1;
      } else {
        t.status = 'not_started';
      }
      t.status_before_cancel = null;
      break;
    }
  }
  t.version = task.version + 1;
  t.updated_at = now;
  return {
    task: t,
    change: {
      id: ctx.changeId,
      task_id: task.id,
      from: task.status,
      to: t.status,
      action,
      actor_account_id: ctx.accountId,
      occurred_at: now,
    },
  };
}

export function reviewValue(task: Task, score: number | null, now: Instant): Task {
  if (task.status !== 'completed') throw new DomainError('INVALID_TRANSITION', 'Only completed tasks can be reviewed.');
  if (score !== null && (!Number.isInteger(score) || score < 1 || score > 5))
    throw new DomainError('VALIDATION_FAILED', 'Value is 1–5.', { realized_value_score: 'Value is 1–5.' });
  return { ...task, realized_value_score: score, value_reviewed_at: now, version: task.version + 1, updated_at: now };
}
