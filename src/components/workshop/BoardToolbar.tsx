'use client';

import {
  Frame,
  Image as ImageIcon,
  MessageSquare,
  MousePointer2,
  Redo2,
  Shapes,
  Spline,
  StickyNote,
  Type,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/utils/cn';

export type BoardTool = 'select' | 'sticky' | 'text' | 'shape' | 'connector' | 'image' | 'frame' | 'comment';

/** Workshop v1 tool set (spec §13.1). */
export const TOOLS: ReadonlyArray<{ id: BoardTool; label: string; icon: LucideIcon; key: string }> = [
  { id: 'select', label: 'Select', icon: MousePointer2, key: 'V' },
  { id: 'sticky', label: 'Sticky note', icon: StickyNote, key: 'S' },
  { id: 'text', label: 'Text', icon: Type, key: 'T' },
  { id: 'shape', label: 'Shape', icon: Shapes, key: 'R' },
  { id: 'connector', label: 'Connector', icon: Spline, key: 'L' },
  { id: 'image', label: 'Image', icon: ImageIcon, key: 'I' },
  { id: 'frame', label: 'Frame', icon: Frame, key: 'F' },
  { id: 'comment', label: 'Comment', icon: MessageSquare, key: 'C' },
];

const comingSoon = () => toast('Board editing is coming soon.');

function RailButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onClick}
      className={cn(
        'flex size-9 items-center justify-center rounded-md transition-colors duration-140 [&_svg]:size-[18px]',
        active ? 'bg-surface-inverse text-text-inverse' : 'text-icon-default hover:bg-surface-subtle',
      )}
    >
      {children}
    </button>
  );
}

/** Floating vertical tool rail on the left edge of the canvas (Miro-style). */
export function BoardToolbar({ tool, onTool }: { tool: BoardTool; onTool: (t: BoardTool) => void }) {
  return (
    <div className="absolute top-1/2 left-4 z-10 flex -translate-y-1/2 flex-col gap-2">
      <div role="toolbar" aria-label="Board tools" aria-orientation="vertical" className="flex flex-col gap-0.5 rounded-xl bg-surface-raised p-1 shadow-popover">
        {TOOLS.map(({ id, label, icon: Icon, key }) => (
          <RailButton
            key={id}
            label={`${label} (${key})`}
            active={tool === id}
            onClick={() => {
              onTool(id);
              if (id !== 'select') comingSoon();
            }}
          >
            <Icon strokeWidth={1.5} />
          </RailButton>
        ))}
      </div>
      <div className="flex flex-col gap-0.5 rounded-xl bg-surface-raised p-1 shadow-popover">
        <RailButton label="Undo" onClick={comingSoon}>
          <Undo2 strokeWidth={1.5} />
        </RailButton>
        <RailButton label="Redo" onClick={comingSoon}>
          <Redo2 strokeWidth={1.5} />
        </RailButton>
      </div>
    </div>
  );
}
