import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { TaskEditorProvider } from './TaskEditor';

/**
 * Full-bleed web layout (Savee / Miro): the sidebar runs edge to edge at full height and
 * the page fills the rest of the viewport. No outer canvas, no card-inside-a-card.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TaskEditorProvider>
      <div className="flex h-dvh min-w-[1024px] bg-surface-panel">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
      <Toaster
        position="bottom-center"
        toastOptions={{
          className: '!rounded-lg !bg-surface-inverse !text-text-inverse !text-body-sm !font-medium !border-0 !shadow-popover',
        }}
      />
    </TaskEditorProvider>
  );
}
