/**
 * Use cases. Every write bumps `version` (optimistic lock) and appends its audit entry
 * in the same unit of work. Runs in the browser today (IndexedDB) and in API routes
 * once Supabase lands — it never touches storage directly.
 */
import { summarize } from '@/server/algorithms/analytics';
import { rankTasks, type RankingResult } from '@/server/algorithms/priority';
import { DomainError } from '@/server/domain/errors';
import {
  checkBlockTimes,
  createCalendarEvent,
  findConflicts,
  futureBlocks,
  isSchedulable,
  overlaps,
  scheduleSummary,
  type CalendarEventInput,
  type Conflict,
} from '@/server/domain/schedule';
import { createBoard, duplicateBoard, markOpened, moveBoard, renameBoard } from '@/server/domain/board';
import { createProject, editProject, projectProgress, type ProjectInput, type ProjectProgress } from '@/server/domain/project';
import { applyAction, createTask, editTask, reviewValue, type TaskInput, type TaskPatch } from '@/server/domain/task';
import type { Clock, IdGenerator, Repositories, UnitOfWork } from '@/server/repositories/types';
import type {
  Account,
  AuditEventType,
  AuditLogEntry,
  Board,
  BoardDocument,
  BoardId,
  CalendarEvent,
  Instant,
  Project,
  ProjectId,
  ScheduledBlock,
  Task,
  TaskAction,
  TaskId,
  TimeZoneId,
} from '@/types';

import { diffMs } from '@/utils/time';

export const SOFT_DELETE_DAYS = 30;

export type PlanBlockResult =
  | { status: 'saved'; block: ScheduledBlock }
  | { status: 'needsConfirmation'; conflicts: Conflict[]; overEstimate: number };

export interface ServiceDeps {
  uow: UnitOfWork;
  clock: Clock;
  ids: IdGenerator;
  /** Browser time zone used when the guest account is first created. */
  defaultTimeZone: TimeZoneId;
}

export interface TaskWithProject extends Task {
  project_name: string | null;
}

export interface ProjectWithProgress extends Project {
  progress: ProjectProgress;
}

export interface BoardWithProject extends Board {
  project_name: string | null;
}

export interface ExportBundle {
  schema_version: 1;
  exported_at: Instant;
  account: Account;
  projects: Project[];
  tasks: Task[];
  events: CalendarEvent[];
  blocks: ScheduledBlock[];
  boards: Board[];
  boardDocuments: BoardDocument[];
  audit: AuditLogEntry[];
}

function assertVersion<T extends { version: number }>(entity: T | undefined, version: number, label: string): T {
  if (!entity) throw new DomainError('NOT_FOUND', `${label} not found.`);
  if (entity.version !== version)
    throw new DomainError('VERSION_CONFLICT', `This ${label.toLowerCase()} changed elsewhere. Reload and try again.`);
  return entity;
}

export function createServices({ uow, clock, ids, defaultTimeZone }: ServiceDeps) {
  const audit = (
    repos: Repositories,
    accountId: string,
    event_type: AuditEventType,
    target_type: AuditLogEntry['target_type'],
    target_id: string,
    before: Record<string, unknown> | null,
    after: Record<string, unknown> | null,
    now: Instant,
  ) =>
    repos.audit.append({
      id: ids.newId(),
      event_type,
      actor_account_id: accountId,
      target_type,
      target_id,
      before,
      after,
      occurred_at: now,
    });

  async function account(repos: Repositories): Promise<Account> {
    const [existing] = await repos.accounts.list();
    if (existing) return existing;
    const now = clock.now();
    const created: Account = {
      id: ids.newId(),
      display_name: 'Guest',
      timezone: defaultTimeZone,
      week_starts_on: 1,
      locale: 'en',
      version: 1,
      created_at: now,
      updated_at: now,
    };
    await repos.accounts.put(created);
    return created;
  }

  /** Boards (and later events) can only join a project that exists and isn't archived. */
  async function assertProjectOpen(repos: Repositories, projectId: ProjectId): Promise<void> {
    const p = await repos.projects.get(projectId);
    if (!p || p.deleted_at) throw new DomainError('NOT_FOUND', 'Project not found.');
    if (p.archived_at) throw new DomainError('VALIDATION_FAILED', 'This project is archived. Unarchive it to add boards.', { project_id: 'This project is archived.' });
  }

  /** Permanently drop soft-deleted rows older than the retention window. */
  async function purgeExpired(repos: Repositories, now: Instant): Promise<void> {
    const cutoff = Date.parse(now) - SOFT_DELETE_DAYS * 86_400_000;
    for (const repo of [repos.tasks, repos.projects] as const) {
      for (const row of await repo.list()) {
        if (row.deleted_at && Date.parse(row.deleted_at) < cutoff) await repo.delete(row.id);
      }
    }
    for (const b of await repos.boards.list()) {
      if (b.deleted_at && Date.parse(b.deleted_at) < cutoff) {
        await repos.boards.delete(b.id);
        await repos.boardDocuments.delete(b.id);
      }
    }
  }

  return {
    // ---- account -------------------------------------------------------------
    getAccount: () =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        await purgeExpired(repos, clock.now());
        return acc;
      }),

    updateAccount: (version: number, patch: Partial<Pick<Account, 'display_name' | 'timezone' | 'week_starts_on'>>) =>
      uow.run(async (repos) => {
        const acc = assertVersion(await account(repos), version, 'Account');
        const name = patch.display_name?.trim();
        if (name !== undefined && !name) throw new DomainError('VALIDATION_FAILED', 'Name is required.', { display_name: 'Name is required.' });
        const now = clock.now();
        const next: Account = {
          ...acc,
          ...patch,
          ...(name !== undefined ? { display_name: name } : {}),
          version: acc.version + 1,
          updated_at: now,
        };
        await repos.accounts.put(next);
        await audit(repos, acc.id, 'account.settings_changed', 'account', acc.id, { ...acc }, { ...next }, now);
        return next;
      }),

    // ---- projects ------------------------------------------------------------
    listProjects: (opts: { includeArchived?: boolean } = {}) =>
      uow.run(async (repos): Promise<ProjectWithProgress[]> => {
        const [projects, tasks] = await Promise.all([repos.projects.list(), repos.tasks.list()]);
        return projects
          .filter((p) => !p.deleted_at && (opts.includeArchived || !p.archived_at))
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
          .map((p) => ({ ...p, progress: projectProgress(p.id, tasks) }));
      }),

    getProject: (id: ProjectId) =>
      uow.run(async (repos): Promise<ProjectWithProgress | null> => {
        const p = await repos.projects.get(id);
        if (!p || p.deleted_at) return null;
        return { ...p, progress: projectProgress(p.id, await repos.tasks.list()) };
      }),

    createProject: (input: ProjectInput) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const now = clock.now();
        const p = createProject(input, { id: ids.newId(), accountId: acc.id, now });
        await repos.projects.put(p);
        await audit(repos, acc.id, 'project.created', 'project', p.id, null, { name: p.name, status: p.status }, now);
        return p;
      }),

    updateProject: (id: ProjectId, version: number, patch: Partial<ProjectInput>) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const p = assertVersion(await repos.projects.get(id), version, 'Project');
        const now = clock.now();
        const next = editProject(p, patch, now);
        await repos.projects.put(next);
        await audit(repos, acc.id, 'project.updated', 'project', id, { status: p.status }, { status: next.status }, now);
        return next;
      }),

    setProjectArchived: (id: ProjectId, version: number, archived: boolean) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const p = assertVersion(await repos.projects.get(id), version, 'Project');
        const now = clock.now();
        const next: Project = { ...p, archived_at: archived ? now : null, version: p.version + 1, updated_at: now };
        await repos.projects.put(next);
        await audit(repos, acc.id, 'project.archived', 'project', id, { archived_at: p.archived_at }, { archived_at: next.archived_at }, now);
        return next;
      }),

    /** Soft-deletes the project; its tasks stay, detached from the project. */
    deleteProject: (id: ProjectId, version: number) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const p = assertVersion(await repos.projects.get(id), version, 'Project');
        const now = clock.now();
        await repos.projects.put({ ...p, deleted_at: now, version: p.version + 1, updated_at: now });
        for (const t of await repos.tasks.list()) {
          if (t.project_id === id) await repos.tasks.put({ ...t, project_id: null, version: t.version + 1, updated_at: now });
        }
        for (const b of await repos.boards.list()) {
          if (b.project_id === id) await repos.boards.put({ ...b, project_id: null, version: b.version + 1 });
        }
        await audit(repos, acc.id, 'project.deleted', 'project', id, null, { deleted_at: now }, now);
      }),

    // ---- workshop boards -----------------------------------------------------
    /** Board metadata for the Workshop list (never the content). Newest edit first. */
    listBoards: (opts: { includeDeleted?: boolean } = {}) =>
      uow.run(async (repos): Promise<BoardWithProject[]> => {
        const [boards, projects] = await Promise.all([repos.boards.list(), repos.projects.list()]);
        const names = new Map(projects.filter((p) => !p.deleted_at).map((p) => [p.id, p.name]));
        return boards
          .filter((b) => opts.includeDeleted || !b.deleted_at)
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
          .map((b) => ({ ...b, project_name: b.project_id ? (names.get(b.project_id) ?? null) : null }));
      }),

    getBoard: (id: BoardId) =>
      uow.run(async (repos): Promise<BoardWithProject | null> => {
        const b = await repos.boards.get(id);
        if (!b || b.deleted_at) return null;
        const p = b.project_id ? await repos.projects.get(b.project_id) : undefined;
        return { ...b, project_name: p && !p.deleted_at ? p.name : null };
      }),

    createBoard: (input: { title?: string; project_id?: ProjectId | null } = {}) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const now = clock.now();
        if (input.project_id) await assertProjectOpen(repos, input.project_id);
        const { board, document } = createBoard(input, { id: ids.newId(), accountId: acc.id, now });
        await repos.boards.put(board);
        await repos.boardDocuments.put(document);
        await audit(repos, acc.id, 'board.created', 'board', board.id, null, { title: board.title, project_id: board.project_id }, now);
        return board;
      }),

    renameBoard: (id: BoardId, version: number, title: string) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const b = assertVersion(await repos.boards.get(id), version, 'Board');
        const now = clock.now();
        const next = renameBoard(b, title, now);
        await repos.boards.put(next);
        await audit(repos, acc.id, 'board.renamed', 'board', id, { title: b.title }, { title: next.title }, now);
        return next;
      }),

    duplicateBoard: (id: BoardId) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const b = await repos.boards.get(id);
        if (!b || b.deleted_at) throw new DomainError('NOT_FOUND', 'Board not found.');
        const now = clock.now();
        const { board, document } = duplicateBoard(b, await repos.boardDocuments.get(id), { id: ids.newId(), accountId: acc.id, now });
        await repos.boards.put(board);
        await repos.boardDocuments.put(document);
        await audit(repos, acc.id, 'board.duplicated', 'board', board.id, { source_id: id }, { title: board.title }, now);
        return board;
      }),

    moveBoardToProject: (id: BoardId, version: number, projectId: ProjectId | null) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const b = assertVersion(await repos.boards.get(id), version, 'Board');
        if (projectId) await assertProjectOpen(repos, projectId);
        const now = clock.now();
        const next = moveBoard(b, projectId, now);
        await repos.boards.put(next);
        await audit(repos, acc.id, 'board.moved', 'board', id, { project_id: b.project_id }, { project_id: projectId }, now);
        return next;
      }),

    /** Records that the user opened the board (for "Last opened" sorting). Not an edit, no audit. */
    markBoardOpened: (id: BoardId) =>
      uow.run(async (repos) => {
        const b = await repos.boards.get(id);
        if (!b || b.deleted_at) return null;
        const next = markOpened(b, clock.now());
        await repos.boards.put(next);
        return next;
      }),

    deleteBoard: (id: BoardId, version: number) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const b = assertVersion(await repos.boards.get(id), version, 'Board');
        const now = clock.now();
        const next: Board = { ...b, deleted_at: now, version: b.version + 1 };
        await repos.boards.put(next);
        await audit(repos, acc.id, 'board.deleted', 'board', id, null, { deleted_at: now }, now);
        return next;
      }),

    restoreBoard: (id: BoardId, version: number) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const b = assertVersion(await repos.boards.get(id), version, 'Board');
        const now = clock.now();
        // The project may have been deleted meanwhile; the board comes back without it.
        const p = b.project_id ? await repos.projects.get(b.project_id) : undefined;
        const next: Board = { ...b, deleted_at: null, project_id: p && !p.deleted_at ? b.project_id : null, version: b.version + 1 };
        await repos.boards.put(next);
        await audit(repos, acc.id, 'board.restored', 'board', id, { deleted_at: b.deleted_at }, null, now);
        return next;
      }),

    // ---- tasks ---------------------------------------------------------------
    listTasks: (opts: { includeDeleted?: boolean } = {}) =>
      uow.run(async (repos): Promise<TaskWithProject[]> => {
        const [tasks, projects] = await Promise.all([repos.tasks.list(), repos.projects.list()]);
        const names = new Map(projects.filter((p) => !p.deleted_at).map((p) => [p.id, p.name]));
        return tasks
          .filter((t) => opts.includeDeleted || !t.deleted_at)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((t) => ({ ...t, project_name: t.project_id ? (names.get(t.project_id) ?? null) : null }));
      }),

    createTask: (input: TaskInput) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const now = clock.now();
        const t = createTask(input, { id: ids.newId(), accountId: acc.id, now });
        await repos.tasks.put(t);
        await audit(repos, acc.id, 'task.created', 'task', t.id, null, { title: t.title, quadrant: t.quadrant }, now);
        return t;
      }),

    updateTask: (id: TaskId, version: number, patch: TaskPatch) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const t = assertVersion(await repos.tasks.get(id), version, 'Task');
        const now = clock.now();
        const next = editTask(t, patch, now);
        await repos.tasks.put(next);
        if (next.quadrant !== t.quadrant)
          await audit(repos, acc.id, 'task.quadrant_changed', 'task', id, { quadrant: t.quadrant }, { quadrant: next.quadrant }, now);
        await audit(repos, acc.id, 'task.updated', 'task', id, null, { ...patch }, now);
        return next;
      }),

    changeStatus: (
      id: TaskId,
      version: number,
      action: TaskAction,
      fromRecommendation?: { ranking: RankingResult },
    ) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const t = assertVersion(await repos.tasks.get(id), version, 'Task');
        const now = clock.now();
        const { task, change } = applyAction(t, action, { now, accountId: acc.id, changeId: ids.newId() });
        await repos.tasks.put(task);
        await repos.statusChanges.append(change);
        await audit(repos, acc.id, 'task.status_changed', 'task', id, { status: t.status }, { status: task.status, action }, now);
        // Snapshot the recommendation only when the user acts on it (R-18 / A9).
        if (fromRecommendation && (action === 'start' || action === 'complete')) {
          const { ranking } = fromRecommendation;
          const acted = ranking.ranked.find((r) => r.task_id === id);
          if (acted) {
            const top = ranking.ranked.filter((r) => r.rank <= 5 || r.task_id === id);
            await repos.snapshots.append({
              id: ids.newId(),
              account_id: acc.id,
              calculated_at: ranking.calculated_at,
              algorithm_version: ranking.algorithm_version,
              acted_task_id: id,
              acted_action: action,
              acted_rank: acted.rank,
              top: top.map((r) => ({ task_id: r.task_id, rank: r.rank, score: r.score })),
            });
            await audit(repos, acc.id, 'recommendation.acted', 'recommendation', id, null, { action, rank: acted.rank }, now);
          }
        }
        return task;
      }),

    reviewValue: (id: TaskId, version: number, score: number | null) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const t = assertVersion(await repos.tasks.get(id), version, 'Task');
        const now = clock.now();
        const next = reviewValue(t, score, now);
        await repos.tasks.put(next);
        await audit(repos, acc.id, 'task.value_reviewed', 'task', id, { realized_value_score: t.realized_value_score }, { realized_value_score: score }, now);
        return next;
      }),

    deleteTask: (id: TaskId, version: number) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const t = assertVersion(await repos.tasks.get(id), version, 'Task');
        const now = clock.now();
        const next = { ...t, deleted_at: now, version: t.version + 1, updated_at: now };
        await repos.tasks.put(next);
        await audit(repos, acc.id, 'task.deleted', 'task', id, null, { deleted_at: now }, now);
        return next;
      }),

    restoreTask: (id: TaskId, version: number) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const t = assertVersion(await repos.tasks.get(id), version, 'Task');
        const now = clock.now();
        const next = { ...t, deleted_at: null, version: t.version + 1, updated_at: now };
        await repos.tasks.put(next);
        await audit(repos, acc.id, 'task.restored', 'task', id, { deleted_at: t.deleted_at }, null, now);
        return next;
      }),

    // ---- recommendations -----------------------------------------------------
    getRanking: () =>
      uow.run(async (repos) => rankTasks({ tasks: await repos.tasks.list(), calculatedAt: clock.now() })),

    // ---- schedule ------------------------------------------------------------
    /** Events, planned blocks and tasks for [start, end). Blocks of deleted tasks are hidden (R-28). */
    getSchedule: (start: Instant, end: Instant) =>
      uow.run(async (repos) => {
        const [events, blocks, tasks] = await Promise.all([repos.events.list(), repos.blocks.list(), repos.tasks.list()]);
        const live = new Map(tasks.filter((t) => !t.deleted_at).map((t) => [t.id, t]));
        const inRange = (x: { starts_at: Instant; ends_at: Instant }) => overlaps(x, { starts_at: start, ends_at: end });
        const openTasks = [...live.values()].filter(isSchedulable);
        return {
          events: events.filter((e) => !e.deleted_at && inRange(e)),
          blocks: blocks.filter((b) => b.status === 'planned' && live.has(b.task_id) && inRange(b)),
          tasks: Object.fromEntries(live),
          /** Open tasks that still have unscheduled minutes (or no estimate yet). */
          unscheduled: openTasks
            .map((t) => ({ task: t, summary: scheduleSummary(t, blocks) }))
            .filter(({ summary }) => summary.unscheduled === null || summary.unscheduled > 0),
        };
      }),

    createEvent: (input: CalendarEventInput) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const now = clock.now();
        const ev = createCalendarEvent(input, { id: ids.newId(), accountId: acc.id, now });
        await repos.events.put(ev);
        await audit(repos, acc.id, 'calendar_event.created', 'calendar_event', ev.id, null, { title: ev.title }, now);
        return ev;
      }),

    deleteEvent: (id: string, version: number) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const ev = assertVersion(await repos.events.get(id), version, 'Event');
        const now = clock.now();
        await repos.events.put({ ...ev, deleted_at: now, version: ev.version + 1, updated_at: now });
        await audit(repos, acc.id, 'calendar_event.deleted', 'calendar_event', id, null, { deleted_at: now }, now);
      }),

    /**
     * Plans (or moves) a block. Conflicts or going over the estimate are returned as
     * `needsConfirmation` unless `confirmed` — nothing is silently overwritten (spec §5.4).
     */
    planBlock: (input: { task_id: string; starts_at: Instant; ends_at: Instant; block?: { id: string; version: number }; confirmed?: boolean }) =>
      uow.run(async (repos): Promise<PlanBlockResult> => {
        const acc = await account(repos);
        const now = clock.now();
        const [task, events, blocks, tasks] = await Promise.all([
          repos.tasks.get(input.task_id),
          repos.events.list(),
          repos.blocks.list(),
          repos.tasks.list(),
        ]);
        if (!task) throw new DomainError('NOT_FOUND', 'Task not found.');
        const existing = input.block ? assertVersion(await repos.blocks.get(input.block.id), input.block.version, 'Block') : undefined;
        checkBlockTimes(task, input.starts_at, input.ends_at, now, !existing);
        const interval = { starts_at: input.starts_at, ends_at: input.ends_at };
        const conflicts = findConflicts(interval, events, blocks, new Map(tasks.map((t) => [t.id, t])), existing?.id);
        const summary = scheduleSummary(task, blocks, existing?.id);
        const minutes = Math.round(diffMs(input.ends_at, input.starts_at) / 60_000);
        const overEstimate = summary.estimate !== null && summary.scheduled + minutes > summary.estimate ? summary.scheduled + minutes - summary.estimate : 0;
        if ((conflicts.length || overEstimate) && !input.confirmed) return { status: 'needsConfirmation', conflicts, overEstimate };

        if (existing) {
          const next: ScheduledBlock = { ...existing, ...interval, version: existing.version + 1, updated_at: now };
          await repos.blocks.put(next);
          await audit(repos, acc.id, 'scheduled_block.rescheduled', 'scheduled_block', next.id, { starts_at: existing.starts_at, ends_at: existing.ends_at }, { ...interval, created_with_conflict: conflicts.length > 0 }, now);
          return { status: 'saved', block: next };
        }
        const block: ScheduledBlock = {
          id: ids.newId(),
          task_id: task.id,
          scheduled_for_account_id: acc.id,
          ...interval,
          status: 'planned',
          created_with_conflict: conflicts.length > 0,
          version: 1,
          created_by: acc.id,
          created_at: now,
          updated_at: now,
        };
        await repos.blocks.put(block);
        await audit(repos, acc.id, 'scheduled_block.created', 'scheduled_block', block.id, null, { task_id: task.id, ...interval, created_with_conflict: block.created_with_conflict }, now);
        return { status: 'saved', block };
      }),

    cancelBlocks: (refs: ReadonlyArray<{ id: string; version: number }>) =>
      uow.run(async (repos) => {
        const acc = await account(repos);
        const now = clock.now();
        for (const ref of refs) {
          const b = assertVersion(await repos.blocks.get(ref.id), ref.version, 'Block');
          await repos.blocks.put({ ...b, status: 'cancelled', version: b.version + 1, updated_at: now });
          await audit(repos, acc.id, 'scheduled_block.cancelled', 'scheduled_block', b.id, { status: 'planned' }, { status: 'cancelled' }, now);
        }
      }),

    /** Future planned blocks of a task — offered for cancellation after complete/cancel. */
    futureBlocksOf: (taskId: string) => uow.run(async (repos) => futureBlocks(taskId, await repos.blocks.list(), clock.now())),

    // ---- analytics -----------------------------------------------------------
    getAnalytics: (windowDays = 30) =>
      uow.run(async (repos) => summarize({ tasks: await repos.tasks.list(), audit: await repos.audit.list(), now: clock.now(), windowDays })),

    // ---- data ----------------------------------------------------------------
    exportData: () =>
      uow.run(async (repos): Promise<ExportBundle> => ({
        schema_version: 1,
        exported_at: clock.now(),
        account: await account(repos),
        projects: await repos.projects.list(),
        tasks: await repos.tasks.list(),
        events: await repos.events.list(),
        blocks: await repos.blocks.list(),
        boards: await repos.boards.list(),
        boardDocuments: await repos.boardDocuments.list(),
        audit: await repos.audit.list(),
      })),

    clearAll: () => uow.wipe(),
  };
}

export type Services = ReturnType<typeof createServices>;
