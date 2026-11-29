'use client';

import { Check, FolderKanban } from 'lucide-react';
import { QUADRANT_TONE, QuadrantMark } from '@/components/global/QuadrantMark';
import { allowedActions } from '@/server/domain/task';
import type { Task, TimeZoneId } from '@/types';
import { cn } from '@/utils/cn';
import { STATUS_LABEL, formatDue, formatMinutes } from '@/features/tasks/format';
import { useTaskActions } from '@/features/tasks/hooks/useTaskActions';
import { useTaskEditor } from './TaskEditor';

/** One task in a list: completion checkbox, quadrant mark, title, meta; click to edit. */
export function TaskRow({
  task,
  tz,
  projectName,
  showProject = true,
}: {
  task: Task;
  tz: TimeZoneId;
  projectName?: string | null;
  showProject?: boolean;
}) {
  const editor = useTaskEditor();
  const run = useTaskActions();
  const done = task.status === 'completed';
  const canComplete = allowedActions(task).includes('complete');
  const due = formatDue(task, tz);

  return (
    <li className="group flex items-center gap-3 rounded-lg px-3 py-2 inset-shadow-hairline transition-shadow hover:inset-shadow-default">
      <button
        type="button"
        aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
        disabled={!done && !canComplete}
        onClick={() => run(task, done ? 'reopen' : 'complete')}
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-sm transition-colors disabled:opacity-30',
          done ? 'bg-surface-inverse text-text-inverse' : 'inset-shadow-strong hover:bg-surface-subtle',
        )}
      >
        {done && <Check className="size-3" strokeWidth={2.5} />}
      </button>
      <button type="button" onClick={() => editor.openEdit(task)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className={QUADRANT_TONE[task.quadrant].ink}>
          <QuadrantMark quadrant={task.quadrant} />
        </span>
        <span className={cn('min-w-0 flex-1 truncate text-body-sm', done && 'text-text-secondary line-through')}>{task.title}</span>
        {showProject && projectName && (
          <span className="flex max-w-40 items-center gap-1 truncate text-caption font-normal text-text-secondary">
            <FolderKanban aria-hidden className="size-3 shrink-0" strokeWidth={1.5} />
            {projectName}
          </span>
        )}
        <span className="w-20 text-right text-caption font-normal text-text-secondary tabular">{formatMinutes(task.estimated_duration_minutes)}</span>
        <span className="w-24 text-right text-caption font-normal text-text-secondary tabular">{due ?? '—'}</span>
        <span
          className={cn(
            'w-24 text-right text-caption',
            task.status === 'in_progress' ? 'text-text-primary' : 'font-normal text-text-secondary',
          )}
        >
          {STATUS_LABEL[task.status]}
        </span>
      </button>
    </li>
  );
}
