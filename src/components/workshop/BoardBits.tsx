'use client';

import { FolderKanban, Lock, Users } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { BoardScope } from '@/types';
import { cn } from '@/utils/cn';

/**
 * Board preview. Until the canvas draws thumbnails, an empty dotted board stands in;
 * `label` adds a quiet "Empty board" note so the placeholder doesn't pass for content.
 */
export function BoardThumbnail({ src, label = false, className }: { src: string | null; label?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn('block shrink-0 overflow-hidden inset-shadow-hairline', !src && 'bg-board-dots', label && 'relative', className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL, nothing for next/image to optimise
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        label && (
          <span className="absolute bottom-2 left-2.5 rounded-sm bg-surface-sunken/90 px-1 font-mono text-[11px] leading-4 text-text-tertiary">
            Empty board
          </span>
        )
      )}
    </span>
  );
}

/** "Private" or "Team" tag — gray for both: color belongs to content, not chrome. */
export function VisibilityTag({ scope }: { scope: BoardScope }) {
  const Icon = scope === 'team' ? Users : Lock;
  return (
    <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-md bg-surface-subtle px-1.5 text-caption font-medium text-text-secondary-on-subtle">
      <Icon aria-hidden strokeWidth={1.75} className="size-3" />
      {scope === 'team' ? 'Team' : 'Private'}
    </span>
  );
}

export function ProjectTag({ name }: { name: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1 text-caption font-normal text-text-secondary">
      <FolderKanban aria-hidden strokeWidth={1.5} className="size-3.5 shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  );
}

/**
 * In-place title editor: Enter or blur saves, Esc cancels. A blank title is rejected
 * with a message and the field stays open.
 */
export function BoardTitleInput({
  initial,
  onSave,
  onDone,
  className,
}: {
  initial: string;
  onSave: (title: string) => Promise<void>;
  onDone: () => void;
  className?: string;
}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string>();
  const ref = useRef<HTMLInputElement>(null);
  const settled = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const commit = async () => {
    if (settled.current) return;
    const title = value.trim();
    if (!title) {
      setError('Give the board a name.');
      ref.current?.focus();
      return;
    }
    settled.current = true;
    if (title === initial) return onDone();
    try {
      await onSave(title);
      onDone();
    } catch (e) {
      settled.current = false;
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      void commit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      settled.current = true;
      onDone();
    }
  };

  return (
    <span className={cn('relative flex min-w-0 flex-1 flex-col', className)}>
      <input
        ref={ref}
        aria-label="Board name"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'board-title-error' : undefined}
        value={value}
        maxLength={120}
        onChange={(e) => {
          setValue(e.target.value);
          setError(undefined);
        }}
        onBlur={() => void commit()}
        onKeyDown={onKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="h-7 w-full min-w-0 rounded-md bg-surface-raised px-2 text-body-sm font-medium text-text-primary inset-shadow-default outline-none focus:inset-shadow-strong aria-[invalid=true]:inset-shadow-[inset_0_0_0_1px_var(--danger-icon)]"
      />
      {error && (
        <span id="board-title-error" role="alert" className="absolute top-full left-0 z-10 mt-1 rounded-md bg-surface-raised px-2 py-1 text-caption text-danger-fg shadow-popover">
          {error}
        </span>
      )}
    </span>
  );
}
