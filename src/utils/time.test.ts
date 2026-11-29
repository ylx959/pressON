import { describe, expect, it } from 'vitest';
import {
  addMinutes,
  allDayDueAt,
  compareInstant,
  diffMs,
  instantFromLocal,
  parseInstant,
  startOfLocalDay,
  toLocalParts,
  weekRange,
} from './time';

describe('time', () => {
  it('parses and normalises instants', () => {
    expect(parseInstant('2026-11-28T09:00:00+08:00')).toBe('2026-11-28T01:00:00.000Z');
    expect(parseInstant('2026-11-28T01:00:00Z')).toBe('2026-11-28T01:00:00.000Z');
    expect(parseInstant('abc')).toBeNull();
  });

  it('converts local wall time to instants, including DST edges', () => {
    expect(instantFromLocal('2026-11-28', '09:00', 'Asia/Taipei')).toBe('2026-11-28T01:00:00.000Z');
    // Spring-forward gap: 02:30 does not exist → 03:30 EDT.
    expect(instantFromLocal('2026-03-08', '02:30', 'America/New_York')).toBe('2026-03-08T07:30:00.000Z');
    // Fall-back overlap: 01:30 happens twice → earlier (EDT).
    expect(instantFromLocal('2026-11-01', '01:30', 'America/New_York')).toBe('2026-11-01T05:30:00.000Z');
  });

  it('reads local parts', () => {
    expect(toLocalParts('2026-11-28T16:30:00.000Z', 'Asia/Taipei')).toMatchObject({
      date: '2026-11-29',
      time: '00:30',
      weekday: 7,
    });
  });

  it('computes day boundaries and all-day due dates', () => {
    expect(startOfLocalDay('2026-11-28', 'Asia/Taipei')).toBe('2026-11-27T16:00:00.000Z');
    expect(allDayDueAt('2026-12-05', 'Asia/Taipei')).toBe('2026-12-05T16:00:00.000Z');
  });

  it('computes week ranges for Monday and Sunday starts', () => {
    const mon = weekRange('2026-11-28T01:00:00.000Z', 'Asia/Taipei', 1);
    expect(mon.start).toBe('2026-11-22T16:00:00.000Z');
    expect(mon.end).toBe('2026-11-29T16:00:00.000Z');
    expect(mon.days[0]).toBe('2026-11-23');
    expect(mon.days[6]).toBe('2026-11-29');
    const sun = weekRange('2026-11-28T01:00:00.000Z', 'Asia/Taipei', 7);
    expect(sun.start).toBe('2026-11-21T16:00:00.000Z');
    expect(sun.days[0]).toBe('2026-11-22');
    expect(sun.days[6]).toBe('2026-11-28');
  });

  it('does arithmetic', () => {
    expect(diffMs('2026-11-28T01:00:00.000Z', '2026-11-28T00:00:00.000Z')).toBe(3_600_000);
    expect(addMinutes('2026-11-28T00:00:00.000Z', 90)).toBe('2026-11-28T01:30:00.000Z');
    expect(compareInstant('2026-11-28T00:00:00.000Z', '2026-11-28T01:00:00.000Z')).toBe(-1);
  });
});
