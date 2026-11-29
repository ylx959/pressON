'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { Dialog } from '@/components/global/Dialog';
import { Field, Select, TextArea, TextInput } from '@/components/global/Field';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { getClient } from '@/lib/data-client';
import { PROJECT_STATUSES, type Project, type ProjectStatus } from '@/types';
import { PROJECT_STATUS_LABEL } from './ProjectCard';

/** Create or edit a project. */
export function ProjectForm({ project, onClose }: { project: Project | null; onClose: (saved?: Project) => void }) {
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'active');
  const [startsOn, setStartsOn] = useState(project?.starts_on ?? '');
  const [targetEndsOn, setTargetEndsOn] = useState(project?.target_ends_on ?? '');
  const [value, setValue] = useState(project?.expected_value_score?.toString() ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const input = {
      name,
      description,
      status,
      starts_on: startsOn || null,
      target_ends_on: targetEndsOn || null,
      expected_value_score: value ? Number(value) : null,
    };
    setBusy(true);
    try {
      const client = getClient();
      const saved = project ? await client.updateProject(project.id, project.version, input) : await client.createProject(input);
      toast(project ? 'Project saved.' : 'Project created.');
      onClose(saved);
    } catch (err) {
      const fields = (err as { fields?: Record<string, string> }).fields;
      if (fields && Object.keys(fields).length) setErrors(fields);
      else toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={() => onClose()}
      title={project ? 'Edit project' : 'New project'}
      widthClass="w-[480px]"
      footer={
        <>
          <Button onClick={() => onClose()}>Cancel</Button>
          <Button variant="primary" type="submit" form="project-form" disabled={busy}>
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Name" htmlFor="p-name" error={errors.name}>
          <TextInput id="p-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} placeholder="e.g. Launch v1" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Status" htmlFor="p-status">
            <Select id="p-status" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {PROJECT_STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Expected value" htmlFor="p-value" error={errors.expected_value_score}>
            <Select id="p-value" value={value} onChange={(e) => setValue(e.target.value)}>
              <option value="">Not set</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Start" htmlFor="p-start">
            <TextInput id="p-start" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
          </Field>
          <Field label="Target end" htmlFor="p-end" error={errors.target_ends_on}>
            <TextInput id="p-end" type="date" value={targetEndsOn} onChange={(e) => setTargetEndsOn(e.target.value)} />
          </Field>
        </div>
        <Field label="Description" htmlFor="p-desc">
          <TextArea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </form>
    </Dialog>
  );
}
