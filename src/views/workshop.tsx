'use client';

import { Share2, Shapes } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { TopBar } from '@/components/global/TopBar';
import { BoardCanvas } from '@/components/workshop/BoardCanvas';

/**
 * Workshop: Miro-style whiteboard. Scaffold only — layout and controls are in place,
 * board objects, sync and presence are not implemented yet.
 */
export function Workshop() {
  return (
    <>
      <TopBar
        icon={Shapes}
        crumbs={['Workshop', 'Untitled board']}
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
