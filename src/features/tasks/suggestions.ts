'use client';

import { toast } from 'sonner';
import { getClient } from '@/lib/data-client';

/**
 * After a task is completed or cancelled, offer to cancel its future blocks (spec §5.4).
 * Nothing changes unless the user confirms.
 */
export async function suggestCancelFutureBlocks(taskId: string): Promise<void> {
  const client = getClient();
  const blocks = await client.futureBlocksOf(taskId);
  if (blocks.length === 0) return;
  toast(`${blocks.length} future ${blocks.length === 1 ? 'block is' : 'blocks are'} still planned for this task.`, {
    duration: 10_000,
    action: {
      label: 'Cancel them',
      onClick: () =>
        void client
          .cancelBlocks(blocks)
          .then(() => toast('Future blocks cancelled.'))
          .catch((e: unknown) => toast(e instanceof Error ? e.message : 'Something went wrong.')),
    },
  });
}
