import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { TaskEditorProvider } from '@/features/tasks/components/TaskEditor';
import { Sidebar } from './Sidebar';

/** Frosted outer frame + sidebar + white main panel (design-system §12.1). */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TaskEditorProvider>
      <div className="min-w-[1024px] p-3">
        <div className="flex h-[calc(100dvh-24px)] overflow-hidden rounded-2xl bg-sidebar inset-shadow-shell">
          <Sidebar />
          <main className="my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-surface-panel p-3">
            {children}
          </main>
        </div>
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
