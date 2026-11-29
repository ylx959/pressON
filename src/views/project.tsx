'use client';

import { Archive, ArchiveRestore, FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { Chip } from '@/components/global/Chip';
import { Dialog } from '@/components/global/Dialog';
import { EmptyState, Spinner } from '@/components/global/EmptyState';
import { useTaskEditor } from '@/components/global/TaskEditor';
import { TaskRow } from '@/components/global/TaskRow';
import { PageHeader, TopBar } from '@/components/global/TopBar';
import { PROJECT_STATUS_LABEL, ProgressBar, ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { useData } from '@/hooks/useData';
import { getClient, type ProjectWithProgress } from '@/lib/data-client';

// ---- /projects ------------------------------------------------------------------

export function Projects() {
  const [creating, setCreating] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const data = useData((c) => c.listProjects({ includeArchived: showArchived }), [showArchived]);

  const newProject = (
    <Button variant="primary" onClick={() => setCreating(true)}>
      <Plus strokeWidth={1.75} /> New project
    </Button>
  );

  let body;
  if (data.status === 'loading') body = <Spinner />;
  else if (data.status === 'error') body = <EmptyState title="Couldn't load projects." body={data.error.message} />;
  else if (data.data.length === 0)
    body = (
      <EmptyState
        icon={<FolderKanban strokeWidth={1.5} />}
        title={showArchived ? 'No projects.' : 'No active projects.'}
        body="Group related tasks into a project to track progress from start to finish."
        action={newProject}
      />
    );
  else
    body = (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
        {data.data.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
    );

  return (
    <>
      <TopBar icon={FolderKanban} crumbs={['Projects']} actions={newProject} />
      <PageHeader title="Projects">
        <Chip pressed={showArchived} onClick={() => setShowArchived((v) => !v)}>
          Show archived
        </Chip>
      </PageHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">{body}</div>
      {creating && <ProjectForm project={null} onClose={() => setCreating(false)} />}
    </>
  );
}

// ---- /projects/[id] -------------------------------------------------------------

export function ProjectDetail({ id }: { id: string }) {
  const editor = useTaskEditor();
  const data = useData(
    async (c) => {
      const [account, project, tasks] = await Promise.all([c.getAccount(), c.getProject(id), c.listTasks()]);
      return { tz: account.timezone, project, tasks: tasks.filter((t) => t.project_id === id) };
    },
    [id],
  );

  if (data.status === 'loading') return <Spinner />;
  if (data.status === 'error') return <EmptyState title="Couldn't load this project." body={data.error.message} />;
  const { project, tasks, tz } = data.data;
  if (!project)
    return (
      <>
        <TopBar icon={FolderKanban} crumbs={['Projects', 'Not found']} />
        <EmptyState className="mt-6" title="This project doesn't exist." body="It may have been deleted." action={<Link href="/projects" className="text-body-sm text-link-fg">Back to projects</Link>} />
      </>
    );

  const open = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const closed = tasks.filter((t) => t.status === 'completed' || t.status === 'cancelled');

  return (
    <>
      <TopBar
        icon={FolderKanban}
        crumbs={['Projects', project.name]}
        actions={
          <Button variant="primary" onClick={() => editor.openNew({ project_id: project.id })}>
            <Plus strokeWidth={1.75} /> New task
          </Button>
        }
      />
      <PageHeader
        title={project.name}
        meta={
          <>
            {project.archived_at ? 'Archived' : PROJECT_STATUS_LABEL[project.status]}
            {project.starts_on && ` · ${project.starts_on}`}
            {project.target_ends_on && ` → ${project.target_ends_on}`}
            {project.expected_value_score && ` · expected value ${project.expected_value_score}/5`}
          </>
        }
      >
        <ProjectActions project={project} />
      </PageHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">
        {project.description && <p className="mb-5 max-w-2xl text-body font-normal text-text-secondary">{project.description}</p>}
        <div className="mb-6 max-w-md">
          <ProgressBar ratio={project.progress.ratio} />
          <p className="mt-1.5 text-caption font-normal text-text-secondary tabular">
            {project.progress.total === 0
              ? 'No tasks yet. Progress is the share of tasks completed (cancelled tasks are left out).'
              : `${Math.round(project.progress.ratio * 100)}% · ${project.progress.completed} of ${project.progress.total} tasks done`}
          </p>
        </div>

        {tasks.length === 0 ? (
          <EmptyState title="No tasks in this project yet." action={<Button onClick={() => editor.openNew({ project_id: project.id })}>Add a task</Button>} />
        ) : (
          <div className="flex flex-col gap-6">
            <section aria-labelledby="open-h">
              <h2 id="open-h" className="mb-2 text-title font-medium">
                Open <span className="text-text-secondary tabular">{open.length}</span>
              </h2>
              {open.length === 0 ? (
                <p className="text-body-sm font-normal text-text-secondary">Everything here is done.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {open.map((t) => (
                    <TaskRow key={t.id} task={t} tz={tz} showProject={false} />
                  ))}
                </ul>
              )}
            </section>
            {closed.length > 0 && (
              <section aria-labelledby="closed-h">
                <h2 id="closed-h" className="mb-2 text-title font-medium">
                  Done and cancelled <span className="text-text-secondary tabular">{closed.length}</span>
                </h2>
                <ul className="flex flex-col gap-1.5">
                  {closed.map((t) => (
                    <TaskRow key={t.id} task={t} tz={tz} showProject={false} />
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function ProjectActions({ project }: { project: ProjectWithProgress }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const archive = async () => {
    try {
      await getClient().setProjectArchived(project.id, project.version, !project.archived_at);
      toast(project.archived_at ? 'Project restored.' : 'Project archived.');
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  const remove = async () => {
    try {
      await getClient().deleteProject(project.id, project.version);
      toast('Project deleted. Its tasks were kept.');
      router.push('/projects');
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  return (
    <>
      <Button onClick={() => setEditing(true)}>
        <Pencil strokeWidth={1.5} /> Edit
      </Button>
      <Button onClick={archive}>
        {project.archived_at ? <ArchiveRestore strokeWidth={1.5} /> : <Archive strokeWidth={1.5} />}
        {project.archived_at ? 'Unarchive' : 'Archive'}
      </Button>
      <Button variant="ghost" className="text-danger-fg" onClick={() => setConfirmDelete(true)}>
        <Trash2 strokeWidth={1.5} /> Delete
      </Button>
      {editing && <ProjectForm project={project} onClose={() => setEditing(false)} />}
      {confirmDelete && (
        <Dialog
          open
          role="alertdialog"
          title="Delete this project?"
          onClose={() => setConfirmDelete(false)}
          footer={
            <>
              <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
              <Button variant="danger" onClick={remove}>
                Delete project
              </Button>
            </>
          }
        >
          <p className="text-body-sm font-normal text-text-secondary">
            “{project.name}” will be removed. Its {project.progress.total} tasks stay in your task list without a project.
          </p>
        </Dialog>
      )}
    </>
  );
}
