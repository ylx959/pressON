'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useData } from '@/hooks/useData';
import { cn } from '@/utils/cn';
import { NAV_ITEMS, SETTINGS_ITEM, type NavItem } from './nav';

function Logo() {
  return (
    <span aria-hidden className="flex size-8 items-center justify-center rounded-lg bg-surface-inverse">
      <svg viewBox="0 0 16 16" className="size-4" fill="none">
        <rect x="3" y="8" width="2" height="5" rx="1" fill="white" />
        <rect x="7" y="5.5" width="2" height="7.5" rx="1" fill="white" />
        <rect x="11" y="3" width="2" height="10" rx="1" fill="white" />
      </svg>
    </span>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={item.label}
      className={cn(
        'flex h-8 items-center gap-2.5 rounded-md px-3 text-body-sm font-medium transition-colors duration-140 max-[1179px]:justify-center max-[1179px]:px-0',
        active
          ? 'bg-surface-nav-active text-text-primary inset-shadow-hairline'
          : 'text-text-secondary-on-subtle hover:bg-white/55 hover:text-text-primary',
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
      <span className="max-[1179px]:sr-only">{item.label}</span>
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const account = useData((c) => c.getAccount());
  const name = account.status === 'ready' ? account.data.display_name : 'Guest';
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="flex h-full w-[232px] shrink-0 flex-col border-r border-border-hairline bg-sidebar px-3.5 pt-5 pb-4 max-[1179px]:w-[68px] max-[1179px]:px-2.5">
      <div className="mb-7 flex h-8 items-center gap-2.5 px-1.5 max-[1179px]:justify-center max-[1179px]:px-0">
        <Logo />
        <span className="text-title font-medium max-[1179px]:sr-only">Press On</span>
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col">
        <p className="mb-2 px-1.5 text-caption font-normal text-text-secondary-on-subtle max-[1179px]:sr-only">Main menu</p>
        <ul className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <NavLink item={item} active={isActive(item.href)} />
            </li>
          ))}
        </ul>
        <div className="mt-auto">
          <NavLink item={SETTINGS_ITEM} active={isActive(SETTINGS_ITEM.href)} />
        </div>
      </nav>

      <p className="mt-6 mb-2 px-1.5 text-caption font-normal text-text-secondary-on-subtle max-[1179px]:sr-only">Account</p>
      <Link
        href="/settings"
        className="flex items-center gap-2.5 rounded-md px-1.5 py-1 hover:bg-white/55 max-[1179px]:justify-center max-[1179px]:px-0"
      >
        <span
          aria-hidden
          className="flex size-[34px] shrink-0 items-center justify-center rounded-full text-body-sm font-semibold text-text-primary inset-shadow-hairline"
          style={{ background: 'conic-gradient(from 200deg, var(--q2-bg), var(--event-bg), var(--q1-bg), var(--q3-bg), var(--q2-bg))' }}
        >
          {name.trim().charAt(0).toUpperCase() || 'G'}
        </span>
        <span className="min-w-0 max-[1179px]:sr-only">
          <span className="block truncate text-body-sm font-semibold">{name}</span>
          <span className="block text-caption font-normal text-text-secondary-on-subtle">Saved on this device only</span>
        </span>
      </Link>
    </aside>
  );
}
