/** In-memory UnitOfWork for tests: copy-on-write so a failed `run` leaves no trace. */
import type { AppendRepo, EntityRepo, Repositories, UnitOfWork } from './types';

type Store = Record<keyof Repositories, Map<string, { id: string }>>;

const KEYS: (keyof Repositories)[] = [
  'accounts',
  'projects',
  'tasks',
  'events',
  'blocks',
  'boards',
  'boardDocuments',
  'statusChanges',
  'snapshots',
  'audit',
];

function emptyStore(): Store {
  return Object.fromEntries(KEYS.map((k) => [k, new Map()])) as Store;
}

function cloneStore(s: Store): Store {
  return Object.fromEntries(KEYS.map((k) => [k, new Map(s[k])])) as Store;
}

function entityRepo<T extends { id: string }>(m: Map<string, { id: string }>): EntityRepo<T> {
  return {
    get: async (id) => structuredClone(m.get(id) as T | undefined),
    list: async () => [...m.values()].map((v) => structuredClone(v as T)),
    put: async (e) => void m.set(e.id, structuredClone(e)),
    delete: async (id) => void m.delete(id),
  };
}

function appendRepo<T extends { id: string }>(m: Map<string, { id: string }>): AppendRepo<T> {
  return {
    append: async (e) => void m.set(e.id, structuredClone(e)),
    list: async () => [...m.values()].map((v) => structuredClone(v as T)),
  };
}

function reposFor(s: Store): Repositories {
  return {
    accounts: entityRepo(s.accounts),
    projects: entityRepo(s.projects),
    tasks: entityRepo(s.tasks),
    events: entityRepo(s.events),
    blocks: entityRepo(s.blocks),
    boards: entityRepo(s.boards),
    boardDocuments: entityRepo(s.boardDocuments),
    statusChanges: appendRepo(s.statusChanges),
    snapshots: appendRepo(s.snapshots),
    audit: appendRepo(s.audit),
  };
}

export function createMemoryUnitOfWork(): UnitOfWork {
  let store = emptyStore();
  let queue: Promise<unknown> = Promise.resolve();
  return {
    run(fn) {
      const next = queue.then(async () => {
        const draft = cloneStore(store);
        const result = await fn(reposFor(draft));
        store = draft;
        return result;
      });
      queue = next.catch(() => undefined);
      return next;
    },
    async wipe() {
      store = emptyStore();
    },
  };
}
