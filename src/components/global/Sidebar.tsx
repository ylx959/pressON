'use client';

import { PanelLeft } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useData } from '@/hooks/useData';
import { AccountSwitcher, type KnownAccount } from './AccountSwitcher';
import { cn } from '@/utils/cn';
import { NAV_ITEMS, SETTINGS_ITEM, type NavItem } from './nav';

// ---- layout state ------------------------------------------------------------------

const DEFAULT_WIDTH = 232;
const MIN_WIDTH = 200;
const MAX_WIDTH = 360;
const RAIL_WIDTH = 68;
/** Dragging narrower than this collapses to the icon rail. */
const COLLAPSE_BELOW = 160;
const KEY_STEP = 16;
/** Without a saved preference, windows narrower than this start collapsed. */
const AUTO_RAIL_BELOW = 1180;
const STORAGE_KEY = 'press-on:sidebar';

interface SidebarLayout {
  width: number;
  collapsed: boolean;
}

const clamp = (w: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(w)));

function readSaved(): SidebarLayout | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SidebarLayout>;
    return { width: clamp(Number(v.width) || DEFAULT_WIDTH), collapsed: Boolean(v.collapsed) };
  } catch {
    return null;
  }
}

function save(layout: SidebarLayout) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // Storage blocked (private window): the layout just isn't remembered.
  }
}

/** Collapsed/expanded state and width, remembered per browser. */
function useSidebarLayout() {
  const [layout, setLayout] = useState<SidebarLayout>({ width: DEFAULT_WIDTH, collapsed: false });
  // Width transitions only after the user acts, so restoring the saved layout doesn't animate.
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const saved = readSaved();
    // Restoring a browser-only preference after hydration; there is nothing to subscribe to.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLayout(saved ?? { width: DEFAULT_WIDTH, collapsed: window.innerWidth < AUTO_RAIL_BELOW });
    // Keep other open tabs in step when one of them resizes or toggles the sidebar.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = readSaved();
      if (next) setLayout(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((next: SidebarLayout, opts: { animate: boolean }) => {
    setAnimate(opts.animate);
    setLayout(next);
    save(next);
  }, []);

  return { layout, animate, update };
}

// ---- pieces ------------------------------------------------------------------------

function Logo() {
  return (
    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-inverse">
      <svg viewBox="0 0 16 16" className="size-4" fill="none">
        <rect x="3" y="8" width="2" height="5" rx="1" fill="white" />
        <rect x="7" y="5.5" width="2" height="7.5" rx="1" fill="white" />
        <rect x="11" y="3" width="2" height="10" rx="1" fill="white" />
      </svg>
    </span>
  );
}

function NavLink({ item, active, rail }: { item: NavItem; active: boolean; rail: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={rail ? item.label : undefined}
      className={cn(
        'flex h-8 items-center gap-2.5 rounded-md px-3 text-body-sm font-medium transition-colors duration-140',
        rail && 'justify-center px-0',
        active
          ? 'bg-surface-nav-active text-text-primary inset-shadow-hairline'
          : 'text-text-secondary-on-subtle hover:bg-white/55 hover:text-text-primary',
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
      <span className={cn('truncate', rail && 'sr-only')}>{item.label}</span>
    </Link>
  );
}

function ToggleButton({ collapsed, onClick }: { collapsed: boolean; onClick: () => void }) {
  const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={!collapsed}
      aria-controls="app-sidebar"
      title={label}
      onClick={onClick}
      className="flex size-8 shrink-0 items-center justify-center rounded-md text-icon-muted transition-colors duration-140 hover:bg-white/55 hover:text-text-primary"
    >
      <PanelLeft className="size-4" strokeWidth={1.5} aria-hidden />
    </button>
  );
}

/** Drag the right edge to resize; arrows resize, Enter toggles, double-click resets. */
function ResizeHandle({
  layout,
  onResize,
  onToggle,
}: {
  layout: SidebarLayout;
  onResize: (next: SidebarLayout, animate: boolean) => void;
  onToggle: () => void;
}) {
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startWidth: layout.collapsed ? RAIL_WIDTH : layout.width };
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const raw = drag.current.startWidth + e.clientX - drag.current.startX;
    if (raw < COLLAPSE_BELOW) onResize({ width: layout.width, collapsed: true }, false);
    else onResize({ width: clamp(raw), collapsed: false }, false);
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onToggle();
      return;
    }
    const delta = e.key === 'ArrowRight' ? KEY_STEP : e.key === 'ArrowLeft' ? -KEY_STEP : 0;
    if (delta === 0) return;
    e.preventDefault();
    if (layout.collapsed) {
      if (delta > 0) onResize({ width: layout.width, collapsed: false }, true);
      return;
    }
    const raw = layout.width + delta;
    if (raw < MIN_WIDTH) onResize({ width: layout.width, collapsed: true }, true);
    else onResize({ width: clamp(raw), collapsed: false }, true);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-controls="app-sidebar"
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={MAX_WIDTH}
      aria-valuenow={layout.collapsed ? RAIL_WIDTH : layout.width}
      tabIndex={0}
      title="Drag to resize · double-click to reset"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={() => onResize({ width: DEFAULT_WIDTH, collapsed: false }, true)}
      onKeyDown={onKeyDown}
      className="group absolute inset-y-0 -right-[3px] z-10 w-1.5 cursor-col-resize touch-none outline-none"
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors duration-140',
          dragging ? 'bg-border-strong' : 'bg-transparent group-hover:bg-border-strong group-focus-visible:w-0.5 group-focus-visible:bg-brand',
        )}
      />
    </div>
  );
}

// ---- sidebar -----------------------------------------------------------------------

export function Sidebar() {
  const pathname = usePathname();
  const account = useData((c) => c.getAccount());
  const { layout, animate, update } = useSidebarLayout();
  const currentId = account.status === 'ready' ? account.data.id : 'guest';
  // Accounts used on this device. Until sign-in exists, that's only the local guest.
  const accounts: KnownAccount[] = [
    { id: currentId, name: account.status === 'ready' ? account.data.display_name : 'Guest', detail: 'Saved on this device only' },
  ];
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const rail = layout.collapsed;
  const toggle = () => update({ width: layout.width, collapsed: !layout.collapsed }, { animate: true });

  return (
    <aside
      id="app-sidebar"
      style={{ width: rail ? RAIL_WIDTH : layout.width }}
      className={cn(
        'relative flex h-full shrink-0 flex-col border-r border-border-hairline bg-sidebar pt-5 pb-4',
        rail ? 'px-2.5' : 'px-3.5',
        animate && 'transition-[width] duration-base ease-out motion-reduce:transition-none',
      )}
    >
      <div className={cn('mb-7 flex h-8 items-center gap-2.5', rail ? 'justify-center' : 'px-1.5')}>
        <Logo />
        {!rail && (
          <>
            <span className="min-w-0 flex-1 truncate text-title font-medium">Press On</span>
            <ToggleButton collapsed={false} onClick={toggle} />
          </>
        )}
      </div>

      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col">
        <p className={cn('mb-2 px-1.5 text-caption font-normal text-text-secondary-on-subtle', rail && 'sr-only')}>Main menu</p>
        <ul className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <NavLink item={item} active={isActive(item.href)} rail={rail} />
            </li>
          ))}
        </ul>
        <div className="mt-auto">
          <NavLink item={SETTINGS_ITEM} active={isActive(SETTINGS_ITEM.href)} rail={rail} />
        </div>
      </nav>

      <p className={cn('mt-6 mb-2 px-1.5 text-caption font-normal text-text-secondary-on-subtle', rail && 'sr-only')}>Account</p>
      <AccountSwitcher accounts={accounts} currentId={currentId} rail={rail} />

      {rail && (
        <div className="mt-3 flex justify-center">
          <ToggleButton collapsed onClick={toggle} />
        </div>
      )}

      <ResizeHandle layout={layout} onResize={(next, a) => update(next, { animate: a })} onToggle={toggle} />
    </aside>
  );
}
