/**
 * Composition root: the only module the UI uses to reach data.
 * Guest MVP: services run in the browser on IndexedDB. When Supabase lands, swap this
 * for a client that calls src/app/api/* — UI code does not change.
 */
import { createLocalUnitOfWork } from '@/lib/local-db';
import { createServices, type BoardWithProject, type ProjectWithProgress, type Services, type TaskWithProject } from '@/server/services';
import { detectTimeZone } from '@/utils/time';

export type { BoardWithProject, ProjectWithProgress, Services, TaskWithProject };

/** UUIDv7: 48-bit ms timestamp + random bits; sortable by creation time. */
export function uuidv7(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  const t = Date.now();
  for (let i = 0; i < 6; i++) b[i] = Math.floor(t / 2 ** (8 * (5 - i))) & 0xff;
  b[6] = (b[6]! & 0x0f) | 0x70;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const CHANNEL = 'press-on:data';
const READS = new Set<keyof Services>(['getAccount', 'listProjects', 'getProject', 'listTasks', 'getRanking', 'getSchedule', 'futureBlocksOf', 'getAnalytics', 'exportData', 'listBoards', 'getBoard']);

type Listener = () => void;
const listeners = new Set<Listener>();
let channel: BroadcastChannel | null = null;
let client: Services | null = null;

function notify(broadcast: boolean) {
  for (const l of listeners) l();
  if (broadcast) channel?.postMessage('changed');
}

/** Subscribe to data changes in this tab and others. */
export function onDataChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function getClient(): Services {
  if (client) return client;
  const services = createServices({
    uow: createLocalUnitOfWork(),
    clock: { now: () => new Date().toISOString() },
    ids: { newId: uuidv7 },
    defaultTimeZone: detectTimeZone(),
  });
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => notify(false);
  }
  if (typeof navigator !== 'undefined') void navigator.storage?.persist?.();
  // Every write notifies subscribers so views refetch.
  const wrapped = Object.fromEntries(
    Object.entries(services).map(([name, fn]) => [
      name,
      READS.has(name as keyof Services)
        ? fn
        : async (...args: unknown[]) => {
            const result = await (fn as (...a: unknown[]) => Promise<unknown>)(...args);
            notify(true);
            return result;
          },
    ]),
  ) as Services;
  client = wrapped;
  return client;
}
