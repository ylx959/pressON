/** Workshop board rules (spec §13.2, docs/views/workshop.md). Pure: `now` and ids are passed in. */
import type { AccountId, Board, BoardDocument, BoardId, Instant, ProjectId } from '@/types';
import { DomainError } from './errors';

export const DEFAULT_BOARD_TITLE = 'Untitled board';
export const MAX_BOARD_TITLE = 120;

export function normalizeBoardTitle(title: string): string {
  const t = title.trim();
  if (!t) throw new DomainError('VALIDATION_FAILED', 'Give the board a name.', { title: 'Give the board a name.' });
  if (t.length > MAX_BOARD_TITLE) {
    const msg = `Keep the name under ${MAX_BOARD_TITLE} characters.`;
    throw new DomainError('VALIDATION_FAILED', msg, { title: msg });
  }
  return t;
}

function assertLive(b: Board): void {
  if (b.deleted_at) throw new DomainError('NOT_FOUND', 'This board was deleted.');
}

export function createBoard(
  input: { title?: string; project_id?: ProjectId | null },
  ctx: { id: BoardId; accountId: AccountId; now: Instant },
): { board: Board; document: BoardDocument } {
  const board: Board = {
    id: ctx.id,
    title: normalizeBoardTitle(input.title ?? DEFAULT_BOARD_TITLE),
    // Team boards need sign-in; the guest MVP only creates private boards.
    scope: 'individual',
    project_id: input.project_id ?? null,
    created_by: ctx.accountId,
    created_at: ctx.now,
    updated_at: ctx.now,
    last_opened_at: null,
    thumbnail: null,
    sync_room_id: null,
    version: 1,
    archived_at: null,
    deleted_at: null,
  };
  return { board, document: emptyDocument(ctx.id, ctx.now) };
}

export function emptyDocument(id: BoardId, now: Instant): BoardDocument {
  return { id, content: { format: 'press-on-board@0', objects: [] }, updated_at: now };
}

export function renameBoard(b: Board, title: string, now: Instant): Board {
  assertLive(b);
  return { ...b, title: normalizeBoardTitle(title), version: b.version + 1, updated_at: now };
}

export function moveBoard(b: Board, projectId: ProjectId | null, now: Instant): Board {
  assertLive(b);
  return { ...b, project_id: projectId, version: b.version + 1, updated_at: now };
}

/** Opening a board is personal view state: it doesn't count as an edit. */
export function markOpened(b: Board, now: Instant): Board {
  assertLive(b);
  return { ...b, last_opened_at: now, version: b.version + 1 };
}

/** "Launch" → "Launch (copy)", trimmed so the copy still fits the title limit. */
export function copyTitle(title: string): string {
  const suffix = ' (copy)';
  return title.slice(0, MAX_BOARD_TITLE - suffix.length).trimEnd() + suffix;
}

/** A private copy of the board and its content, owned by `accountId`. */
export function duplicateBoard(
  b: Board,
  doc: BoardDocument | undefined,
  ctx: { id: BoardId; accountId: AccountId; now: Instant },
): { board: Board; document: BoardDocument } {
  assertLive(b);
  const board: Board = {
    ...b,
    id: ctx.id,
    title: copyTitle(b.title),
    scope: 'individual',
    created_by: ctx.accountId,
    created_at: ctx.now,
    updated_at: ctx.now,
    last_opened_at: null,
    sync_room_id: null,
    version: 1,
    archived_at: null,
    deleted_at: null,
  };
  const document: BoardDocument = doc ? { ...structuredClone(doc), id: ctx.id, updated_at: ctx.now } : emptyDocument(ctx.id, ctx.now);
  return { board, document };
}
