'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { Dialog } from '@/components/global/Dialog';
import { Field, Select } from '@/components/global/Field';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { useData } from '@/hooks/useData';
import { getClient, type BoardWithProject } from '@/lib/data-client';

/** Links a board to a project, or unlinks it. Archived projects can't take new boards. */
export function MoveBoardDialog({ board, onClose }: { board: BoardWithProject; onClose: () => void }) {
  const projects = useData((c) => c.listProjects());
  const [projectId, setProjectId] = useState(board.project_id ?? '');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const next = projectId || null;
    if (next === board.project_id) return onClose();
    setBusy(true);
    try {
      await getClient().moveBoardToProject(board.id, board.version, next);
      const name = projects.status === 'ready' ? projects.data.find((p) => p.id === next)?.name : undefined;
      toast(name ? `Moved to ${name}.` : 'Removed from its project.');
      onClose();
    } catch (e) {
      toast(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title="Move to project"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={busy || projects.status !== 'ready'}>
            Move
          </Button>
        </>
      }
    >
      <Field label="Project" htmlFor="move-board-project" hint="A board can belong to one project, or none.">
        <Select id="move-board-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={projects.status !== 'ready'}>
          <option value="">No project</option>
          {projects.status === 'ready' &&
            projects.data.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </Select>
      </Field>
    </Dialog>
  );
}
