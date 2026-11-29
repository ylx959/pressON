'use client';

import { Maximize, Minus, Plus, StickyNote } from 'lucide-react';
import { useState } from 'react';
import { BoardToolbar, type BoardTool } from './BoardToolbar';

const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

/**
 * Board canvas scaffold: infinite dotted surface, tool rail and zoom controls.
 * Objects, pan/zoom gestures, sync and presence come later (spec §8, §13).
 */
export function BoardCanvas() {
  const [tool, setTool] = useState<BoardTool>('select');
  const [zoom, setZoom] = useState(1);
  const step = (dir: 1 | -1) => {
    const i = ZOOM_STEPS.indexOf(zoom);
    setZoom(ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, i + dir))]!);
  };
  const dot = 20 * zoom;

  return (
    <div
      aria-label="Board canvas"
      className="relative min-h-0 flex-1 overflow-hidden bg-surface-sunken"
      style={{
        backgroundImage: 'radial-gradient(circle, var(--border-strong) 1px, transparent 1.2px)',
        backgroundSize: `${dot}px ${dot}px`,
      }}
    >
      <BoardToolbar tool={tool} onTool={setTool} />

      {/* Empty-board hint */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-q3-bg text-q3-ink">
            <StickyNote className="size-5" strokeWidth={1.5} />
          </span>
          <p className="text-title font-medium">This board is empty.</p>
          <p className="max-w-xs text-body-sm font-normal text-text-secondary">
            Sticky notes, shapes, connectors and frames are on the way.
          </p>
        </div>
      </div>

      {/* Zoom controls */}
      <div className="absolute right-4 bottom-4 z-10 flex items-center gap-0.5 rounded-xl bg-surface-raised p-1 shadow-popover">
        <button type="button" aria-label="Zoom out" onClick={() => step(-1)} className="flex size-8 items-center justify-center rounded-md text-icon-default hover:bg-surface-subtle">
          <Minus className="size-4" strokeWidth={1.5} />
        </button>
        <button type="button" onClick={() => setZoom(1)} className="h-8 w-14 rounded-md text-caption tabular hover:bg-surface-subtle" aria-label="Reset zoom">
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" aria-label="Zoom in" onClick={() => step(1)} className="flex size-8 items-center justify-center rounded-md text-icon-default hover:bg-surface-subtle">
          <Plus className="size-4" strokeWidth={1.5} />
        </button>
        <span className="mx-0.5 h-5 w-px bg-border-default" aria-hidden />
        <button type="button" aria-label="Fit to screen" onClick={() => setZoom(1)} className="flex size-8 items-center justify-center rounded-md text-icon-default hover:bg-surface-subtle">
          <Maximize className="size-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
