'use client';

import { Copy, FolderInput, MoreHorizontal, Pencil, SquareArrowOutUpRight } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { DeleteButton } from '@/components/global/DeleteButton';
import { cn } from '@/utils/cn';

export type BoardMenuState = 'closed' | 'open' | 'delete';

const ITEM = 'flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-body-sm font-medium text-text-primary hover:bg-surface-subtle [&_svg]:size-4 [&_svg]:text-icon-default';

/** The ⋯ menu on a board row or card: Open, Rename, Duplicate, Move to project, Delete. */
export function BoardMenu({
  title,
  state,
  onState,
  onOpen,
  onRename,
  onDuplicate,
  onMove,
  onDelete,
  className,
}: {
  title: string;
  state: BoardMenuState;
  onState: (s: BoardMenuState) => void;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onMove: () => void;
  onDelete: () => Promise<void>;
  className?: string | undefined;
}) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const open = state !== 'closed';

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) onState('closed');
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      onState('closed');
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onState]);

  const choose = (fn: () => void) => () => {
    onState('closed');
    fn();
  };

  return (
    // `className` may position the menu (e.g. absolute in grid cards); default to relative.
    <div ref={root} className={cn('z-10', className ?? 'relative')}>
      <button
        ref={trigger}
        type="button"
        aria-label={`More actions for ${title}`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => onState(open ? 'closed' : 'open')}
        className="flex size-8 items-center justify-center rounded-md text-icon-muted transition-colors duration-140 hover:bg-surface-subtle hover:text-text-primary aria-expanded:bg-surface-subtle aria-expanded:text-text-primary"
      >
        <MoreHorizontal aria-hidden strokeWidth={1.5} className="size-4" />
      </button>
      {open && (
        <div id={menuId} className="absolute top-full right-0 z-20 mt-1 w-56 rounded-lg bg-surface-raised p-1.5 shadow-popover inset-shadow-hairline">
          <button type="button" className={ITEM} onClick={choose(onOpen)}>
            <SquareArrowOutUpRight aria-hidden strokeWidth={1.5} /> Open
          </button>
          <button type="button" className={ITEM} onClick={choose(onRename)}>
            <Pencil aria-hidden strokeWidth={1.5} /> Rename
            <kbd className="ml-auto font-mono text-caption text-text-tertiary">F2</kbd>
          </button>
          <button type="button" className={ITEM} onClick={choose(onDuplicate)}>
            <Copy aria-hidden strokeWidth={1.5} /> Duplicate
          </button>
          <button type="button" className={ITEM} onClick={choose(onMove)}>
            <FolderInput aria-hidden strokeWidth={1.5} /> Move to project…
          </button>
          <div className="my-1.5 h-px bg-border-hairline" />
          <DeleteButton
            key={state}
            label="Delete board"
            startArmed={state === 'delete'}
            onConfirm={async () => {
              await onDelete();
              onState('closed');
            }}
            className="w-full justify-start"
          />
        </div>
      )}
    </div>
  );
}
