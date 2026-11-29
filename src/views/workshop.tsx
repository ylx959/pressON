'use client';

import { ChevronDown, LayoutGrid, List, Plus, Search, Share2, Shapes } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { EmptyState } from '@/components/global/EmptyState';
import { PageHeader, TopBar } from '@/components/global/TopBar';
import { BoardThumbnail, BoardTitleInput } from '@/components/workshop/BoardBits';
import { BoardCanvas } from '@/components/workshop/BoardCanvas';
import { BOARD_ROW_GRID, BoardItem } from '@/components/workshop/BoardItem';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import {
  LAYOUT_STORAGE_KEY,
  LIST_QUERY_STORAGE_KEY,
  SINCE_OPTIONS,
  SORT_OPTIONS,
  applyBoardQuery,
  boardQueryString,
  hasFilters,
  readBoardQuery,
  type BoardLayout,
  type BoardQuery,
  type BoardSince,
  type BoardSort,
} from '@/features/workshop/boards';
import { useData, useNow } from '@/hooks/useData';
import { getClient } from '@/lib/data-client';
import { cn } from '@/utils/cn';

function readStorage(store: 'local' | 'session', key: string): string | null {
  try {
    return (store === 'local' ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(store: 'local' | 'session', key: string, value: string) {
  try {
    (store === 'local' ? localStorage : sessionStorage).setItem(key, value);
  } catch {
    // Storage blocked: the preference just isn't remembered.
  }
}

/** Shows the skeleton only when loading takes longer than 300ms. */
function useDelayed(active: boolean, ms = 300): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setShown(true), ms);
    return () => {
      clearTimeout(t);
      setShown(false);
    };
  }, [active, ms]);
  return active && shown;
}

async function createAndOpen(router: ReturnType<typeof useRouter>) {
  try {
    const board = await getClient().createBoard();
    router.push(`/workshop/${board.id}?rename=1`);
  } catch (e) {
    toast(errorMessage(e));
  }
}

// ---- /workshop: board list ---------------------------------------------------------

export function Workshop() {
  const router = useRouter();
  const params = useSearchParams();
  const now = useNow(60_000).toISOString();
  const [savedLayout, setSavedLayout] = useState<BoardLayout | null>(null);
  const query = readBoardQuery(params, savedLayout);
  const [search, setSearch] = useState(query.q);
  const [highlight, setHighlight] = useState<string | null>(null);
  const data = useData(async (c) => {
    const [account, boards] = await Promise.all([c.getAccount(), c.listBoards()]);
    return { tz: account.timezone, boards };
  });
  const showSkeleton = useDelayed(data.status === 'loading');

  // Remember the last layout across visits.
  useEffect(() => {
    const saved = readStorage('local', LAYOUT_STORAGE_KEY);
    // Restoring a browser-only preference after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === 'grid' || saved === 'list') setSavedLayout(saved);
  }, []);

  // Let the canvas breadcrumb come back to the same filters.
  const qs = boardQueryString(query);
  useEffect(() => writeStorage('session', LIST_QUERY_STORAGE_KEY, qs), [qs]);

  const update = (patch: Partial<BoardQuery>) => {
    const next = { ...query, ...patch };
    if (patch.layout) {
      writeStorage('local', LAYOUT_STORAGE_KEY, patch.layout);
      setSavedLayout(patch.layout);
    }
    router.replace(`/workshop${boardQueryString(next)}`, { scroll: false });
  };

  // Search updates the URL 150ms after typing stops.
  const updateRef = useRef(update);
  useEffect(() => {
    updateRef.current = update;
  });
  useEffect(() => {
    if (search === query.q) return;
    const t = setTimeout(() => updateRef.current({ q: search }), 150);
    return () => clearTimeout(t);
  }, [search, query.q]);

  // Bring a freshly duplicated board into view and mark it for a moment.
  useEffect(() => {
    if (!highlight) return;
    document.getElementById(`board-${highlight}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const t = setTimeout(() => setHighlight(null), 2000);
    return () => clearTimeout(t);
  }, [highlight, data.status]);

  const newBoard = (
    <Button variant="primary" onClick={() => void createAndOpen(router)}>
      <Plus strokeWidth={1.75} /> New board
    </Button>
  );

  const clearFilters = () => {
    setSearch('');
    update({ since: 'any', q: '' });
  };

  let body;
  if (data.status === 'loading') {
    body = showSkeleton ? <BoardSkeleton layout={query.layout} /> : null;
  } else if (data.status === 'error') {
    body = (
      <EmptyState
        title="Couldn't load your boards."
        body={data.error.message}
        action={<Button onClick={() => window.location.reload()}>Reload</Button>}
      />
    );
  } else if (data.data.boards.length === 0) {
    body = <WorkshopEmpty action={newBoard} />;
  } else {
    const { boards, tz } = data.data;
    const shown = applyBoardQuery(boards, query, now, tz);
    body = (
      <>
        {hasFilters(query) && (
          <p className="mb-3 flex items-center gap-2 text-caption font-normal text-text-secondary" role="status">
            Showing {shown.length} of {boards.length} {boards.length === 1 ? 'board' : 'boards'}
            <button type="button" onClick={clearFilters} className="font-medium text-link-fg hover:underline">
              Clear filters
            </button>
          </p>
        )}
        {shown.length === 0 ? (
          <EmptyState title="No boards match these filters." action={<Button onClick={clearFilters}>Clear filters</Button>} />
        ) : (
          <>
            {query.layout === 'list' && (
              <div aria-hidden className={cn(BOARD_ROW_GRID, 'mb-1.5 h-6 pr-2 pl-2.5 text-caption font-normal text-text-tertiary')}>
                <span />
                <span>Name</span>
                <span className="max-md:hidden">Access</span>
                <span className="max-lg:hidden">Project</span>
                <span className="justify-self-end">Last edited</span>
                <span />
              </div>
            )}
            <ul
              aria-label="Boards"
              className={cn(
                query.layout === 'list' ? 'flex flex-col gap-1.5' : 'grid grid-cols-[repeat(auto-fill,minmax(264px,1fr))] gap-4',
              )}
            >
              {shown.map((b, i) => (
                <BoardItem
                  key={b.id}
                  board={b}
                  index={i}
                  layout={query.layout}
                  now={now}
                  tz={tz}
                  highlighted={b.id === highlight}
                  onDuplicated={setHighlight}
                />
              ))}
            </ul>
          </>
        )}
      </>
    );
  }

  return (
    <>
      <TopBar icon={Shapes} crumbs={['Workshop']} actions={newBoard} />
      <PageHeader
        title="Boards"
        meta={
          data.status === 'ready' ? (
            <span className="tabular">
              {data.data.boards.length} {data.data.boards.length === 1 ? 'board' : 'boards'} · saved on this device
            </span>
          ) : undefined
        }
      />
      {(data.status !== 'ready' || data.data.boards.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 px-8 pb-5">
          <label className="relative flex min-w-56 flex-1 items-center md:max-w-80">
            <span className="sr-only">Search boards</span>
            <Search aria-hidden strokeWidth={1.5} className="pointer-events-none absolute left-2.5 size-4 text-icon-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search boards"
              className="h-8 w-full rounded-md bg-surface-panel pr-2.5 pl-8 text-body-sm text-text-primary inset-shadow-default transition-shadow duration-140 placeholder:text-text-tertiary hover:inset-shadow-strong"
            />
          </label>
          <div className="w-44">
            <ToolbarSelect aria-label="Last edited" value={query.since} onChange={(e) => update({ since: e.target.value as BoardSince })}>
              {SINCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.value === 'any' ? 'Edited any time' : `Edited ${o.label.toLowerCase()}`}
                </option>
              ))}
            </ToolbarSelect>
          </div>
          <div className="w-48">
            <ToolbarSelect aria-label="Sort by" value={query.sort} onChange={(e) => update({ sort: e.target.value as BoardSort })}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  Sort by {o.label.toLowerCase()}
                </option>
              ))}
            </ToolbarSelect>
          </div>
          <div className="ml-auto">
            <LayoutToggle value={query.layout} onChange={(layout) => update({ layout })} />
          </div>
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">{body}</div>
    </>
  );
}

/** First visit: copy on the left, a faint stack of empty boards on the right (no centered hero). */
function WorkshopEmpty({ action }: { action: ReactNode }) {
  return (
    <section className="grid items-center gap-10 rounded-xl bg-surface-subtle px-10 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex max-w-sm flex-col items-start gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-surface-panel text-icon-default inset-shadow-hairline">
          <Shapes aria-hidden strokeWidth={1.5} className="size-5" />
        </span>
        <h2 className="text-title-lg font-medium">No boards yet.</h2>
        <p className="text-body-sm font-normal text-text-secondary-on-subtle">
          A board is an open canvas for sketching ideas, mapping a project, or running a retro. Link it to a project whenever it belongs to
          one.
        </p>
        <div className="mt-2">{action}</div>
      </div>
      <div aria-hidden className="relative h-48 max-md:hidden">
        <div className="absolute top-1 left-[12%] h-36 w-[58%] -rotate-3 opacity-60">
          <BoardThumbnail src={null} className="size-full rounded-lg" />
        </div>
        <div className="absolute top-9 left-[32%] h-36 w-[58%] rotate-2">
          <BoardThumbnail src={null} label className="size-full rounded-lg bg-surface-panel shadow-popover" />
        </div>
      </div>
    </section>
  );
}

/** Compact native select sized to the 32px toolbar row. */
function ToolbarSelect({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative flex">
      <select
        {...props}
        className="h-8 w-full appearance-none rounded-md bg-surface-panel pr-8 pl-3 text-body-sm text-text-primary inset-shadow-default transition-shadow duration-140 hover:inset-shadow-strong"
      >
        {children}
      </select>
      <ChevronDown aria-hidden strokeWidth={1.5} className="pointer-events-none absolute top-2 right-2.5 size-4 text-icon-muted" />
    </span>
  );
}

function LayoutToggle({ value, onChange }: { value: BoardLayout; onChange: (v: BoardLayout) => void }) {
  const options = [
    { value: 'list' as const, label: 'List view', Icon: List },
    { value: 'grid' as const, label: 'Grid view', Icon: LayoutGrid },
  ];
  return (
    <div role="radiogroup" aria-label="Layout" className="inline-flex rounded-md bg-surface-subtle p-0.5">
      {options.map(({ value: v, label, Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          aria-label={label}
          title={label}
          onClick={() => onChange(v)}
          className={cn(
            'flex size-7 items-center justify-center rounded-[5px] transition-[background-color,color,box-shadow] duration-140',
            value === v
              ? 'bg-surface-raised text-text-primary inset-shadow-hairline'
              : 'text-text-secondary-on-subtle hover:text-text-primary',
          )}
        >
          <Icon aria-hidden strokeWidth={1.5} className="size-4" />
        </button>
      ))}
    </div>
  );
}

function BoardSkeleton({ layout }: { layout: BoardLayout }) {
  return (
    <div
      role="status"
      aria-label="Loading boards"
      className={layout === 'list' ? 'flex flex-col gap-1.5' : 'grid grid-cols-[repeat(auto-fill,minmax(264px,1fr))] gap-4'}
    >
      {Array.from({ length: layout === 'list' ? 4 : 6 }, (_, i) => (
        <div
          key={i}
          className={cn(
            'animate-pulse rounded-lg bg-surface-subtle motion-reduce:animate-none',
            layout === 'list' ? 'h-14' : 'aspect-[16/12.5]',
          )}
        />
      ))}
    </div>
  );
}

// ---- /workshop/[id]: board canvas ----------------------------------------------------

export function WorkshopBoard({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const data = useData((c) => c.getBoard(id), [id]);
  const [renaming, setRenaming] = useState(params.get('rename') === '1');
  const [backHref, setBackHref] = useState('/workshop');

  useEffect(() => {
    // Return to the list with the filters the user left it with.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBackHref(`/workshop${readStorage('session', LIST_QUERY_STORAGE_KEY) ?? ''}`);
    void getClient().markBoardOpened(id);
  }, [id]);

  useEffect(() => {
    // `?rename=1` only seeds the first render; drop it so a reload doesn't reopen the editor.
    if (params.get('rename') === '1') router.replace(`/workshop/${id}`, { scroll: false });
  }, [params, router, id]);

  const crumbs = [{ label: 'Workshop', href: backHref }];

  if (data.status === 'loading') return <TopBar icon={Shapes} crumbs={[...crumbs, '']} />;
  if (data.status === 'error' || !data.data)
    return (
      <>
        <TopBar icon={Shapes} crumbs={[...crumbs, 'Not found']} />
        <EmptyState
          className="m-8"
          title={data.status === 'error' ? "Couldn't load this board." : "This board doesn't exist."}
          body={data.status === 'error' ? data.error.message : 'It may have been deleted.'}
          action={
            <Link href={backHref} className="text-body-sm font-medium text-link-fg hover:underline">
              Back to boards
            </Link>
          }
        />
      </>
    );

  const board = data.data;
  const title = renaming ? (
    <BoardTitleInput
      className="w-64"
      initial={board.title}
      onSave={async (t) => {
        await getClient().renameBoard(board.id, board.version, t);
        toast('Board renamed.');
      }}
      onDone={() => setRenaming(false)}
    />
  ) : (
    <button
      type="button"
      onClick={() => setRenaming(true)}
      title="Rename board"
      className="-mx-1.5 truncate rounded-md px-1.5 py-0.5 font-medium hover:bg-surface-subtle"
    >
      {board.title}
    </button>
  );

  return (
    <>
      <TopBar
        icon={Shapes}
        crumbs={[...crumbs, board.title]}
        current={title}
        actions={
          <Button onClick={() => toast('Sharing arrives with team accounts.')}>
            <Share2 strokeWidth={1.5} /> Share
          </Button>
        }
      />
      <BoardCanvas />
    </>
  );
}
