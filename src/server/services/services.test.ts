import { describe, expect, it } from 'vitest';
import { DomainError } from '@/server/domain/errors';
import { createMemoryUnitOfWork } from '@/server/repositories/memory';
import { addMinutes } from '@/utils/time';
import { createServices } from '.';

function setup() {
  let now = '2026-11-28T00:00:00.000Z';
  let n = 0;
  const uow = createMemoryUnitOfWork();
  const s = createServices({
    uow,
    clock: { now: () => now },
    ids: { newId: () => `id-${String(++n).padStart(4, '0')}` },
    defaultTimeZone: 'Asia/Taipei',
  });
  return { s, uow, tick: (min: number) => (now = addMinutes(now, min)) };
}

describe('services', () => {
  it('creates the guest account lazily, once', async () => {
    const { s } = setup();
    const a = await s.getAccount();
    expect(a).toMatchObject({ display_name: 'Guest', timezone: 'Asia/Taipei', week_starts_on: 1 });
    expect((await s.getAccount()).id).toBe(a.id);
  });

  it('runs a task through status changes with audit and status history', async () => {
    const { s, uow } = setup();
    const t = await s.createTask({ title: 'Ship', quadrant: 'important_urgent', estimated_duration_minutes: 30 });
    const started = await s.changeStatus(t.id, t.version, 'start');
    expect(started.status).toBe('in_progress');
    const events = await uow.run(async (r) => (await r.audit.list()).map((e) => e.event_type));
    expect(events).toEqual(['task.created', 'task.status_changed']);
    expect(await uow.run((r) => r.statusChanges.list())).toHaveLength(1);
  });

  it('rejects stale versions', async () => {
    const { s } = setup();
    const t = await s.createTask({ title: 'A', quadrant: 'important_urgent' });
    await s.updateTask(t.id, t.version, { title: 'B' });
    await expect(s.updateTask(t.id, t.version, { title: 'C' })).rejects.toMatchObject({ code: 'VERSION_CONFLICT' });
  });

  it('rolls back the whole unit of work on failure', async () => {
    const { s } = setup();
    const t = await s.createTask({ title: 'A', quadrant: 'important_urgent' });
    await expect(s.changeStatus(t.id, t.version, 'pause')).rejects.toBeInstanceOf(DomainError);
    const [after] = await s.listTasks();
    expect(after).toMatchObject({ status: 'not_started', version: 1 });
  });

  it('snapshots a recommendation only when acted on from the recommendation', async () => {
    const { s, uow } = setup();
    const a = await s.createTask({ title: 'A', quadrant: 'important_urgent', estimated_duration_minutes: 10 });
    const ranking = await s.getRanking();
    expect(ranking.ranked[0]?.task_id).toBe(a.id);
    await s.changeStatus(a.id, a.version, 'start', { ranking });
    const snaps = await uow.run((r) => r.snapshots.list());
    expect(snaps).toMatchObject([{ acted_task_id: a.id, acted_action: 'start', acted_rank: 1 }]);
  });

  it('tracks project progress and detaches tasks when a project is deleted', async () => {
    const { s } = setup();
    const p = await s.createProject({ name: 'Launch' });
    const t1 = await s.createTask({ title: 'A', quadrant: 'important_urgent', project_id: p.id });
    await s.createTask({ title: 'B', quadrant: 'important_urgent', project_id: p.id });
    await s.changeStatus(t1.id, t1.version, 'complete');
    const [withProgress] = await s.listProjects();
    expect(withProgress?.progress).toEqual({ total: 2, completed: 1, ratio: 0.5 });
    expect((await s.listTasks()).every((t) => t.project_name === 'Launch')).toBe(true);
    await s.deleteProject(p.id, p.version);
    expect(await s.listProjects()).toEqual([]);
    expect((await s.listTasks()).every((t) => t.project_id === null)).toBe(true);
  });

  it('purges soft-deleted tasks after 30 days', async () => {
    const { s, tick } = setup();
    const t = await s.createTask({ title: 'A', quadrant: 'important_urgent' });
    await s.deleteTask(t.id, t.version);
    expect(await s.listTasks({ includeDeleted: true })).toHaveLength(1);
    tick(31 * 24 * 60);
    await s.getAccount();
    expect(await s.listTasks({ includeDeleted: true })).toHaveLength(0);
  });
});
