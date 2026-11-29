'use client';

import { Check, ChevronDown, Plus, Settings } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/utils/cn';

/** An account this device has used. Guest MVP: only the current guest. */
export interface KnownAccount {
  id: string;
  name: string;
  /** Email once accounts exist; for the guest, where the data lives. */
  detail: string;
}

function Avatar({ name, size }: { name: string; size: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center font-semibold text-text-primary inset-shadow-hairline',
        size === 'md' ? 'size-9 rounded-lg text-body-sm' : 'size-6 rounded-md text-caption',
      )}
      style={{ background: 'conic-gradient(from 200deg, var(--q2-bg), var(--event-bg), var(--q1-bg), var(--q3-bg), var(--q2-bg))' }}
    >
      {name.trim().charAt(0).toUpperCase() || 'G'}
    </span>
  );
}

const itemClass =
  'flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-body-sm font-medium text-text-primary hover:bg-surface-subtle';

/**
 * Sidebar account card. The chevron opens a switcher listing accounts used on this
 * device so the user can jump between them; until sign-in exists it lists the guest.
 */
export function AccountSwitcher({
  accounts,
  currentId,
  rail,
}: {
  accounts: readonly KnownAccount[];
  currentId: string;
  rail: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const current = accounts.find((a) => a.id === currentId) ?? accounts[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!current) return null;

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={rail ? `Account: ${current.name}` : undefined}
        title={rail ? current.name : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex w-full items-center rounded-lg transition-colors duration-140',
          rail
            ? 'justify-center p-1 hover:bg-white/55'
            : 'gap-2.5 bg-white/55 p-2 text-left inset-shadow-hairline hover:bg-white/80',
          open && !rail && 'bg-white/80',
        )}
      >
        <Avatar name={current.name} size="md" />
        {!rail && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body-sm font-semibold">{current.name}</span>
              <span className="block truncate text-caption font-normal text-text-secondary-on-subtle">{current.detail}</span>
            </span>
            <ChevronDown
              aria-hidden
              strokeWidth={1.75}
              className={cn('size-4 shrink-0 text-icon-default transition-transform duration-140', open && 'rotate-180')}
            />
          </>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          className={cn(
            'absolute z-20 w-60 rounded-lg bg-surface-raised p-1.5 shadow-popover inset-shadow-hairline',
            rail ? 'bottom-0 left-full ml-2' : 'bottom-full left-0 mb-2 w-full min-w-60',
          )}
        >
          <p className="px-2 pt-1 pb-1.5 text-caption font-normal text-text-secondary">Accounts</p>
          <ul className="flex flex-col gap-0.5">
            {accounts.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  aria-current={a.id === current.id ? 'true' : undefined}
                  // Switching needs sign-in; for now the only account is the current one.
                  onClick={() => setOpen(false)}
                  className={cn(itemClass, 'h-auto py-1.5')}
                >
                  <Avatar name={a.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{a.name}</span>
                    <span className="block truncate text-caption font-normal text-text-secondary">{a.detail}</span>
                  </span>
                  {a.id === current.id && <Check aria-hidden strokeWidth={2} className="size-4 shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
          <div className="my-1.5 h-px bg-border-hairline" />
          <button
            type="button"
            className={itemClass}
            onClick={() => {
              setOpen(false);
              toast('Signing in to other accounts arrives with accounts.');
            }}
          >
            <Plus aria-hidden strokeWidth={1.5} className="size-4 text-icon-default" /> Add account
          </button>
          <Link href="/settings" className={itemClass} onClick={() => setOpen(false)}>
            <Settings aria-hidden strokeWidth={1.5} className="size-4 text-icon-default" /> Settings
          </Link>
        </div>
      )}
    </div>
  );
}
