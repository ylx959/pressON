/** Project rules (spec §10.2). Guest MVP has no milestones, so progress = task completion. */
import type { AccountId, Instant, LocalDate, Project, ProjectId, ProjectStatus, Task } from '@/types';
import { PROJECT_STATUSES } from '@/types';
import { DomainError } from './errors';

export interface ProjectInput {
  name: string;
  description?: string;
  status?: ProjectStatus;
  starts_on?: LocalDate | null;
  target_ends_on?: LocalDate | null;
  expected_value_score?: number | null;
}

function validate(p: Project): void {
  const fields: Record<string, string> = {};
  if (!p.name.trim()) fields.name = 'Name is required.';
  else if (p.name.length > 120) fields.name = 'Keep the name under 120 characters.';
  if (!PROJECT_STATUSES.includes(p.status)) fields.status = 'Unknown status.';
  if (p.starts_on && p.target_ends_on && p.target_ends_on < p.starts_on)
    fields.target_ends_on = 'Target end must be on or after the start date.';
  const v = p.expected_value_score;
  if (v !== null && (!Number.isInteger(v) || v < 1 || v > 5)) fields.expected_value_score = 'Value is 1–5.';
  if (Object.keys(fields).length > 0) throw new DomainError('VALIDATION_FAILED', 'Project is invalid.', fields);
}

export function createProject(input: ProjectInput, ctx: { id: ProjectId; accountId: AccountId; now: Instant }): Project {
  const p: Project = {
    id: ctx.id,
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    status: input.status ?? 'active',
    starts_on: input.starts_on ?? null,
    target_ends_on: input.target_ends_on ?? null,
    completed_at: input.status === 'completed' ? ctx.now : null,
    expected_value_score: input.expected_value_score ?? null,
    created_by: ctx.accountId,
    version: 1,
    created_at: ctx.now,
    updated_at: ctx.now,
    archived_at: null,
    deleted_at: null,
  };
  validate(p);
  return p;
}

export function editProject(p: Project, patch: Partial<ProjectInput>, now: Instant): Project {
  if (p.deleted_at) throw new DomainError('NOT_FOUND', 'This project was deleted.');
  const next: Project = { ...p };
  if (patch.name !== undefined) next.name = patch.name.trim();
  if (patch.description !== undefined) next.description = patch.description.trim();
  if (patch.starts_on !== undefined) next.starts_on = patch.starts_on;
  if (patch.target_ends_on !== undefined) next.target_ends_on = patch.target_ends_on;
  if (patch.expected_value_score !== undefined) next.expected_value_score = patch.expected_value_score;
  if (patch.status !== undefined && patch.status !== p.status) {
    next.status = patch.status;
    next.completed_at = patch.status === 'completed' ? now : null;
  }
  validate(next);
  next.version = p.version + 1;
  next.updated_at = now;
  return next;
}

export interface ProjectProgress {
  total: number;
  completed: number;
  /** 0–1; 0 when the project has no live tasks. */
  ratio: number;
}

export function projectProgress(projectId: ProjectId, tasks: readonly Task[]): ProjectProgress {
  const live = tasks.filter((t) => t.project_id === projectId && !t.deleted_at && t.status !== 'cancelled');
  const completed = live.filter((t) => t.status === 'completed').length;
  return { total: live.length, completed, ratio: live.length ? completed / live.length : 0 };
}
