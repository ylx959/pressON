import type { Quadrant } from '@/types';

export { QUADRANTS } from '@/types';

export function isImportant(q: Quadrant): boolean {
  return q === 'important_urgent' || q === 'important_not_urgent';
}

export function isUrgent(q: Quadrant): boolean {
  return q === 'important_urgent' || q === 'not_important_urgent';
}

/** Short code used for design tokens (`q1`…`q4`). */
export function quadrantCode(q: Quadrant): 'q1' | 'q2' | 'q3' | 'q4' {
  switch (q) {
    case 'important_urgent':
      return 'q1';
    case 'important_not_urgent':
      return 'q2';
    case 'not_important_urgent':
      return 'q3';
    case 'not_important_not_urgent':
      return 'q4';
  }
}
