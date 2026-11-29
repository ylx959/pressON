'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { DeleteButton } from '@/components/global/DeleteButton';
import { Dialog } from '@/components/global/Dialog';
import { Field, TextArea, TextInput } from '@/components/global/Field';
import { formatDateTime } from '@/features/tasks/format';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { getClient } from '@/lib/data-client';
import type { CalendarEvent, LocalDate, TimeZoneId } from '@/types';
import { addDays, instantFromLocal, startOfLocalDay } from '@/utils/time';

/** Create a fixed-time event (meeting, flight, leave…), or view/delete an existing one. */
export function EventDialog({
  event,
  date,
  tz,
  onClose,
}: {
  event: CalendarEvent | null;
  date: LocalDate;
  tz: TimeZoneId;
  onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [day, setDay] = useState(date);
  const [allDay, setAllDay] = useState(false);
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('10:00');
  const [busy, setBusy] = useState(true);
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (event) {
    const remove = async () => {
      try {
        await getClient().deleteEvent(event.id, event.version);
        toast('Event deleted.');
        onClose();
      } catch (e) {
        toast(errorMessage(e));
      }
    };
    return (
      <Dialog
        open
        onClose={onClose}
        title={event.title}
        footer={
          <>
            <DeleteButton label="Delete event" onConfirm={remove} className="mr-auto" />
            <Button onClick={onClose}>Close</Button>
          </>
        }
      >
        <dl className="grid grid-cols-[88px_1fr] gap-y-2 text-body-sm">
          <dt className="text-text-secondary">When</dt>
          <dd className="font-normal">{event.all_day ? `${formatDateTime(event.starts_at, tz, false)} · all day` : `${formatDateTime(event.starts_at, tz)} – ${formatDateTime(event.ends_at, tz)}`}</dd>
          {event.location && (
            <>
              <dt className="text-text-secondary">Where</dt>
              <dd className="font-normal">{event.location}</dd>
            </>
          )}
          <dt className="text-text-secondary">Blocks time</dt>
          <dd className="font-normal">{event.is_busy ? 'Yes' : 'No'}</dd>
          {event.description && (
            <>
              <dt className="text-text-secondary">Notes</dt>
              <dd className="font-normal whitespace-pre-wrap">{event.description}</dd>
            </>
          )}
        </dl>
      </Dialog>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await getClient().createEvent({
        title,
        location,
        description: notes,
        is_busy: busy,
        all_day: allDay,
        starts_at: allDay ? startOfLocalDay(day, tz) : instantFromLocal(day, start, tz),
        ends_at: allDay ? startOfLocalDay(addDays(day, 1), tz) : instantFromLocal(day, end, tz),
      });
      toast('Event added.');
      onClose();
    } catch (err) {
      const fields = (err as { fields?: Record<string, string> }).fields;
      if (fields && Object.keys(fields).length) setErrors(fields);
      else toast(errorMessage(err));
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="New event"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="event-form">
            Add event
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Title" htmlFor="e-title" error={errors.title}>
          <TextInput id="e-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Team sync" />
        </Field>
        <Field label="Date" htmlFor="e-date">
          <TextInput id="e-date" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </Field>
        {!allDay && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start" htmlFor="e-start">
              <TextInput id="e-start" type="time" step={900} value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            <Field label="End" htmlFor="e-end" error={errors.ends_at}>
              <TextInput id="e-end" type="time" step={900} value={end} onChange={(e) => setEnd(e.target.value)} />
            </Field>
          </div>
        )}
        <div className="flex gap-5 text-caption text-text-secondary">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={busy} onChange={(e) => setBusy(e.target.checked)} /> Blocks my time
          </label>
        </div>
        <Field label="Location" htmlFor="e-loc">
          <TextInput id="e-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
        </Field>
        <Field label="Notes" htmlFor="e-notes">
          <TextArea id="e-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
