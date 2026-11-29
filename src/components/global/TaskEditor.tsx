'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { DeleteButton } from '@/components/global/DeleteButton';
import { Dialog } from '@/components/global/Dialog';
import { Field, Select, TextArea, TextInput } from '@/components/global/Field';
import { QUADRANT_LABEL, QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { useData } from '@/hooks/useData';
import { getClient } from '@/lib/data-client';
import { allowedActions } from '@/server/domain/task';
import { QUADRANTS, type Quadrant, type Task, type TaskAction } from '@/types';
import { cn } from '@/utils/cn';
import { allDayDueAt, instantFromLocal, toLocalParts } from '@/utils/time';
import { ACTION_LABEL, ACTION_TOAST, STATUS_LABEL, allDayLocalDate } from '@/features/tasks/format';
import { suggestCancelFutureBlocks } from '@/features/tasks/suggestions';

interface EditorApi {
  openNew: (defaults?: { project_id?: string | null }) => void;
  openEdit: (task: Task) => void;
  reviewValue: (task: Task) => void;
}

const Ctx = createContext<EditorApi | null>(null);

export function useTaskEditor(): EditorApi {
  const api = useContext(Ctx);
  if (!api) throw new Error('useTaskEditor must be used inside TaskEditorProvider');
  return api;
}

type Mode = { kind: 'closed' } | { kind: 'new'; project_id: string | null } | { kind: 'edit'; task: Task };

export function TaskEditorProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>({ kind: 'closed' });
  const [review, setReview] = useState<Task | null>(null);

  const api = useMemo<EditorApi>(
    () => ({
      openNew: (d) => setMode({ kind: 'new', project_id: d?.project_id ?? null }),
      openEdit: (task) => setMode({ kind: 'edit', task }),
      reviewValue: (task) => setReview(task),
    }),
    [],
  );

  // `N` opens a new task, unless the user is typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      api.openNew();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [api]);

  return (
    <Ctx.Provider value={api}>
      {children}
      {mode.kind !== 'closed' && (
        <TaskForm
          key={mode.kind === 'edit' ? mode.task.id : 'new'}
          initial={mode.kind === 'edit' ? mode.task : null}
          defaultProjectId={mode.kind === 'new' ? mode.project_id : null}
          onClose={() => setMode({ kind: 'closed' })}
          onCompleted={(t) => t.expected_value_score !== null && setReview(t)}
        />
      )}
      {review && <ValueReviewDialog task={review} onClose={() => setReview(null)} />}
    </Ctx.Provider>
  );
}

interface TaskFormProps {
  initial: Task | null;
  defaultProjectId: string | null;
  onClose: () => void;
  onCompleted: (t: Task) => void;
}

/** Waits for the account so due dates are read and written in its time zone. */
function TaskForm(props: TaskFormProps) {
  const account = useData((c) => c.getAccount());
  if (account.status !== 'ready') return null;
  return <TaskFormBody {...props} tz={account.data.timezone} />;
}

function initialDue(task: Task | null, tz: string): { date: string; time: string } {
  if (!task?.due_at) return { date: '', time: '17:00' };
  if (task.due_is_all_day) return { date: allDayLocalDate(task.due_at, tz), time: '17:00' };
  const p = toLocalParts(task.due_at, tz);
  return { date: p.date, time: p.time };
}

function TaskFormBody({ initial, defaultProjectId, onClose, onCompleted, tz }: TaskFormProps & { tz: string }) {
  const projects = useData((c) => c.listProjects());

  const [task, setTask] = useState<Task | null>(initial);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [quadrant, setQuadrant] = useState<Quadrant | null>(initial?.quadrant ?? null);
  const [projectId, setProjectId] = useState(initial?.project_id ?? defaultProjectId ?? '');
  const [allDay, setAllDay] = useState(initial?.due_is_all_day ?? true);
  const [dueDate, setDueDate] = useState(() => initialDue(initial, tz).date);
  const [dueTime, setDueTime] = useState(() => initialDue(initial, tz).time);
  const [estimate, setEstimate] = useState(initial?.estimated_duration_minutes?.toString() ?? '');
  const [value, setValue] = useState(initial?.expected_value_score?.toString() ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!quadrant) return setErrors({ quadrant: 'Pick a quadrant.' });
    const due_at = dueDate ? (allDay ? allDayDueAt(dueDate, tz) : instantFromLocal(dueDate, dueTime, tz)) : null;
    const input = {
      title,
      description,
      quadrant,
      project_id: projectId || null,
      due_at,
      due_is_all_day: Boolean(dueDate) && allDay,
      estimated_duration_minutes: estimate ? Number(estimate) : null,
      expected_value_score: value ? Number(value) : null,
    };
    setBusy(true);
    try {
      const client = getClient();
      if (task) await client.updateTask(task.id, task.version, input);
      else await client.createTask(input);
      toast(task ? 'Changes saved.' : 'Task added.');
      onClose();
    } catch (err) {
      const fields = (err as { fields?: Record<string, string> }).fields;
      if (fields && Object.keys(fields).length) setErrors(fields);
      else toast(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  // Status buttons apply immediately and keep unsaved field edits (gate-0 §10.2).
  const act = async (action: TaskAction) => {
    if (!task) return;
    try {
      const next = await getClient().changeStatus(task.id, task.version, action);
      setTask(next);
      toast(ACTION_TOAST[action]);
      if (action === 'complete') onCompleted(next);
      if (action === 'complete' || action === 'cancel') void suggestCancelFutureBlocks(next.id);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  const remove = async () => {
    if (!task) return;
    try {
      const deleted = await getClient().deleteTask(task.id, task.version);
      toast('Moved to trash.', {
        action: { label: 'Undo', onClick: () => void getClient().restoreTask(deleted.id, deleted.version) },
      });
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  return (
    <Dialog
      open
      side="right"
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <>
          {task && (
            <DeleteButton label="Delete task" onConfirm={remove} className="mr-auto" />
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="task-form" disabled={busy}>
            {task ? 'Save changes' : 'Add task'}
          </Button>
        </>
      }
    >
      {task && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg bg-surface-subtle p-2.5">
          <span className="mr-auto text-caption text-text-secondary-on-subtle">{STATUS_LABEL[task.status]}</span>
          {allowedActions(task).map((a) => (
            <Button key={a} size="sm" variant={a === 'complete' || a === 'start' ? 'primary' : 'secondary'} onClick={() => act(a)}>
              {ACTION_LABEL[a]}
            </Button>
          ))}
        </div>
      )}
      <form id="task-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Title" htmlFor="t-title" error={errors.title}>
          <TextInput id="t-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} placeholder="What needs doing?" />
        </Field>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-caption font-medium text-text-secondary">Quadrant</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {QUADRANTS.map((q) => (
              <label
                key={q}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-caption font-medium transition-shadow',
                  QUADRANT_TONE[q].bg,
                  QUADRANT_TONE[q].ink,
                  quadrant === q ? 'inset-shadow-[inset_0_0_0_2px_var(--text-primary)]' : 'hover:inset-shadow-default',
                )}
              >
                <input type="radio" name="quadrant" className="sr-only" checked={quadrant === q} onChange={() => setQuadrant(q)} />
                <QuadrantMark quadrant={q} />
                {QUADRANT_LABEL[q]}
              </label>
            ))}
          </div>
          {errors.quadrant && <p className="text-caption text-danger-fg">{errors.quadrant}</p>}
        </fieldset>

        <div className="grid grid-cols-[1fr_auto] items-end gap-2">
          <Field label="Due" htmlFor="t-due" error={errors.due_at}>
            <TextInput id="t-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
          {!allDay && <TextInput aria-label="Due time" type="time" className="w-28" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />}
        </div>
        <label className="-mt-2 flex items-center gap-2 text-caption text-text-secondary">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Estimate (minutes)" htmlFor="t-est" error={errors.estimated_duration_minutes} hint="Needed for recommendations.">
            <TextInput id="t-est" type="number" min={1} step={5} value={estimate} onChange={(e) => setEstimate(e.target.value)} />
          </Field>
          <Field label="Expected value" htmlFor="t-value" error={errors.expected_value_score}>
            <Select id="t-value" value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">Not set</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>{n} / 5</option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Project" htmlFor="t-project">
          <Select id="t-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">No project</option>
            {projects.status === 'ready' && projects.data.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>

        <Field label="Notes" htmlFor="t-desc">
          <TextArea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}

function ValueReviewDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const [score, setScore] = useState<number | null>(task.realized_value_score);
  const save = useCallback(async () => {
    try {
      await getClient().reviewValue(task.id, task.version, score);
      toast('Value recorded.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.');
    }
    onClose();
  }, [task, score, onClose]);

  return (
    <Dialog
      open
      onClose={onClose}
      title="How valuable was it?"
      footer={
        <>
          <Button onClick={onClose}>Skip</Button>
          <Button variant="primary" onClick={save} disabled={score === null}>Save</Button>
        </>
      }
    >
      <p className="mb-4 text-body-sm font-normal text-text-secondary">
        You expected {task.expected_value_score}/5 for “{task.title}”. Looking back, how much value did it deliver?
      </p>
      <div role="radiogroup" aria-label="Realized value" className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={score === n}
            onClick={() => setScore(n)}
            className={cn('h-10 rounded-md text-body-sm tabular', score === n ? 'bg-surface-inverse text-text-inverse' : 'bg-surface-subtle hover:inset-shadow-default')}
          >
            {n}
          </button>
        ))}
      </div>
    </Dialog>
  );
}
