import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Flat full-width header with a hairline (Savee / Miro); the page's primary actions sit on the right. */
export function TopBar({ icon: Icon, crumbs, actions }: { icon: LucideIcon; crumbs: string[]; actions?: ReactNode }) {
  const last = crumbs.length - 1;
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border-hairline px-8">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-body-sm">
        <span className="text-text-secondary">Guest</span>
        {crumbs.map((c, i) => (
          <span key={`${c}-${i}`} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight aria-hidden className="size-3.5 shrink-0 text-icon-muted" strokeWidth={1.5} />
            {i === last ? (
              <span aria-current="page" className="flex min-w-0 items-center gap-1.5 font-medium">
                {i === 0 && <Icon aria-hidden className="size-4 shrink-0" strokeWidth={1.5} />}
                <span className="truncate">{c}</span>
              </span>
            ) : (
              <span className="truncate text-text-secondary">{c}</span>
            )}
          </span>
        ))}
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
