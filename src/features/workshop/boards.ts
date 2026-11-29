/** Board list logic for the Workshop page: URL state, filtering, sorting, time labels. */
import type { BoardWithProject } from '@/lib/data-client';
import type { Instant, TimeZoneId } from '@/types';
import { diffMs, startOfLocalDay, toLocalParts } from '@/utils/time';

export type BoardLayout = 'list' | 'grid';
export type BoardSince = 'any' | 'today' | '7d' | '30d';
export type BoardSort = 'edited' | 'opened' | 'name' | 'created';

export interface BoardQuery {
  layout: BoardLayout;
  since: BoardSince;
  sort: BoardSort;
  q: string;
}

export const SINCE_OPTIONS: ReadonlyArray<{ value: BoardSince; label: string }> = [
  { value: 'any', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Past 7 days' },
  { value: '30d', label: 'Past 30 days' },
];

export const SORT_OPTIONS: ReadonlyArray<{ value: BoardSort; label: string }> = [
  { value: 'edited', label: 'Last edited' },
  { value: 'opened', label: 'Last opened' },
  { value: 'name', label: 'Name' },
  { value: 'created', label: 'Date created' },
];

const pick = <T extends string>(value: string | null, options: readonly T[], fallback: T): T =>
  value && (options as readonly string[]).includes(value) ? (value as T) : fallback;

export function readBoardQuery(params: URLSearchParams, savedLayout: BoardLayout | null): BoardQuery {
  return {
    layout: pick(params.get('layout'), ['list', 'grid'] as const, savedLayout ?? 'list'),
    since: pick(params.get('since'), ['any', 'today', '7d', '30d'] as const, 'any'),
    sort: pick(params.get('sort'), ['edited', 'opened', 'name', 'created'] as const, 'edited'),
    q: params.get('q') ?? '',
  };
}

/** Only non-default values go in the URL, so the plain page stays `/workshop`. */
export function boardQueryString(q: BoardQuery): string {
  const p = new URLSearchParams();
  if (q.layout !== 'list') p.set('layout', q.layout);
  if (q.since !== 'any') p.set('since', q.since);
  if (q.sort !== 'edited') p.set('sort', q.sort);
  if (q.q.trim()) p.set('q', q.q.trim());
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const hasFilters = (q: BoardQuery) => q.since !== 'any' || q.q.trim() !== '';

function sinceCutoff(since: BoardSince, now: Instant, tz: TimeZoneId): number | null {
  if (since === 'any') return null;
  if (since === 'today') return Date.parse(startOfLocalDay(toLocalParts(now, tz).date, tz));
  const days = since === '7d' ? 7 : 30;
  return Date.parse(now) - days * 86_400_000;
}

/** Filters by last edit and title, then sorts. Ties fall back to the newest edit. */
export function applyBoardQuery(boards: readonly BoardWithProject[], q: BoardQuery, now: Instant, tz: TimeZoneId): BoardWithProject[] {
  const cutoff = sinceCutoff(q.since, now, tz);
  const needle = q.q.trim().toLowerCase();
  const shown = boards.filter(
    (b) => (cutoff === null || Date.parse(b.updated_at) >= cutoff) && (!needle || b.title.toLowerCase().includes(needle)),
  );
  const byEdited = (a: BoardWithProject, b: BoardWithProject) => b.updated_at.localeCompare(a.updated_at);
  const compare: Record<BoardSort, (a: BoardWithProject, b: BoardWithProject) => number> = {
    edited: byEdited,
    opened: (a, b) => (b.last_opened_at ?? '').localeCompare(a.last_opened_at ?? '') || byEdited(a, b),
    name: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }) || byEdited(a, b),
    created: (a, b) => b.created_at.localeCompare(a.created_at),
  };
  return shown.sort(compare[q.sort]);
}

/** "Edited 2 hours ago", or a date once it's more than a week old. */
export function editedLabel(at: Instant, now: Instant, tz: TimeZoneId, short = false): string {
  const ms = Math.max(0, diffMs(now, at));
  const min = Math.floor(ms / 60_000);
  const h = Math.floor(min / 60);
  const d = Math.floor(h / 24);
  let rel: string;
  if (min < 1) rel = short ? 'now' : 'just now';
  else if (min < 60) rel = short ? `${min}m` : `${min} ${min === 1 ? 'minute' : 'minutes'} ago`;
  else if (h < 24) rel = short ? `${h}h` : `${h} ${h === 1 ? 'hour' : 'hours'} ago`;
  else if (d < 7) rel = short ? `${d}d` : d === 1 ? 'yesterday' : `${d} days ago`;
  else rel = new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'short', day: 'numeric' }).format(new Date(at));
  return short ? rel : `Edited ${rel}`;
}

export const LAYOUT_STORAGE_KEY = 'press-on:workshop-layout';
/** The list's query string, so the canvas breadcrumb returns to the same filters. */
export const LIST_QUERY_STORAGE_KEY = 'press-on:workshop-query';
