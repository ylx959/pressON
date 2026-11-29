'use client';

import { Download, RotateCcw, Settings as SettingsIcon } from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { EmptyState, Spinner } from '@/components/global/EmptyState';
import { Field, Select, TextInput } from '@/components/global/Field';
import { PageHeader, TopBar } from '@/components/global/TopBar';
import { ClearDataDialog } from '@/components/settings/ClearDataDialog';
import { formatDateTime } from '@/features/tasks/format';
import { errorMessage } from '@/features/tasks/hooks/useTaskActions';
import { useData } from '@/hooks/useData';
import { getClient } from '@/lib/data-client';
import { SOFT_DELETE_DAYS } from '@/server/services';
import type { Account } from '@/types';

interface TrashItem {
  kind: 'Task' | 'Board';
  id: string;
  title: string;
  version: number;
  deleted_at: string;
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[260px_minmax(0,560px)] gap-8 border-b border-border-hairline py-8 first:pt-2 last:border-0">
      <div>
        <h2 className="text-title font-medium">{title}</h2>
        {description && <p className="mt-1 text-body-sm font-normal text-text-secondary">{description}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

async function downloadExport() {
  try {
    const bundle = await getClient().exportData();
    const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `press-on-export-${bundle.exported_at.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Export downloaded.');
  } catch (e) {
    toast(errorMessage(e));
  }
}

function ProfileForm({ account }: { account: Account }) {
  const zones = useMemo(() => {
    const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
    return all.includes(account.timezone) ? all : [account.timezone, ...all];
  }, [account.timezone]);
  const [name, setName] = useState(account.display_name);
  const [tz, setTz] = useState(account.timezone);
  const [week, setWeek] = useState<1 | 7>(account.week_starts_on);
  const [error, setError] = useState<string>();
  const dirty = name !== account.display_name || tz !== account.timezone || week !== account.week_starts_on;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(undefined);
    try {
      await getClient().updateAccount(account.version, { display_name: name, timezone: tz, week_starts_on: week });
      toast('Settings saved.');
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Field label="Display name" htmlFor="s-name" error={error}>
        <TextInput id="s-name" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Time zone" htmlFor="s-tz" hint="Dates and times show in this zone.">
          <Select id="s-tz" value={tz} onChange={(e) => setTz(e.target.value)}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll('_', ' ')}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Week starts on" htmlFor="s-week">
          <Select id="s-week" value={week} onChange={(e) => setWeek(Number(e.target.value) as 1 | 7)}>
            <option value={1}>Monday</option>
            <option value={7}>Sunday</option>
          </Select>
        </Field>
      </div>
      <div>
        <Button variant="primary" type="submit" disabled={!dirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

export function Settings() {
  const [clearing, setClearing] = useState(false);
  const data = useData(async (c) => {
    const [account, tasks, boards] = await Promise.all([
      c.getAccount(),
      c.listTasks({ includeDeleted: true }),
      c.listBoards({ includeDeleted: true }),
    ]);
    const trash: TrashItem[] = [
      ...tasks.filter((t) => t.deleted_at).map((t) => ({ kind: 'Task' as const, id: t.id, title: t.title, version: t.version, deleted_at: t.deleted_at! })),
      ...boards.filter((b) => b.deleted_at).map((b) => ({ kind: 'Board' as const, id: b.id, title: b.title, version: b.version, deleted_at: b.deleted_at! })),
    ].sort((a, b) => b.deleted_at.localeCompare(a.deleted_at));
    return { account, trash };
  });

  let body;
  if (data.status === 'loading') body = <Spinner />;
  else if (data.status === 'error') body = <EmptyState title="Couldn't load settings." body={data.error.message} />;
  else {
    const { account, trash } = data.data;
    body = (
      <>
        <Section title="Profile" description="You're using Press On as a guest. Your data stays in this browser on this device.">
          <ProfileForm key={account.version} account={account} />
        </Section>

        <Section title="Trash" description={`Deleted tasks and boards stay here for ${SOFT_DELETE_DAYS} days, then are removed for good.`}>
          {trash.length === 0 ? (
            <p className="text-body-sm font-normal text-text-secondary">Trash is empty.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {trash.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-lg px-3 py-2 inset-shadow-hairline">
                  <span className="w-12 shrink-0 text-caption font-normal text-text-secondary">{t.kind}</span>
                  <span className="min-w-0 flex-1 truncate text-body-sm">{t.title}</span>
                  <span className="text-caption font-normal text-text-secondary">Deleted {formatDateTime(t.deleted_at, account.timezone, false)}</span>
                  <Button
                    size="sm"
                    onClick={() =>
                      (t.kind === 'Board' ? getClient().restoreBoard(t.id, t.version) : getClient().restoreTask(t.id, t.version))
                        .then(() => toast(`${t.kind} restored.`))
                        .catch((e: unknown) => toast(errorMessage(e)))
                    }
                  >
                    <RotateCcw strokeWidth={1.5} /> Restore
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Your data" description="Export a JSON copy any time. A future signed-in version will be able to import it.">
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadExport}>
              <Download strokeWidth={1.5} /> Export JSON
            </Button>
            <Button variant="danger" onClick={() => setClearing(true)}>
              Clear local data…
            </Button>
          </div>
        </Section>
        {clearing && <ClearDataDialog onClose={() => setClearing(false)} onExport={downloadExport} />}
      </>
    );
  }

  return (
    <>
      <TopBar icon={SettingsIcon} crumbs={['Settings']} />
      <PageHeader title="Settings" />
      <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">{body}</div>
    </>
  );
}
