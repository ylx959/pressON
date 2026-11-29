import { describe, expect, it } from 'vitest';
import { createMemoryUnitOfWork } from '@/server/repositories/memory';
import { createServices } from '@/server/services';
import { addMinutes } from '@/utils/time';
import { summarize } from '@/server/algorithms/analytics';

describe('analytics summary', () => {
  it('computes rates, cycle time, mix, escalations and value bias', async () => {
    let now = '2026-11-20T00:00:00.000Z';
    let n = 0;
    const s = createServices({
      uow: createMemoryUnitOfWork(),
      clock: { now: () => now },
      ids: { newId: () => `id-${++n}` },
      defaultTimeZone: 'UTC',
    });
    const mk = (quadrant: 'important_urgent' | 'important_not_urgent', expected: number | null = null) =>
      s.createTask({ title: 'x', quadrant, estimated_duration_minutes: 30, expected_value_score: expected });

    const a = await mk('important_urgent', 4);
    const started = await s.changeStatus(a.id, a.version, 'start');
    now = addMinutes(now, 120);
    const done = await s.changeStatus(started.id, started.version, 'complete');
    await s.reviewValue(done.id, done.version, 3);

    const b = await mk('important_not_urgent');
    await s.updateTask(b.id, b.version, { quadrant: 'important_urgent' });
    const c = await mk('important_not_urgent');
    await s.changeStatus(c.id, c.version, 'cancel');

    const tasks = await s.listTasks();
    const exported = await s.exportData();
    const r = summarize({ tasks, audit: exported.audit, now });
    expect(r).toMatchObject({
      completed: 1,
      cancelled: 1,
      completionRate: 0.5,
      medianCycleHours: 2,
      escalations: 1,
      valueReviewed: 1,
      valueBias: -1,
      enoughData: false,
    });
    expect(r.completedByQuadrant.important_urgent).toBe(1);
  });
});
