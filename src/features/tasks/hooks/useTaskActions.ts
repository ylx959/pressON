'use client';

import { toast } from 'sonner';
import { getClient } from '@/lib/data-client';
import type { RankingResult } from '@/server/algorithms/priority';
import type { Task, TaskAction } from '@/types';
import { ACTION_TOAST, UNDO_ACTION } from '../format';
import { suggestCancelFutureBlocks } from '../suggestions';
import { useTaskEditor } from '@/components/global/TaskEditor';

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong.';
}

/** Applies a status action immediately, with an Undo toast and the value-review prompt. */
export function useTaskActions() {
  const { reviewValue } = useTaskEditor();

  return async function run(task: Task, action: TaskAction, opts: { ranking?: RankingResult } = {}): Promise<Task | null> {
    try {
      const client = getClient();
      const next = await client.changeStatus(task.id, task.version, action, opts.ranking ? { ranking: opts.ranking } : undefined);
      const undo = UNDO_ACTION[action];
      toast(ACTION_TOAST[action], {
        ...(undo
          ? {
              action: {
                label: 'Undo',
                onClick: () => void client.changeStatus(next.id, next.version, undo).catch((e) => toast(errorMessage(e))),
              },
            }
          : {}),
      });
      if (action === 'complete' && next.expected_value_score !== null) reviewValue(next);
      if (action === 'complete' || action === 'cancel') void suggestCancelFutureBlocks(next.id);
      return next;
    } catch (e) {
      toast(errorMessage(e));
      return null;
    }
  };
}
