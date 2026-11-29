import Link from 'next/link';
import type { ProjectWithProgress } from '@/lib/data-client';
import type { ProjectStatus } from '@/types';
import { cn } from '@/utils/cn';

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  draft: 'Draft',
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
};

export function ProgressBar({ ratio, className }: { ratio: number; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      className={cn('h-1.5 overflow-hidden rounded-sm bg-surface-subtle', className)}
    >
      <div className="h-full bg-surface-inverse transition-[width] duration-300 ease-out" style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}

export function ProjectCard({ project }: { project: ProjectWithProgress }) {
  const { progress } = project;
  return (
    <Link
      href={`/projects/${project.id}`}
      className="flex flex-col gap-3 rounded-xl p-4 inset-shadow-default transition-shadow hover:inset-shadow-strong"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-title font-medium">{project.name}</h2>
        <span
          className={cn(
            'shrink-0 rounded-sm px-1.5 py-0.5 text-caption',
            project.archived_at ? 'bg-surface-subtle text-text-secondary' : project.status === 'active' ? 'bg-success-bg text-success-fg' : 'bg-surface-subtle text-text-secondary-on-subtle',
          )}
        >
          {project.archived_at ? 'Archived' : PROJECT_STATUS_LABEL[project.status]}
        </span>
      </div>
      {project.description && <p className="line-clamp-2 text-body-sm font-normal text-text-secondary">{project.description}</p>}
      <div className="mt-auto flex flex-col gap-1.5">
        <ProgressBar ratio={progress.ratio} />
        <p className="text-caption font-normal text-text-secondary tabular">
          {progress.total === 0 ? 'No tasks yet' : `${progress.completed} of ${progress.total} tasks done`}
          {project.target_ends_on && ` · target ${project.target_ends_on}`}
        </p>
      </div>
    </Link>
  );
}
