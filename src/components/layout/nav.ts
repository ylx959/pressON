import { CalendarClock, ChartLine, FolderKanban, House, Settings, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: `/${string}`;
  label: string;
  icon: LucideIcon;
}

/** Main navigation, top to bottom (spec §9). Settings and the account sit at the bottom. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: House },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/calendar', label: 'Calendar', icon: CalendarClock },
  { href: '/analytics', label: 'Analytics', icon: ChartLine },
];

export const SETTINGS_ITEM: NavItem = { href: '/settings', label: 'Settings', icon: Settings };
