'use client';

import { CalendarClock, CalendarPlus, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { BlockDialog, draftFromBlock, type BlockDraft } from '@/components/calendar/BlockDialog';
import { EventDialog } from '@/components/calendar/EventDialog';
import { UnscheduledPanel } from '@/components/calendar/UnscheduledPanel';
import { WeekGrid } from '@/components/calendar/WeekGrid';
import { Button, IconButton } from '@/components/global/Button';
import { EmptyState, Spinner } from '@/components/global/EmptyState';
import { PageHeader, TopBar } from '@/components/global/TopBar';
import { useData, useNow } from '@/hooks/useData';
import type { CalendarEvent, LocalDate, Task } from '@/types';
import { addDays, instantFromLocal, toLocalParts, weekRange } from '@/utils/time';

function weekTitle(days: LocalDate[]): string {
  const f = (d: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
  const first = days[0]!;
  const last = days[6]!;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${f(first, { month: 'short', day: 'numeric' })} – ${f(last, sameMonth ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}, ${last.slice(0, 4)}`;
}

export function Calendar() {
  const now = useNow(60_000).toISOString();
  const [offset, setOffset] = useState(0); // weeks from this week
  const [block, setBlock] = useState<BlockDraft | null>(null);
  const [event, setEvent] = useState<{ event: CalendarEvent | null; date: LocalDate } | null>(null);

  const data = useData(
    async (c) => {
      const account = await c.getAccount();
      const anchor = addDays(toLocalParts(now, account.timezone).date, offset * 7);
      const week = weekRange(instantFromLocal(anchor, '12:00', account.timezone), account.timezone, account.week_starts_on);
      const schedule = await c.getSchedule(week.start, week.end);
      return { tz: account.timezone, days: week.days, schedule };
    },
    [offset],
  );

  if (data.status === 'loading')
    return (
      <>
        <TopBar icon={CalendarClock} crumbs={['Calendar']} />
        <Spinner />
      </>
    );
  if (data.status === 'error') return <EmptyState className="m-8" title="Couldn't load your calendar." body={data.error.message} />;

  const { tz, days, schedule } = data.data;
  const today = toLocalParts(now, tz).date;
  const openTasks = Object.values(schedule.tasks).filter((t) => t.status !== 'completed' && t.status !== 'cancelled' && !t.archived_at);
  const planTask = (task?: Task) => {
    const p = toLocalParts(now, tz);
    const next = Math.min(23, p.hour + 1);
    setBlock({ ...(task ? { taskId: task.id } : {}), date: days.includes(today) ? today : days[0]!, start: `${String(next).padStart(2, '0')}:00`, end: `${String(Math.min(23, next + 1)).padStart(2, '0')}:${next + 1 > 23 ? '59' : '00'}` });
  };

  return (
    <>
      <TopBar
        icon={CalendarClock}
        crumbs={['Calendar']}
        actions={
          <>
            <Button onClick={() => setEvent({ event: null, date: days.includes(today) ? today : days[0]! })}>
              <CalendarPlus strokeWidth={1.5} /> New event
            </Button>
            <Button variant="primary" onClick={() => planTask()}>
              <Plus strokeWidth={1.75} /> Plan a task
            </Button>
          </>
        }
      />
      <PageHeader title={weekTitle(days)}>
        <IconButton label="Previous week" onClick={() => setOffset((o) => o - 1)}>
          <ChevronLeft strokeWidth={1.5} />
        </IconButton>
        <Button onClick={() => setOffset(0)} disabled={offset === 0}>
          This week
        </Button>
        <IconButton label="Next week" onClick={() => setOffset((o) => o + 1)}>
          <ChevronRight strokeWidth={1.5} />
        </IconButton>
      </PageHeader>

      <div className="flex min-h-0 flex-1 gap-4 px-8 pb-8">
        <WeekGrid
          days={days}
          tz={tz}
          now={now}
          events={schedule.events}
          blocks={schedule.blocks}
          tasks={schedule.tasks}
          onSlot={(date, hour) =>
            setBlock({ date, start: `${String(hour).padStart(2, '0')}:00`, end: hour === 23 ? '23:59' : `${String(hour + 1).padStart(2, '0')}:00` })
          }
          onEvent={(e) => setEvent({ event: e, date: toLocalParts(e.starts_at, tz).date })}
          onBlock={(b) => setBlock(draftFromBlock(b, tz))}
        />
        <UnscheduledPanel items={schedule.unscheduled} onPlan={planTask} />
      </div>

      {block && <BlockDialog draft={block} tasks={openTasks} tz={tz} onClose={() => setBlock(null)} />}
      {event && <EventDialog event={event.event} date={event.date} tz={tz} onClose={() => setEvent(null)} />}
    </>
  );
}
