/**
 * Time-zone math on top of Intl (no extra dependency). Everything is pure: the
 * current time is always passed in.
 */
import type { Instant, LocalDate, TimeZoneId } from '@/types';

const MS_MINUTE = 60_000;
const MS_HOUR = 3_600_000;
const MS_DAY = 86_400_000;

export function toInstant(ms: number): Instant {
  return new Date(ms).toISOString();
}

export function ms(instant: Instant): number {
  return Date.parse(instant);
}

export function parseInstant(value: string): Instant | null {
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : toInstant(t);
}

export function addMinutes(instant: Instant, minutes: number): Instant {
  return toInstant(ms(instant) + minutes * MS_MINUTE);
}

export function diffMs(a: Instant, b: Instant): number {
  return ms(a) - ms(b);
}

export function hoursBetween(later: Instant, earlier: Instant): number {
  return diffMs(later, earlier) / MS_HOUR;
}

export function compareInstant(a: Instant, b: Instant): -1 | 0 | 1 {
  const d = diffMs(a, b);
  return d < 0 ? -1 : d > 0 ? 1 : 0;
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: TimeZoneId): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    });
    formatters.set(tz, f);
  }
  return f;
}

const WEEKDAY: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export interface LocalParts {
  date: LocalDate;
  time: string; // HH:mm
  /** ISO weekday, Monday = 1 … Sunday = 7. */
  weekday: number;
  hour: number;
  minute: number;
}

export function toLocalParts(instant: Instant, tz: TimeZoneId): LocalParts {
  const p: Record<string, string> = {};
  for (const { type, value } of partsFormatter(tz).formatToParts(new Date(ms(instant)))) p[type] = value;
  const hour = Number(p.hour);
  const minute = Number(p.minute);
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    weekday: WEEKDAY[p.weekday ?? 'Mon'] ?? 1,
    hour,
    minute,
  };
}

/** Offset (local − UTC) in ms for the given instant in `tz`. */
function offsetAt(utcMs: number, tz: TimeZoneId): number {
  const p: Record<string, string> = {};
  for (const { type, value } of partsFormatter(tz).formatToParts(new Date(utcMs))) p[type] = value;
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/**
 * Local wall-clock time → instant. Gaps (DST spring-forward) shift forward by the gap;
 * overlaps (fall-back) resolve to the earlier instant — same as Temporal's 'compatible'.
 */
export function instantFromLocal(date: LocalDate, time: string, tz: TimeZoneId): Instant {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  const [h, mi] = time.split(':').map(Number) as [number, number];
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const before = offsetAt(wall - MS_DAY, tz);
  const after = offsetAt(wall + MS_DAY, tz);
  const candidates = [wall - before, wall - after].filter((t) => t + offsetAt(t, tz) === wall);
  if (candidates.length > 0) return toInstant(Math.min(...candidates));
  // Gap: no local time matches; use the pre-transition offset, which lands after the gap.
  return toInstant(wall - before);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const [y, mo, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, mo - 1, d + days)).toISOString().slice(0, 10);
}

export function startOfLocalDay(date: LocalDate, tz: TimeZoneId): Instant {
  return instantFromLocal(date, '00:00', tz);
}

/** All-day due date: due at the start of the following local day (exclusive). */
export function allDayDueAt(date: LocalDate, tz: TimeZoneId): Instant {
  return startOfLocalDay(addDays(date, 1), tz);
}

export interface WeekRange {
  start: Instant;
  end: Instant;
  days: LocalDate[];
}

export function weekRange(at: Instant, tz: TimeZoneId, weekStartsOn: 1 | 7): WeekRange {
  const { date, weekday } = toLocalParts(at, tz);
  const back = weekStartsOn === 1 ? weekday - 1 : weekday % 7;
  const first = addDays(date, -back);
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  return { start: startOfLocalDay(first, tz), end: startOfLocalDay(addDays(first, 7), tz), days };
}

export function detectTimeZone(): TimeZoneId {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}
