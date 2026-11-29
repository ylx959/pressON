'use client';

import { CalendarDays } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { formatTime } from '@/features/tasks/format';
import type { CalendarEvent, Instant, LocalDate, ScheduledBlock, Task, TimeZoneId } from '@/types';
import { cn } from '@/utils/cn';
import { addDays, diffMs, startOfLocalDay, toLocalParts } from '@/utils/time';

const HOUR_PX = 56;
const MIN_PX = HOUR_PX / 60;

type Item =
  | { kind: 'event'; id: string; starts_at: Instant; ends_at: Instant; event: CalendarEvent }
  | { kind: 'block'; id: string; starts_at: Instant; ends_at: Instant; block: ScheduledBlock; task: Task };

interface Placed {
  item: Item;
  top: number;
  height: number;
  lane: number;
  lanes: number;
}

/** Clip items to the day and assign side-by-side lanes to overlapping ones. */
function layoutDay(items: Item[], dayStart: Instant, dayEnd: Instant): Placed[] {
  const clipped = items
    .map((item) => {
      const from = Math.max(0, diffMs(item.starts_at, dayStart) / 60_000);
      const to = Math.min(24 * 60, diffMs(item.ends_at, dayStart) / 60_000);
      return { item, from, to };
    })
    .filter((x) => x.to > x.from && diffMs(x.item.starts_at, dayEnd) < 0)
    .sort((a, b) => a.from - b.from || b.to - a.to);

  const placed: Placed[] = [];
  let cluster: Array<(typeof clipped)[number] & { lane: number }> = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    for (const c of cluster) placed.push({ item: c.item, top: c.from * MIN_PX, height: Math.max(18, (c.to - c.from) * MIN_PX), lane: c.lane, lanes });
    cluster = [];
  };
  for (const x of clipped) {
    if (x.from >= clusterEnd) flush();
    const laneEnds: number[] = [];
    for (const c of cluster) laneEnds[c.lane] = Math.max(laneEnds[c.lane] ?? -1, c.to);
    let lane = laneEnds.findIndex((end) => end <= x.from);
    if (lane === -1) lane = laneEnds.length;
    cluster.push({ ...x, lane });
    clusterEnd = Math.max(clusterEnd, x.to);
  }
  flush();
  return placed;
}

export function WeekGrid({
  days,
  tz,
  now,
  events,
  blocks,
  tasks,
  onSlot,
  onEvent,
  onBlock,
}: {
  days: LocalDate[];
  tz: TimeZoneId;
  now: Instant;
  events: CalendarEvent[];
  blocks: ScheduledBlock[];
  tasks: Record<string, Task>;
  onSlot: (date: LocalDate, hour: number) => void;
  onEvent: (e: CalendarEvent) => void;
  onBlock: (b: ScheduledBlock, t: Task) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const today = toLocalParts(now, tz).date;
  const nowParts = toLocalParts(now, tz);

  // Open scrolled to the working day.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 7 * HOUR_PX });
  }, []);

  const timed: Item[] = [
    ...events.filter((e) => !e.all_day).map((event): Item => ({ kind: 'event', id: event.id, starts_at: event.starts_at, ends_at: event.ends_at, event })),
    ...blocks.flatMap((block): Item[] => {
      const task = tasks[block.task_id];
      return task ? [{ kind: 'block', id: block.id, starts_at: block.starts_at, ends_at: block.ends_at, block, task }] : [];
    }),
  ];
  const allDay = events.filter((e) => e.all_day);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl inset-shadow-hairline">
      {/* Day headers */}
      <div className="grid shrink-0 grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-grid-line">
        <div />
        {days.map((d, i) => {
          const isToday = d === today;
          const date = new Date(`${d}T00:00:00Z`);
          const label = `${new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(date)} ${date.getUTCDate()}`;
          return (
            <div
              key={d}
              aria-current={isToday ? 'date' : undefined}
              className={cn('h-7 text-center text-caption leading-7', isToday ? 'rounded-t-md bg-surface-inverse text-text-inverse' : 'text-text-secondary', i >= 5 && !isToday && 'bg-surface-sunken')}
            >
              {label}
            </div>
          );
        })}
      </div>

      {/* All-day row */}
      {allDay.length > 0 && (
        <div className="grid shrink-0 grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-grid-line py-1">
          <div className="pr-2 text-right text-micro text-text-secondary">all-day</div>
          {days.map((d) => {
            const start = startOfLocalDay(d, tz);
            const end = startOfLocalDay(addDays(d, 1), tz);
            return (
              <div key={d} className="flex flex-col gap-0.5 px-0.5">
                {allDay
                  .filter((e) => diffMs(e.starts_at, end) < 0 && diffMs(e.ends_at, start) > 0)
                  .map((e) => (
                    <button key={e.id} type="button" onClick={() => onEvent(e)} className="truncate rounded-sm bg-event-stripes px-1.5 text-left text-caption text-event-ink">
                      {e.title}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Time grid */}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative grid grid-cols-[56px_repeat(7,minmax(0,1fr))]" style={{ height: 24 * HOUR_PX }}>
          <div className="relative">
            {Array.from({ length: 23 }, (_, h) => (
              <span key={h} className="absolute right-2 -translate-y-1/2 text-micro text-text-secondary tabular" style={{ top: (h + 1) * HOUR_PX }}>
                {String(h + 1).padStart(2, '0')}:00
              </span>
            ))}
          </div>
          {days.map((d, i) => {
            const dayStart = startOfLocalDay(d, tz);
            const dayEnd = startOfLocalDay(addDays(d, 1), tz);
            const placed = layoutDay(timed, dayStart, dayEnd);
            return (
              <div key={d} role="list" aria-label={d} className={cn('relative border-l border-grid-line', i >= 5 && 'bg-surface-sunken')}>
                {Array.from({ length: 24 }, (_, h) => (
                  <button
                    key={h}
                    type="button"
                    aria-label={`Plan ${d} ${h}:00`}
                    onClick={() => onSlot(d, h)}
                    className="absolute inset-x-0 border-t border-grid-line hover:bg-surface-subtle/60 focus-visible:z-10"
                    style={{ top: h * HOUR_PX, height: HOUR_PX }}
                  />
                ))}
                {placed.map(({ item, top, height, lane, lanes }) => {
                  const style = { top, height, left: `calc(${(lane / lanes) * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` };
                  const time = `${formatTime(item.starts_at, tz)} – ${formatTime(item.ends_at, tz)}`;
                  if (item.kind === 'event')
                    return (
                      <button
                        key={item.id}
                        role="listitem"
                        type="button"
                        onClick={() => onEvent(item.event)}
                        title={`${item.event.title}\n${time}`}
                        className="absolute z-[1] overflow-hidden rounded-lg bg-event-stripes px-2 py-1 text-left text-event-ink inset-shadow-hairline"
                        style={style}
                      >
                        <span className="flex items-center gap-1 truncate text-caption font-medium">
                          <CalendarDays aria-hidden className="size-3 shrink-0" strokeWidth={1.5} />
                          {item.event.title}
                        </span>
                        {height > 34 && <span className="block truncate text-micro text-event-ink-muted tabular">{time}</span>}
                      </button>
                    );
                  const tone = QUADRANT_TONE[item.task.quadrant];
                  return (
                    <button
                      key={item.id}
                      role="listitem"
                      type="button"
                      onClick={() => onBlock(item.block, item.task)}
                      title={`${item.task.title}\n${time}`}
                      className={cn('absolute z-[1] overflow-hidden rounded-lg px-2 py-1 text-left', tone.bg, tone.ink)}
                      style={style}
                    >
                      <span className="flex items-center gap-1.5 truncate text-caption font-medium">
                        <QuadrantMark quadrant={item.task.quadrant} className="size-2.5" />
                        {item.task.title}
                      </span>
                      {height > 34 && <span className={cn('block truncate text-micro tabular', tone.muted)}>{time}</span>}
                    </button>
                  );
                })}
                {d === today && (
                  <div aria-hidden className="pointer-events-none absolute inset-x-0 z-[2] border-t-2 border-now-line" style={{ top: (nowParts.hour * 60 + nowParts.minute) * MIN_PX }}>
                    <span className="absolute -top-2.5 -left-1 rounded-md bg-now-pill-bg px-1 text-micro text-now-pill-fg tabular">{nowParts.time}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
