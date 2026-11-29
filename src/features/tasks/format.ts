import type { Instant, Task, TaskAction, TaskStatus, TimeZoneId } from '@/types';
import { addMinutes, toLocalParts } from '@/utils/time';

export const STATUS_LABEL: Record<TaskStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  paused: 'Paused',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const ACTION_LABEL: Record<TaskAction, string> = {
  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
  complete: 'Complete',
  cancel: 'Cancel task',
  reopen: 'Reopen',
  restore: 'Restore',
};

export const ACTION_TOAST: Record<TaskAction, string> = {
  start: 'Started.',
  pause: 'Paused.',
  resume: 'Resumed.',
  complete: 'Marked complete.',
  cancel: 'Task cancelled.',
  reopen: 'Reopened.',
  restore: 'Restored.',
};

/** Undo = the reverse action, recorded in history like any other change. */
export const UNDO_ACTION: Partial<Record<TaskAction, TaskAction>> = {
  complete: 'reopen',
  cancel: 'restore',
  pause: 'resume',
  resume: 'pause',
};

export function formatMinutes(min: number | null): string {
  if (min === null) return 'No estimate';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
}

const dayFmt = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: TimeZoneId, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = tz + JSON.stringify(opts);
  let f = dayFmt.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opts });
    dayFmt.set(key, f);
  }
  return f;
}

export function formatDateTime(instant: Instant, tz: TimeZoneId, withTime = true): string {
  return fmt(tz, withTime ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric' }).format(
    new Date(instant),
  );
}

export function formatTime(instant: Instant, tz: TimeZoneId): string {
  return fmt(tz, { hour: 'numeric', minute: '2-digit' }).format(new Date(instant));
}

/** Local date an all-day due date refers to (stored as the next local midnight). */
export function allDayLocalDate(dueAt: Instant, tz: TimeZoneId): string {
  return toLocalParts(addMinutes(dueAt, -1), tz).date;
}

export function formatDue(task: Pick<Task, 'due_at' | 'due_is_all_day'>, tz: TimeZoneId): string | null {
  if (!task.due_at) return null;
  if (task.due_is_all_day) {
    const [y, m, d] = allDayLocalDate(task.due_at, tz).split('-').map(Number) as [number, number, number];
    return fmt('UTC', { month: 'short', day: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d)));
  }
  return formatDateTime(task.due_at, tz);
}

/** "in 3h", "2d overdue" etc. for deadline context. */
export function relativeDue(hours: number, kind: 'approaching' | 'overdue'): string {
  const span = hours < 1 ? `${Math.max(1, Math.round(hours * 60))}m` : hours < 48 ? `${Math.round(hours)}h` : `${Math.round(hours / 24)}d`;
  return kind === 'overdue' ? `${span} overdue` : `due in ${span}`;
}
