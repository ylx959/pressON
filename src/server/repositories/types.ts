/**
 * Storage seam. Services depend only on these interfaces; implementations live in
 * src/lib/local-db (IndexedDB, Guest MVP) and later src/lib/supabase.
 */
import type {
  Account,
  AuditLogEntry,
  Board,
  BoardDocument,
  CalendarEvent,
  Instant,
  Project,
  ScheduledBlock,
  Task,
  TaskStatusChange,
} from '@/types';

export interface EntityRepo<T extends { id: string }> {
  get(id: string): Promise<T | undefined>;
  list(): Promise<T[]>;
  put(entity: T): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface AppendRepo<T extends { id: string }> {
  append(entry: T): Promise<void>;
  list(): Promise<T[]>;
}

export interface RecommendationSnapshot {
  id: string;
  account_id: string;
  calculated_at: Instant;
  algorithm_version: 'priority-v1';
  acted_task_id: string;
  acted_action: 'start' | 'complete';
  acted_rank: number;
  top: Array<{ task_id: string; rank: number; score: number }>;
}

export interface Repositories {
  accounts: EntityRepo<Account>;
  projects: EntityRepo<Project>;
  tasks: EntityRepo<Task>;
  events: EntityRepo<CalendarEvent>;
  blocks: EntityRepo<ScheduledBlock>;
  boards: EntityRepo<Board>;
  boardDocuments: EntityRepo<BoardDocument>;
  statusChanges: AppendRepo<TaskStatusChange>;
  snapshots: AppendRepo<RecommendationSnapshot>;
  audit: AppendRepo<AuditLogEntry>;
}

/** Runs `fn` atomically: either every write lands or none does. */
export interface UnitOfWork {
  run<T>(fn: (repos: Repositories) => Promise<T>): Promise<T>;
  /** Irreversibly removes every record (Settings → Clear local data). */
  wipe(): Promise<void>;
}

export interface Clock {
  now(): Instant;
}

export interface IdGenerator {
  newId(): string;
}
