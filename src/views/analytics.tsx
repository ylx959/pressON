'use client';

import { ChartLine } from 'lucide-react';
import { useState } from 'react';
import { Metric, QuadrantMix } from '@/components/analytics/Metric';
import { Segmented } from '@/components/global/Chip';
import { EmptyState, Spinner } from '@/components/global/EmptyState';
import { PageHeader, TopBar } from '@/components/global/TopBar';
import { useData } from '@/hooks/useData';
import { MIN_FINISHED } from '@/server/algorithms/analytics';

const WINDOWS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
] as const;

function hours(h: number | null): string {
  if (h === null) return '—';
  return h < 48 ? `${Math.round(h * 10) / 10}h` : `${Math.round((h / 24) * 10) / 10}d`;
}

export function Analytics() {
  const [win, setWin] = useState<'7' | '30' | '90'>('30');
  const data = useData((c) => c.getAnalytics(Number(win)), [win]);

  let body;
  if (data.status === 'loading') body = <Spinner />;
  else if (data.status === 'error') body = <EmptyState title="Couldn't load analytics." body={data.error.message} />;
  else {
    const a = data.data;
    body = (
      <div className="flex flex-col gap-4">
        {!a.enoughData && (
          <p role="status" className="rounded-lg bg-surface-subtle px-4 py-3 text-body-sm font-normal text-text-secondary-on-subtle">
            Rates need at least {MIN_FINISHED} finished tasks in this period — you have {a.finished}. Keep going.
          </p>
        )}
        <div className="grid grid-cols-4 gap-3">
          <Metric label="Completed" value={a.completed} note={`${a.cancelled} cancelled`} />
          <Metric
            label="Completion rate"
            value={a.enoughData && a.completionRate !== null ? `${Math.round(a.completionRate * 100)}%` : '—'}
            note="Completed ÷ finished"
          />
          <Metric label="Median cycle time" value={hours(a.medianCycleHours)} note="Start to completion, pauses included" />
          <Metric
            label="Escalations"
            value={a.escalations}
            note="“Schedule” tasks that became urgent"
          />
        </div>
        <QuadrantMix counts={a.completedByQuadrant} />
        <section aria-labelledby="value-h" className="rounded-xl p-5 inset-shadow-hairline">
          <h2 id="value-h" className="mb-1 text-title font-medium">
            Value calibration
          </h2>
          <p className="text-body-sm font-normal text-text-secondary">
            {a.valueReviewed === 0 || a.valueBias === null
              ? 'Set an expected value on tasks and review it when you finish to see how well you predict value.'
              : a.valueBias === 0
                ? `Across ${a.valueReviewed} reviewed tasks, delivered value matched what you expected.`
                : `Across ${a.valueReviewed} reviewed tasks, delivered value was ${Math.abs(a.valueBias)} points ${a.valueBias < 0 ? 'lower' : 'higher'} than expected on average.`}
          </p>
        </section>
      </div>
    );
  }

  return (
    <>
      <TopBar icon={ChartLine} crumbs={['Analytics']} />
      <PageHeader title="How your work is going" meta="Only you can see this.">
        <Segmented label="Period" value={win} options={WINDOWS} onChange={setWin} />
      </PageHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">{body}</div>
    </>
  );
}
