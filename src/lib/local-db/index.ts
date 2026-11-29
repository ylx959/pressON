/**
 * IndexedDB storage for the Guest MVP (Dexie). Implements the repository seam.
 *
 * Each `run` loads the tables, executes the use case against an in-memory copy, then
 * writes every change in ONE Dexie transaction. This keeps use cases free of Dexie's
 * transaction-zone rules (no awaiting non-Dexie promises), and a thrown error simply
 * discards the copy. Runs are serialized within the tab; guest data is small.
 */
import Dexie, { type Table } from 'dexie';
import type { AppendRepo, EntityRepo, Repositories, UnitOfWork } from '@/server/repositories/types';

type Row = { id: string };

const TABLES_V1 = ['accounts', 'projects', 'tasks', 'events', 'blocks', 'statusChanges', 'snapshots', 'audit'] as const;
/** v2 (2026-11-29): Workshop boards. New tables only, so no data upgrade is needed. */
const TABLES = [...TABLES_V1, 'boards', 'boardDocuments'] as const;
type TableName = (typeof TABLES)[number];

class PressOnDb extends Dexie {
  constructor(name: string) {
    super(name);
    this.version(1).stores(Object.fromEntries(TABLES_V1.map((t) => [t, 'id'])));
    this.version(2).stores(Object.fromEntries(TABLES.map((t) => [t, 'id'])));
  }
  t(name: TableName): Table<Row, string> {
    return this.table(name);
  }
}

interface Draft {
  rows: Map<string, Row>;
  dirty: Set<string>;
  removed: Set<string>;
}

function entityRepo<T extends Row>(d: Draft): EntityRepo<T> {
  return {
    get: async (id) => structuredClone(d.rows.get(id) as T | undefined),
    list: async () => [...d.rows.values()].map((r) => structuredClone(r as T)),
    put: async (e) => {
      d.rows.set(e.id, structuredClone(e));
      d.dirty.add(e.id);
      d.removed.delete(e.id);
    },
    delete: async (id) => {
      d.rows.delete(id);
      d.dirty.delete(id);
      d.removed.add(id);
    },
  };
}

function appendRepo<T extends Row>(d: Draft): AppendRepo<T> {
  const repo = entityRepo<T>(d);
  return { append: repo.put, list: repo.list };
}

export function createLocalUnitOfWork(name = 'press-on'): UnitOfWork {
  const db = new PressOnDb(name);
  let queue: Promise<unknown> = Promise.resolve();

  const serialize = <T>(job: () => Promise<T>): Promise<T> => {
    const next = queue.then(job);
    queue = next.catch(() => undefined);
    return next;
  };

  return {
    run: (fn) =>
      serialize(async () => {
        const drafts = {} as Record<TableName, Draft>;
        await db.transaction('r', TABLES.map((t) => db.t(t)), async () => {
          for (const t of TABLES) {
            const rows = await db.t(t).toArray();
            drafts[t] = { rows: new Map(rows.map((r) => [r.id, r])), dirty: new Set(), removed: new Set() };
          }
        });
        const repos: Repositories = {
          accounts: entityRepo(drafts.accounts),
          projects: entityRepo(drafts.projects),
          tasks: entityRepo(drafts.tasks),
          events: entityRepo(drafts.events),
          blocks: entityRepo(drafts.blocks),
          boards: entityRepo(drafts.boards),
          boardDocuments: entityRepo(drafts.boardDocuments),
          statusChanges: appendRepo(drafts.statusChanges),
          snapshots: appendRepo(drafts.snapshots),
          audit: appendRepo(drafts.audit),
        };
        const result = await fn(repos);
        const changed = TABLES.filter((t) => drafts[t].dirty.size || drafts[t].removed.size);
        if (changed.length) {
          await db.transaction('rw', changed.map((t) => db.t(t)), async () => {
            for (const t of changed) {
              const d = drafts[t];
              if (d.removed.size) await db.t(t).bulkDelete([...d.removed]);
              if (d.dirty.size) await db.t(t).bulkPut([...d.dirty].map((id) => d.rows.get(id)!));
            }
          });
        }
        return result;
      }),
    wipe: () =>
      serialize(() =>
        db.transaction('rw', TABLES.map((t) => db.t(t)), async () => {
          for (const t of TABLES) await db.t(t).clear();
        }),
      ),
  };
}
