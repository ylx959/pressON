/**
 * Shared entity types. Field names are snake_case to match the spec (§10) and the
 * future Supabase/Postgres columns; functions and variables use camelCase.
 */

/** UTC ISO-8601 string with millisecond precision and a trailing `Z`. */
export type Instant = string;
/** Local calendar date, `YYYY-MM-DD`. */
export type LocalDate = string;
/** IANA time zone identifier, e.g. `Asia/Taipei`. */
export type TimeZoneId = string;

export type AccountId = string;
export type ProjectId = string;
export type TaskId = string;
export type CalendarEventId = string;
export type ScheduledBlockId = string;
export type BoardId = string;

export const QUADRANTS = [
  'important_urgent',
  'important_not_urgent',
  'not_important_urgent',
  'not_important_not_urgent',
] as const;
export type Quadrant = (typeof QUADRANTS)[number];

export const TASK_STATUSES = ['not_started', 'in_progress', 'paused', 'completed', 'cancelled'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type TaskAction = 'start' | 'pause' | 'resume' | 'complete' | 'cancel' | 'reopen' | 'restore';

export interface Account {
  id: AccountId;
  display_name: string;
  timezone: TimeZoneId;
  week_starts_on: 1 | 7;
  locale: 'en';
  version: number;
  created_at: Instant;
  updated_at: Instant;
}

export const PROJECT_STATUSES = ['draft', 'active', 'paused', 'completed'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface Project {
  id: ProjectId;
  name: string;
  description: string;
  status: ProjectStatus;
  starts_on: LocalDate | null;
  target_ends_on: LocalDate | null;
  completed_at: Instant | null;
  expected_value_score: number | null;
  created_by: AccountId;
  version: number;
  created_at: Instant;
  updated_at: Instant;
  archived_at: Instant | null;
  deleted_at: Instant | null;
}

export interface Task {
  id: TaskId;
  title: string;
  description: string;
  /** Guest MVP only has individual scope; team scope arrives with accounts. */
  scope: 'individual';
  project_id: ProjectId | null;
  created_by: AccountId;
  status: TaskStatus;
  /** Status before cancellation, used by `restore`. */
  status_before_cancel: TaskStatus | null;
  quadrant: Quadrant;
  available_from: Instant | null;
  due_at: Instant | null;
  due_is_all_day: boolean;
  started_at: Instant | null;
  completed_at: Instant | null;
  pause_count: number;
  paused_total_ms: number;
  paused_since: Instant | null;
  reopen_count: number;
  estimated_duration_minutes: number | null;
  expected_value_score: number | null;
  realized_value_score: number | null;
  value_reviewed_at: Instant | null;
  version: number;
  created_at: Instant;
  updated_at: Instant;
  archived_at: Instant | null;
  deleted_at: Instant | null;
}

export interface CalendarEvent {
  id: CalendarEventId;
  title: string;
  description: string;
  location: string;
  project_id: ProjectId | null;
  owner_account_id: AccountId;
  all_day: boolean;
  starts_at: Instant;
  ends_at: Instant;
  is_busy: boolean;
  version: number;
  created_by: AccountId;
  created_at: Instant;
  updated_at: Instant;
  deleted_at: Instant | null;
}

export interface ScheduledBlock {
  id: ScheduledBlockId;
  task_id: TaskId;
  scheduled_for_account_id: AccountId;
  starts_at: Instant;
  ends_at: Instant;
  status: 'planned' | 'cancelled';
  created_with_conflict: boolean;
  version: number;
  created_by: AccountId;
  created_at: Instant;
  updated_at: Instant;
}

export type BoardScope = 'individual' | 'team';

/** Workshop board metadata (spec §13.2). Content lives separately in BoardDocument. */
export interface Board {
  id: BoardId;
  title: string;
  /** `individual` shows as "Private"; guests can only create individual boards. */
  scope: BoardScope;
  project_id: ProjectId | null;
  created_by: AccountId;
  created_at: Instant;
  /** Changes when the board's content or metadata changes ("last edited"). */
  updated_at: Instant;
  last_opened_at: Instant | null;
  /** PNG/WebP data URL of the board's content; null until the canvas renders one. */
  thumbnail: string | null;
  sync_room_id: string | null;
  version: number;
  archived_at: Instant | null;
  deleted_at: Instant | null;
}

/** Board content, stored apart from metadata so the board list never loads it. `id` = board id. */
export interface BoardDocument {
  id: BoardId;
  /** Shape depends on the canvas engine (not decided yet); empty boards store an empty list. */
  content: { format: 'press-on-board@0'; objects: unknown[] };
  updated_at: Instant;
}

export type AuditEventType =
  | 'task.created'
  | 'task.updated'
  | 'task.status_changed'
  | 'task.quadrant_changed'
  | 'task.value_reviewed'
  | 'task.deleted'
  | 'task.restored'
  | 'project.created'
  | 'project.updated'
  | 'project.archived'
  | 'project.deleted'
  | 'board.created'
  | 'board.renamed'
  | 'board.duplicated'
  | 'board.moved'
  | 'board.deleted'
  | 'board.restored'
  | 'calendar_event.created'
  | 'calendar_event.deleted'
  | 'scheduled_block.created'
  | 'scheduled_block.rescheduled'
  | 'scheduled_block.cancelled'
  | 'account.settings_changed'
  | 'recommendation.acted';

export interface AuditLogEntry {
  id: string;
  event_type: AuditEventType;
  actor_account_id: AccountId;
  target_type: 'task' | 'project' | 'board' | 'calendar_event' | 'scheduled_block' | 'account' | 'recommendation';
  target_id: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  occurred_at: Instant;
}

export interface TaskStatusChange {
  id: string;
  task_id: TaskId;
  from: TaskStatus;
  to: TaskStatus;
  action: TaskAction;
  actor_account_id: AccountId;
  occurred_at: Instant;
}
