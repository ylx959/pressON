'use client';

import { AlertTriangle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { Dialog } from '@/components/global/Dialog';
import { Field, Select, TextInput } from '@/components/global/Field';
import { formatDateTime, formatMinutes } from '@/features/tasks/format';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { getClient } from '@/lib/data-client';
import type { Conflict } from '@/server/domain/schedule';
import type { LocalDate, ScheduledBlock, Task, TimeZoneId } from '@/types';
import { instantFromLocal, toLocalParts } from '@/utils/time';

export interface BlockDraft {
  block?: ScheduledBlock;
  taskId?: string;
  date: LocalDate;
  start: string;
  end: string;
}

export function draftFromBlock(block: ScheduledBlock, tz: TimeZoneId): BlockDraft {
  const s = toLocalParts(block.starts_at, tz);
  return { block, taskId: block.task_id, date: s.date, start: s.time, end: toLocalParts(block.ends_at, tz).time };
}

/** Plan a task into a time slot, or move/cancel an existing block. Asks before saving conflicts. */
export function BlockDialog({
  draft,
  tasks,
  tz,
  onClose,
}: {
  draft: BlockDraft;
  tasks: Task[];
  tz: TimeZoneId;
  onClose: () => void;
}) {
  const [taskId, setTaskId] = useState(draft.taskId ?? '');
  const [date, setDate] = useState(draft.date);
  const [start, setStart] = useState(draft.start);
  const [end, setEnd] = useState(draft.end);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ conflicts: Conflict[]; overEstimate: number } | null>(null);
  const editing = Boolean(draft.block);
  const blockTask = draft.block ? tasks.find((t) => t.id === draft.block!.task_id) : undefined;
  const options = blockTask && !tasks.includes(blockTask) ? [blockTask, ...tasks] : tasks;

  const save = async (confirmed: boolean) => {
    setError(null);
    if (!taskId) return setError('Pick a task.');
    try {
      const result = await getClient().planBlock({
        task_id: taskId,
        starts_at: instantFromLocal(date, start, tz),
        ends_at: instantFromLocal(date, end, tz),
        confirmed,
        ...(draft.block ? { block: { id: draft.block.id, version: draft.block.version } } : {}),
      });
      if (result.status === 'needsConfirmation') return setConfirm(result);
      toast(editing ? 'Block moved.' : 'Planned.');
      onClose();
    } catch (e) {
      setConfirm(null);
      setError(errorMessage(e));
    }
  };

  const cancelBlock = async () => {
    if (!draft.block) return;
    try {
      await getClient().cancelBlocks([draft.block]);
      toast('Block cancelled.');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save(false);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={editing ? 'Planned block' : 'Plan a task'}
      footer={
        confirm ? (
          <>
            <Button onClick={() => setConfirm(null)}>Change time</Button>
            <Button variant="primary" onClick={() => save(true)}>
              Save anyway
            </Button>
          </>
        ) : (
          <>
            {editing && (
              <Button variant="ghost" className="mr-auto text-danger-fg" onClick={cancelBlock}>
                Cancel block
              </Button>
            )}
            <Button onClick={onClose}>Close</Button>
            <Button variant="primary" type="submit" form="block-form">
              {editing ? 'Move block' : 'Plan'}
            </Button>
          </>
        )
      }
    >
      {confirm ? (
        <div role="alert" className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-body-sm text-warning-fg">
            <AlertTriangle className="size-4" strokeWidth={1.5} /> Check before saving
          </p>
          {confirm.conflicts.length > 0 && (
            <div>
              <p className="mb-1.5 text-body-sm font-normal">This overlaps with:</p>
              <ul className="flex flex-col gap-1">
                {confirm.conflicts.map((c) => (
                  <li key={c.id} className="rounded-md bg-surface-subtle px-3 py-1.5 text-caption">
                    {c.kind === 'event' ? 'Event' : 'Block'} · {c.title} · {formatDateTime(c.starts_at, tz)} – {formatDateTime(c.ends_at, tz)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {confirm.overEstimate > 0 && (
            <p className="text-body-sm font-normal">This plans {formatMinutes(confirm.overEstimate)} more than the task&apos;s estimate.</p>
          )}
        </div>
      ) : (
        <form id="block-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field label="Task" htmlFor="b-task">
            <Select id="b-task" value={taskId} onChange={(e) => setTaskId(e.target.value)} disabled={editing}>
              <option value="">Choose a task…</option>
              {options.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date" htmlFor="b-date">
            <TextInput id="b-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start" htmlFor="b-start">
              <TextInput id="b-start" type="time" step={900} value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            <Field label="End" htmlFor="b-end">
              <TextInput id="b-end" type="time" step={900} value={end} onChange={(e) => setEnd(e.target.value)} />
            </Field>
          </div>
          {error && (
            <p role="alert" className="text-caption text-danger-fg">
              {error}
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}
