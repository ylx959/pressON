import { ChevronRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

export type Crumb = string | { label: string; href: string };

/**
 * Flat full-width header with a hairline (Savee / Miro); the page's primary actions sit on the right.
 * Earlier crumbs can be links; `current` replaces the last crumb's text (e.g. an editable title).
 */
export function TopBar({
  icon: Icon,
  crumbs,
  current,
  actions,
}: {
  icon: LucideIcon;
  crumbs: Crumb[];
  current?: ReactNode;
  actions?: ReactNode;
}) {
  const last = crumbs.length - 1;
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border-hairline px-8">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-body-sm">
        <span className="text-text-secondary">Guest</span>
        {crumbs.map((c, i) => {
          const label = typeof c === 'string' ? c : c.label;
          return (
            <span key={`${label}-${i}`} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight aria-hidden className="size-3.5 shrink-0 text-icon-muted" strokeWidth={1.5} />
              {i === last ? (
                <span aria-current="page" className="flex min-w-0 items-center gap-1.5 font-medium">
                  {i === 0 && <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />}
                  {current ?? <span className="truncate">{label}</span>}
                </span>
              ) : typeof c === 'string' ? (
                <span className="truncate text-text-secondary">{c}</span>
              ) : (
                <Link href={c.href} className="flex min-w-0 items-center gap-1.5 text-text-secondary transition-colors duration-140 hover:text-text-primary">
                  {i === 0 && <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />}
                  <span className="truncate">{c.label}</span>
                </Link>
              )}
            </span>
          );
        })}
      </nav>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

export function PageHeader({ title, meta, children }: { title: string; meta?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 px-8 pt-8 pb-6">
      <div>
        <h1 className="text-display font-medium">{title}</h1>
        {meta && <div className="mt-1 text-body-sm font-normal text-text-secondary">{meta}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
