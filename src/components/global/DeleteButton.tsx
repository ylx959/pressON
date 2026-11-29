'use client';

import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '@/utils/cn';

/**
 * Every delete in the app: a trash-can icon that, when clicked, expands into a red
 * "Delete" button. Only the second click deletes. Leaving the button (blur) or Esc
 * folds it back, so a stray click never deletes anything.
 */
export function DeleteButton({
  label,
  onConfirm,
  className,
  startArmed = false,
}: {
  /** What gets deleted, for screen readers and the tooltip — e.g. "Delete task". */
  label: string;
  onConfirm: () => void | Promise<void>;
  className?: string;
  /** Open already expanded and focused (e.g. the Delete key on a list item). */
  startArmed?: boolean;
}) {
  const [armed, setArmed] = useState(startArmed);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (startArmed) ref.current?.focus();
  }, [startArmed]);

  const onClick = async () => {
    if (!armed) {
      setArmed(true);
      return;
    }
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setArmed(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'Escape' || !armed) return;
    // Fold the button back without also closing the dialog it sits in.
    e.preventDefault();
    e.stopPropagation();
    setArmed(false);
  };

  return (
    <button
      ref={ref}
      type="button"
      aria-label={armed ? `${label} — click again to confirm` : label}
      title={armed ? undefined : label}
      aria-busy={busy || undefined}
      disabled={busy}
      onClick={onClick}
      onBlur={() => !busy && setArmed(false)}
      onKeyDown={onKeyDown}
      className={cn(
        'inline-flex h-8 shrink-0 items-center rounded-md text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow,padding] duration-140 ease-out disabled:opacity-60',
        armed
          ? 'bg-danger-bg px-3 text-danger-fg hover:inset-shadow-default'
          : 'px-2 text-icon-muted hover:bg-surface-subtle hover:text-danger-fg',
        className,
      )}
    >
      <Trash2 aria-hidden strokeWidth={1.5} className="size-4 shrink-0" />
      <span
        aria-hidden
        className={cn(
          'grid transition-[grid-template-columns,margin] duration-140 ease-out motion-reduce:transition-none',
          armed ? 'ml-2 grid-cols-[1fr]' : 'ml-0 grid-cols-[0fr]',
        )}
      >
        <span className="overflow-hidden">Delete</span>
      </span>
    </button>
  );
}
