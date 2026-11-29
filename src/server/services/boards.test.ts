import { describe, expect, it } from 'vitest';
import { copyTitle } from '@/server/domain/board';
import { DomainError } from '@/server/domain/errors';
import { createMemoryUnitOfWork } from '@/server/repositories/memory';
import { addMinutes } from '@/utils/time';
import { createServices } from '.';

function setup() {
  let now = '2026-11-29T00:00:00.000Z';
  let n = 0;
  const uow = createMemoryUnitOfWork();
  const s = createServices({
    uow,
    clock: { now: () => now },
    ids: { newId: () => `id-${String(++n).padStart(4, '0')}` },
    defaultTimeZone: 'Asia/Taipei',
  });
  return { s, uow, tick: (min: number) => (now = addMinutes(now, min)) };
}

const auditTypes = (uow: ReturnType<typeof setup>['uow']) => uow.run(async (r) => (await r.audit.list()).map((e) => e.event_type));

describe('workshop boards', () => {
  it('creates a private "Untitled board" with an empty document', async () => {
    const { s, uow } = setup();
    const b = await s.createBoard();
    expect(b).toMatchObject({ title: 'Untitled board', scope: 'individual', project_id: null, version: 1 });
    expect(await uow.run((r) => r.boardDocuments.get(b.id))).toMatchObject({ content: { objects: [] } });
    expect(await auditTypes(uow)).toEqual(['board.created']);
  });

  it('renames with trimming and rejects blank or stale renames', async () => {
    const { s, uow, tick } = setup();
    const b = await s.createBoard();
    tick(5);
    const renamed = await s.renameBoard(b.id, b.version, '  Launch brainstorm  ');
    expect(renamed).toMatchObject({ title: 'Launch brainstorm', version: 2 });
    expect(renamed.updated_at > b.updated_at).toBe(true);
    await expect(s.renameBoard(b.id, renamed.version, '   ')).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
    await expect(s.renameBoard(b.id, b.version, 'Old')).rejects.toBeInstanceOf(DomainError);
    const audit = await uow.run((r) => r.audit.list());
    expect(audit.at(-1)).toMatchObject({ event_type: 'board.renamed', before: { title: 'Untitled board' }, after: { title: 'Launch brainstorm' } });
  });

  it('duplicates as a private copy with its content', async () => {
    const { s, uow } = setup();
    const b = await s.createBoard({ title: 'Retro' });
    await uow.run(async (r) => {
      const doc = (await r.boardDocuments.get(b.id))!;
      await r.boardDocuments.put({ ...doc, content: { ...doc.content, objects: [{ kind: 'sticky', text: 'hi' }] } });
    });
    const copy = await s.duplicateBoard(b.id);
    expect(copy.id).not.toBe(b.id);
    expect(copy).toMatchObject({ title: 'Retro (copy)', scope: 'individual', version: 1, last_opened_at: null });
    expect((await uow.run((r) => r.boardDocuments.get(copy.id)))?.content.objects).toEqual([{ kind: 'sticky', text: 'hi' }]);
    expect(copyTitle('x'.repeat(120))).toHaveLength(120);
  });

  it('moves boards into open projects only and detaches them when the project is deleted', async () => {
    const { s } = setup();
    const p = await s.createProject({ name: 'Launch' });
    const b = await s.createBoard();
    const moved = await s.moveBoardToProject(b.id, b.version, p.id);
    expect((await s.getBoard(b.id))?.project_name).toBe('Launch');

    const archived = await s.setProjectArchived(p.id, p.version, true);
    const other = await s.createBoard();
    await expect(s.moveBoardToProject(other.id, other.version, p.id)).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });

    await s.deleteProject(p.id, archived.version);
    const after = await s.getBoard(b.id);
    expect(after?.project_id).toBeNull();
    expect(after?.version).toBeGreaterThan(moved.version);
  });

  it('records opening without counting it as an edit', async () => {
    const { s, uow, tick } = setup();
    const b = await s.createBoard();
    tick(10);
    const opened = await s.markBoardOpened(b.id);
    expect(opened?.last_opened_at).toBe('2026-11-29T00:10:00.000Z');
    expect(opened?.updated_at).toBe(b.updated_at);
    expect(await auditTypes(uow)).toEqual(['board.created']);
  });

  it('soft-deletes, restores, and purges after 30 days', async () => {
    const { s, uow, tick } = setup();
    const b = await s.createBoard();
    const deleted = await s.deleteBoard(b.id, b.version);
    expect(await s.listBoards()).toHaveLength(0);
    expect(await s.listBoards({ includeDeleted: true })).toHaveLength(1);
    expect(await s.getBoard(b.id)).toBeNull();

    const restored = await s.restoreBoard(b.id, deleted.version);
    expect(restored.deleted_at).toBeNull();
    expect(await s.listBoards()).toHaveLength(1);

    await s.deleteBoard(b.id, restored.version);
    tick(31 * 24 * 60);
    await s.getAccount(); // runs the purge
    expect(await s.listBoards({ includeDeleted: true })).toHaveLength(0);
    expect(await uow.run((r) => r.boardDocuments.get(b.id))).toBeUndefined();
  });

  it('includes boards in the export', async () => {
    const { s } = setup();
    await s.createBoard({ title: 'Map' });
    const bundle = await s.exportData();
    expect(bundle.boards.map((b) => b.title)).toEqual(['Map']);
    expect(bundle.boardDocuments).toHaveLength(1);
  });
});
