import { Suspense } from 'react';
import { Workshop } from '@/views/workshop';

export default function WorkshopPage() {
  return (
    <Suspense>
      <Workshop />
    </Suspense>
  );
}
