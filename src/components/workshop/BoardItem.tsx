'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { editedLabel, type BoardLayout } from '@/features/workshop/boards';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { getClient, type BoardWithProject } from '@/lib/data-client';
import type { Instant, TimeZoneId } from '@/types';
import { cn } from '@/utils/cn';
import { BoardThumbnail, BoardTitleInput, ProjectTag, VisibilityTag } from './BoardBits';
import { BoardMenu, type BoardMenuState } from './BoardMenu';
import { MoveBoardDialog } from './MoveBoardDialog';

/** Shared columns so every list row (and the header above them) lines up. */
export const BOARD_ROW_GRID =
  'grid items-center gap-4 grid-cols-[48px_minmax(0,1fr)_auto_32px] md:grid-cols-[48px_minmax(0,1fr)_88px_136px_32px] lg:grid-cols-[48px_minmax(0,1fr)_88px_minmax(0,180px)_136px_32px]';

/**
 * One board in the Workshop list: a long rounded row, or a thumbnail card in grid
 * mode. The title is a stretched link, so the whole item opens the board while the
 * ⋯ menu stays its own control. F2 renames, Delete arms the delete button.
 */
export function BoardItem({
  board,
  layout,
  now,
  tz,
  highlighted,
  index,
  onDuplicated,
}: {
  board: BoardWithProject;
  /** Position in the list; staggers the entrance animation. */
  index: number;
  layout: BoardLayout;
  now: Instant;
  tz: TimeZoneId;
  highlighted: boolean;
  onDuplicated: (id: string) => void;
}) {
  const router = useRouter();
  const [renaming, setRenaming] = useState(false);
  const [moving, setMoving] = useState(false);
  const [menu, setMenu] = useState<BoardMenuState>('closed');
  const href = `/workshop/${board.id}`;
  const fullTime = new Intl.DateTimeFormat('en-US', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(board.updated_at));

  const rename = async (title: string) => {
    await getClient().renameBoard(board.id, board.version, title);
    toast('Board renamed.');
  };

  const duplicate = async () => {
    try {
      const copy = await getClient().duplicateBoard(board.id);
      toast('Board duplicated.');
      onDuplicated(copy.id);
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  const remove = async () => {
    try {
      const deleted = await getClient().deleteBoard(board.id, board.version);
      toast('Board moved to trash.', {
        action: { label: 'Undo', onClick: () => void getClient().restoreBoard(deleted.id, deleted.version).catch((e: unknown) => toast(errorMessage(e))) },
      });
    } catch (e) {
      toast(errorMessage(e));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === 'F2') {
      e.preventDefault();
      setRenaming(true);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      setMenu('delete');
    }
  };

  const title = renaming ? (
    <BoardTitleInput initial={board.title} onSave={rename} onDone={() => setRenaming(false)} />
  ) : (
    <Link
      href={href}
      title={board.title}
      onKeyDown={onKeyDown}
      className="min-w-0 truncate rounded-sm text-body-sm font-medium text-text-primary outline-none after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--focus-ring)]"
    >
      {board.title}
    </Link>
  );

  const menuEl = (
    <BoardMenu
      title={board.title}
      state={menu}
      onState={setMenu}
      onOpen={() => router.push(href)}
      onRename={() => setRenaming(true)}
      onDuplicate={() => void duplicate()}
      onMove={() => setMoving(true)}
      onDelete={remove}
      className={layout === 'grid' ? 'absolute top-3 right-3' : undefined}
    />
  );

  return (
    <li
      id={`board-${board.id}`}
      style={{ '--i': index } as CSSProperties}
      className={cn(
        'group relative animate-rise rounded-lg bg-surface-panel inset-shadow-hairline transition-[box-shadow,background-color,transform] duration-140 ease-out hover:inset-shadow-default active:scale-[0.995]',
        highlighted && 'inset-shadow-[inset_0_0_0_2px_var(--selection-ring)] hover:inset-shadow-[inset_0_0_0_2px_var(--selection-ring)]',
        menu !== 'closed' && 'z-20',
      )}
    >
      {layout === 'list' ? (
        <div className={cn(BOARD_ROW_GRID, 'h-14 pr-2 pl-2.5')}>
          <BoardThumbnail src={board.thumbnail} className="h-8 w-12 rounded-md transition-shadow duration-140 group-hover:inset-shadow-default" />
          <div className="flex min-w-0">{title}</div>
          <div className="max-md:hidden">
            <VisibilityTag scope={board.scope} />
          </div>
          <div className="min-w-0 max-lg:hidden">{board.project_name ? <ProjectTag name={board.project_name} /> : <span className="text-caption text-text-tertiary">—</span>}</div>
          <span title={fullTime} className="relative z-10 justify-self-end text-caption font-normal text-text-secondary tabular">
            {editedLabel(board.updated_at, now, tz)}
          </span>
          {menuEl}
        </div>
      ) : (
        <div className="flex flex-col p-1.5">
          <BoardThumbnail
            src={board.thumbnail}
            label
            className="aspect-[16/10] w-full rounded-md transition-shadow duration-140 group-hover:inset-shadow-default"
          />
          <div className="flex flex-col gap-2 px-1.5 pt-2.5 pb-1.5">
            <div className="flex min-w-0 pr-1">{title}</div>
            <div className="flex min-w-0 items-center gap-2">
              <VisibilityTag scope={board.scope} />
              {board.project_name && <ProjectTag name={board.project_name} />}
              <span title={fullTime} className="relative z-10 ml-auto shrink-0 text-caption font-normal text-text-secondary tabular">
                {editedLabel(board.updated_at, now, tz, true)}
              </span>
            </div>
          </div>
          <div
            className={cn(
              'opacity-0 transition-opacity duration-140 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100',
              menu !== 'closed' && 'opacity-100',
            )}
          >
            {menuEl}
          </div>
        </div>
      )}
      {moving && <MoveBoardDialog board={board} onClose={() => setMoving(false)} />}
    </li>
  );
}
