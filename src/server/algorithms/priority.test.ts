import { describe, expect, it } from 'vitest';
import type { Quadrant, Task } from '@/types';
import { addMinutes } from '@/utils/time';
import { rankTasks, round2 } from './priority';

const NOW = '2026-11-28T00:00:00.000Z';
const h = (hours: number) => addMinutes(NOW, hours * 60);

const Q: Record<string, Quadrant> = {
  q1: 'important_urgent',
  q2: 'important_not_urgent',
  q3: 'not_important_urgent',
  q4: 'not_important_not_urgent',
};

function task(id: string, q: keyof typeof Q, over: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    description: '',
    scope: 'individual',
    project_id: null,
    created_by: 'acc',
    status: 'not_started',
    status_before_cancel: null,
    quadrant: Q[q]!,
    available_from: null,
    due_at: null,
    due_is_all_day: false,
    started_at: null,
    completed_at: null,
    pause_count: 0,
    paused_total_ms: 0,
    paused_since: null,
    reopen_count: 0,
    estimated_duration_minutes: 30,
    expected_value_score: null,
    realized_value_score: null,
    value_reviewed_at: null,
    version: 1,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
    archived_at: null,
    deleted_at: null,
    ...over,
  };
}

const rank = (...tasks: Task[]) => rankTasks({ tasks, calculatedAt: NOW });
const top = (...tasks: Task[]) => rank(...tasks).ranked.map((r) => [r.task_id, r.score]);

describe('round2', () => {
  it.each([
    [1.005, 1.01],
    [2.675, 2.68],
    [0.125, 0.13],
    [29.387755, 29.39],
    [11.755102, 11.76],
    [0, 0],
  ])('round2(%s) = %s', (x, y) => expect(round2(x)).toBe(y));
});

describe('priority-v1 scores', () => {
  it.each([
    ['q1', null, 60],
    ['q2', null, 45],
    ['q3', null, 25],
    ['q4', null, 10],
    ['q2', 84, 55],
    ['q1', 168, 60],
    ['q1', 0, 100],
    ['q1', -48, 106],
    ['q1', -100, 112.5],
    ['q1', -300, 130],
    ['q3', 24, 36.76],
    ['q3', 0, 41],
    ['q3', -300, 53],
    ['q4', -300, 38],
  ] as const)('%s due %sh → %s', (q, due, score) => {
    expect(rank(task('a', q, { due_at: due === null ? null : h(due) })).ranked[0]?.score).toBe(score);
  });

  it('explains the components and importance factor', () => {
    const [r] = rank(task('a', 'q2', { due_at: h(24) })).ranked;
    expect(r).toMatchObject({
      score: 74.39,
      importance_factor: 1,
      components: { quadrant_base: 45, deadline_pressure: 29.39, overdue_pressure: 0, continuity_bonus: 0 },
      deadline: { kind: 'approaching', hours: 24 },
    });
    const [q4] = rank(task('b', 'q4', { due_at: h(-96) })).ranked;
    expect(q4).toMatchObject({
      score: 30.8,
      importance_factor: 0.4,
      components: { quadrant_base: 10, deadline_pressure: 16, overdue_pressure: 4.8 },
      deadline: { kind: 'overdue', hours: 96 },
    });
  });

  it('lets an approaching Q2 overtake an undated Q1 at the right boundary', () => {
    expect(top(task('q2', 'q2', { due_at: h(65) }), task('q1', 'q1'))).toEqual([
      ['q2', 60.04],
      ['q1', 60],
    ]);
    expect(top(task('q2', 'q2', { due_at: h(66) }), task('q1', 'q1'))).toEqual([
      ['q1', 60],
      ['q2', 59.74],
    ]);
  });

  it('never lets an overdue unimportant task reach an undated important one (R-10)', () => {
    expect(top(task('q4', 'q4', { due_at: h(-96) }), task('q1', 'q1'))[0]).toEqual(['q1', 60]);
    expect(top(task('q3', 'q3', { due_at: h(-300) }), task('q1', 'q1'))[0]).toEqual(['q1', 60]);
    expect(top(task('q4', 'q4', { due_at: h(-300) }), task('q2', 'q2'))[0]).toEqual(['q2', 45]);
  });

  it('adds the continuity bonus for in-progress tasks', () => {
    expect(rank(task('a', 'q4', { status: 'in_progress', started_at: NOW })).ranked[0]?.score).toBe(15);
  });
});

describe('tie-breaks', () => {
  it('earlier due first, null due last, null available_from first, then created_at, then id', () => {
    expect(top(task('late', 'q1', { due_at: h(-300) }), task('early', 'q1', { due_at: h(-400) }))[0]?.[0]).toBe('early');
    expect(top(task('nodue', 'q1'), task('due', 'q1', { due_at: h(200) }))[0]?.[0]).toBe('due');
    expect(top(task('af', 'q1', { available_from: h(-1) }), task('anull', 'q1'))[0]?.[0]).toBe('anull');
    expect(
      top(task('new', 'q1', { created_at: '2026-11-01T00:00:00.001Z' }), task('old', 'q1'))[0]?.[0],
    ).toBe('old');
    expect(top(task('x0b', 'q1'), task('x0a', 'q1'))[0]?.[0]).toBe('x0a');
  });

  it('is independent of input order', () => {
    const ts = [task('a', 'q1'), task('b', 'q2', { due_at: h(10) }), task('c', 'q3', { due_at: h(-5) }), task('d', 'q1')];
    expect(rank(...ts)).toEqual(rank(...[...ts].reverse()));
  });
});

describe('eligibility', () => {
  it('collects every reason', () => {
    const r = rank(
      task('p', 'q1', { status: 'paused' }),
      task('pm', 'q1', { status: 'paused', estimated_duration_minutes: null }),
      task('f', 'q1', { available_from: h(1) }),
      task('now', 'q1', { available_from: NOW }),
      task('c', 'q1', { status: 'completed' }),
      task('x', 'q1', { status: 'cancelled' }),
      task('ar', 'q1', { archived_at: NOW }),
      task('del', 'q1', { deleted_at: NOW }),
    );
    expect(Object.fromEntries(r.excluded.map((e) => [e.task_id, e.reasons]))).toEqual({
      p: ['paused'],
      pm: ['paused', 'missing_estimate'],
      f: ['not_yet_available'],
      c: ['completed'],
      x: ['cancelled'],
      ar: ['archived'],
      del: ['deleted'],
    });
    expect(r.ranked.map((x) => x.task_id)).toEqual(['now']);
  });

  it('only blocks on present, live, unfinished blockers (R-15)', () => {
    const blockers = [{ task_id: 'A', blocker_task_id: 'B' }];
    const run = (b: Task | null) =>
      rankTasks({ tasks: b ? [task('A', 'q1'), b] : [task('A', 'q1')], blockers, calculatedAt: NOW });
    expect(run(task('B', 'q2', { status: 'in_progress' })).excluded).toEqual([{ task_id: 'A', reasons: ['blocked'] }]);
    for (const b of [
      task('B', 'q2', { status: 'completed' }),
      task('B', 'q2', { status: 'cancelled' }),
      task('B', 'q2', { status: 'in_progress', deleted_at: NOW }),
      null,
    ]) {
      expect(run(b).ranked.map((x) => x.task_id)).toContain('A');
    }
  });
});
