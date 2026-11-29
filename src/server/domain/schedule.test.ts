import { describe, expect, it } from 'vitest';
import type { ScheduledBlock } from '@/types';
import { addMinutes } from '@/utils/time';
import { DomainError } from './errors';
import { checkBlockTimes, createCalendarEvent, findConflicts, futureBlocks, scheduleSummary } from './schedule';
import { applyAction, createTask } from './task';

const NOW = '2026-11-28T10:00:00.000Z';
const at = (min: number) => addMinutes(NOW, min);
const task = createTask({ title: 'Write', quadrant: 'important_urgent', estimated_duration_minutes: 90 }, { id: 't', accountId: 'a', now: NOW });

function block(id: string, from: number, to: number, over: Partial<ScheduledBlock> = {}): ScheduledBlock {
  return {
    id,
    task_id: 't',
    scheduled_for_account_id: 'a',
    starts_at: at(from),
    ends_at: at(to),
    status: 'planned',
    created_with_conflict: false,
    version: 1,
    created_by: 'a',
    created_at: NOW,
    updated_at: NOW,
    ...over,
  };
}

describe('schedule rules', () => {
  it('rejects events and blocks whose end is not after start', () => {
    expect(() => createCalendarEvent({ title: 'X', starts_at: at(60), ends_at: at(60) }, { id: 'e', accountId: 'a', now: NOW })).toThrow(DomainError);
    expect(() => checkBlockTimes(task, at(60), at(30), NOW, true)).toThrow(DomainError);
  });

  it('blocks that already ended cannot be created, but in-progress ones can (R-31)', () => {
    expect(() => checkBlockTimes(task, at(-60), at(0), NOW, true)).toThrowError(expect.objectContaining({ code: 'BLOCK_IN_PAST' }));
    expect(() => checkBlockTimes(task, at(-30), at(30), NOW, true)).not.toThrow();
    expect(() => checkBlockTimes(task, at(-60), at(-30), NOW, false)).not.toThrow();
  });

  it('only open tasks can be scheduled', () => {
    const done = applyAction(task, 'complete', { now: NOW, accountId: 'a', changeId: 'c' }).task;
    expect(() => checkBlockTimes(done, at(10), at(20), NOW, true)).toThrow(DomainError);
  });

  it('finds busy-event and block conflicts, ignoring free events, cancelled blocks and touching edges', () => {
    const ev = (id: string, from: number, to: number, is_busy = true) =>
      createCalendarEvent({ title: id, starts_at: at(from), ends_at: at(to), is_busy }, { id, accountId: 'a', now: NOW });
    const tasks = new Map([['t', task]]);
    const conflicts = findConflicts(
      { starts_at: at(60), ends_at: at(120) },
      [ev('meeting', 90, 150), ev('free', 60, 120, false), ev('before', 0, 60)],
      [block('b1', 100, 130), block('b2', 60, 120, { status: 'cancelled' })],
      tasks,
    );
    expect(conflicts.map((c) => c.id)).toEqual(['meeting', 'b1']);
  });

  it('summarises scheduled vs unscheduled minutes', () => {
    expect(scheduleSummary(task, [block('b1', 0, 30), block('b2', 60, 90), block('b3', 100, 200, { status: 'cancelled' })])).toEqual({
      estimate: 90,
      scheduled: 60,
      unscheduled: 30,
    });
    expect(scheduleSummary({ ...task, estimated_duration_minutes: null }, [])).toEqual({ estimate: null, scheduled: 0, unscheduled: null });
  });

  it('lists only not-yet-started planned blocks as future', () => {
    expect(futureBlocks('t', [block('past', -60, -30), block('now', -10, 20), block('soon', 30, 60)], NOW).map((b) => b.id)).toEqual(['soon']);
  });
});
