import { Suspense } from 'react';
import { Overview } from '@/views/overview';

export default function OverviewPage() {
  return (
    <Suspense>
      <Overview />
    </Suspense>
  );
}
