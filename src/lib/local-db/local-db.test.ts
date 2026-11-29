import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createServices } from '@/server/services';
import { createLocalUnitOfWork } from '.';

describe('local-db unit of work', () => {
  it('persists through IndexedDB and rolls back failed transactions', async () => {
    let n = 0;
    const s = createServices({
      uow: createLocalUnitOfWork(`test-${Math.random()}`),
      clock: { now: () => '2026-11-28T00:00:00.000Z' },
      ids: { newId: () => `id-${++n}` },
      defaultTimeZone: 'UTC',
    });
    const t = await s.createTask({ title: 'A', quadrant: 'important_urgent', estimated_duration_minutes: 15 });
    await expect(s.changeStatus(t.id, t.version, 'resume')).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
    const [stored] = await s.listTasks();
    expect(stored).toMatchObject({ id: t.id, status: 'not_started', version: 1 });
    expect((await s.getRanking()).ranked.map((r) => r.task_id)).toEqual([t.id]);
    await s.clearAll();
    expect(await s.listTasks()).toEqual([]);
  });
});
