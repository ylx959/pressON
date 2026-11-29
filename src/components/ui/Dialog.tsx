'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { IconButton } from './Button';

/**
 * Modal dialog on the native <dialog>: backdrop, focus trap, Esc to close, and focus
 * returns to the trigger. `side="right"` renders the drawer look (still modal).
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'center',
  role = 'dialog',
  widthClass,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  side?: 'center' | 'right';
  role?: 'dialog' | 'alertdialog';
  widthClass?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        'm-0 max-h-none max-w-none bg-surface-raised p-0 text-text-primary backdrop:backdrop-blur-[1px]',
        side === 'right'
          ? 'ml-auto h-[calc(100dvh-24px)] mt-3 mr-3 rounded-xl shadow-drawer'
          : 'm-auto rounded-xl shadow-popover',
        widthClass ?? (side === 'right' ? 'w-[440px]' : 'w-[420px]'),
      )}
    >
      {open && (
        <div className="flex h-full max-h-[calc(100dvh-24px)] flex-col">
          <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
            <h2 className="text-title-lg font-medium">{title}</h2>
            <IconButton label="Close" onClick={onClose} className="inset-shadow-none hover:bg-surface-subtle">
              <X strokeWidth={1.5} />
            </IconButton>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">{children}</div>
          {footer && (
            <footer className="flex items-center justify-end gap-2 border-t border-border-hairline px-5 py-3">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
