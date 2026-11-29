import { describe, expect, it } from 'vitest';
import { DomainError } from './errors';
import { allowedActions, applyAction, createTask, editTask, reviewValue } from './task';

const T0 = '2026-11-28T00:00:00.000Z';
const T1 = '2026-11-28T01:00:00.000Z';
const T2 = '2026-11-28T02:00:00.000Z';
const ctx = (now: string, n = 1) => ({ now, accountId: 'acc', changeId: `c${n}` });

const make = () => createTask({ title: '  Write spec  ', quadrant: 'important_not_urgent' }, { id: 't1', accountId: 'acc', now: T0 });

describe('createTask / editTask', () => {
  it('creates a not-started task with version 1', () => {
    expect(make()).toMatchObject({ title: 'Write spec', status: 'not_started', version: 1, started_at: null });
  });

  it('rejects invalid input with field errors', () => {
    const bad = () =>
      createTask(
        { title: ' ', quadrant: 'important_urgent', estimated_duration_minutes: 0, expected_value_score: 6, available_from: T1, due_at: T0 },
        { id: 'x', accountId: 'acc', now: T0 },
      );
    try {
      bad();
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(DomainError);
      expect(Object.keys((e as DomainError).fields).sort()).toEqual(
        ['due_at', 'estimated_duration_minutes', 'expected_value_score', 'title'].sort(),
      );
    }
  });

  it('bumps the version on edit and clears all-day when due date is removed', () => {
    const t = editTask({ ...make(), due_at: T1, due_is_all_day: true }, { due_at: null }, T1);
    expect(t).toMatchObject({ version: 2, due_is_all_day: false, updated_at: T1 });
  });
});

describe('state machine', () => {
  it('exposes actions from the transition matrix', () => {
    const t = make();
    expect(allowedActions(t)).toEqual(['start', 'complete', 'cancel']);
    expect(allowedActions({ ...t, status: 'completed' })).toEqual(['reopen']);
    expect(allowedActions({ ...t, deleted_at: T0 })).toEqual([]);
  });

  it('start → pause → resume → complete tracks timings', () => {
    let t = applyAction(make(), 'start', ctx(T0)).task;
    expect(t.started_at).toBe(T0);
    t = applyAction(t, 'pause', ctx(T0)).task;
    t = applyAction(t, 'resume', ctx(T1)).task;
    expect(t).toMatchObject({ status: 'in_progress', pause_count: 1, paused_total_ms: 3_600_000, paused_since: null });
    t = applyAction(t, 'complete', ctx(T2)).task;
    expect(t).toMatchObject({ status: 'completed', completed_at: T2, started_at: T0 });
  });

  it('allows not_started → completed without a start time, and reopen sets it (A1)', () => {
    const done = applyAction(make(), 'complete', ctx(T0));
    expect(done.task.started_at).toBeNull();
    expect(done.change).toMatchObject({ from: 'not_started', to: 'completed', action: 'complete' });
    const reopened = applyAction(done.task, 'reopen', ctx(T1)).task;
    expect(reopened).toMatchObject({ status: 'in_progress', started_at: T1, completed_at: null, reopen_count: 1 });
  });

  it('restores cancelled tasks to paused when they had been started (A3)', () => {
    const started = applyAction(make(), 'start', ctx(T0)).task;
    const cancelled = applyAction(started, 'cancel', ctx(T1)).task;
    const restored = applyAction(cancelled, 'restore', ctx(T2)).task;
    expect(restored).toMatchObject({ status: 'paused', paused_since: T2, pause_count: 1 });
    const fresh = applyAction(applyAction(make(), 'cancel', ctx(T0)).task, 'restore', ctx(T1)).task;
    expect(fresh.status).toBe('not_started');
  });

  it('rejects invalid transitions', () => {
    expect(() => applyAction(make(), 'pause', ctx(T0))).toThrow(DomainError);
  });

  it('reviews value only on completed tasks', () => {
    expect(() => reviewValue(make(), 4, T0)).toThrow(DomainError);
    const done = applyAction(make(), 'complete', ctx(T0)).task;
    expect(reviewValue(done, 4, T1)).toMatchObject({ realized_value_score: 4, value_reviewed_at: T1 });
  });
});
