import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-xl bg-surface-subtle px-6 py-12 text-center', className)}>
      {icon && <div className="mb-1 text-icon-muted [&_svg]:size-5">{icon}</div>}
      <p className="text-title font-medium">{title}</p>
      {body && <p className="max-w-sm text-body-sm font-normal text-text-secondary-on-subtle">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 py-10 text-caption text-text-secondary">
      <span className="size-3 animate-spin rounded-full border-2 border-border-default border-t-text-primary" />
      {label}…
    </div>
  );
}
