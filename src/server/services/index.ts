/**
 * Use cases. Every write bumps `version` (optimistic lock) and appends its audit entry
 * in the same unit of work. Runs in the browser today (IndexedDB) and in API routes
 * once Supabase lands — it never touches storage directly.
 */
import { rankTasks, type RankingResult } from '@/server/algorithms/priority';
import { DomainError } from '@/server/domain/errors';
import { createProject, editProject, projectProgress, type ProjectInput, type ProjectProgress } from '@/server/domain/project';
import { applyAction, createTask, editTask, reviewValue, type TaskInput, type TaskPatch } from '@/server/domain/task';
import type { Clock, IdGenerator, Repositories, UnitOfWork } from '@/server/repositories/types';
import type {
  Account,
  AuditEventType,
  AuditLogEntry,
  Instant,
  Project,
  ProjectId,
  Task,
  TaskAction,
  TaskId,
  TimeZoneId,
} from '@/types';

export const SOFT_DELETE_DAYS = 30;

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

export interface ExportBundle {
  schema_version: 1;
  exported_at: Instant;
  account: Account;
  projects: Project[];
  tasks: Task[];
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

  /** Permanently drop soft-deleted rows older than the retention window. */
  async function purgeExpired(repos: Repositories, now: Instant): Promise<void> {
    const cutoff = Date.parse(now) - SOFT_DELETE_DAYS * 86_400_000;
    for (const repo of [repos.tasks, repos.projects] as const) {
      for (const row of await repo.list()) {
        if (row.deleted_at && Date.parse(row.deleted_at) < cutoff) await repo.delete(row.id);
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
        await audit(repos, acc.id, 'project.deleted', 'project', id, null, { deleted_at: now }, now);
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

    // ---- data ----------------------------------------------------------------
    exportData: () =>
      uow.run(async (repos): Promise<ExportBundle> => ({
        schema_version: 1,
        exported_at: clock.now(),
        account: await account(repos),
        projects: await repos.projects.list(),
        tasks: await repos.tasks.list(),
        audit: await repos.audit.list(),
      })),

    clearAll: () => uow.wipe(),
  };
}

export type Services = ReturnType<typeof createServices>;
