import { Suspense } from 'react';
import { WorkshopBoard } from '@/views/workshop';

export default async function WorkshopBoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <WorkshopBoard id={id} />
    </Suspense>
  );
}
