'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/global/Button';
import { Dialog } from '@/components/global/Dialog';
import { Field, TextInput } from '@/components/global/Field';
import { getClient } from '@/lib/data-client';

const WORD = 'clear';

/**
 * The only irreversible action in the app (gate-0 §10.1): explain what goes, offer an
 * export first, and require typing the word before the button enables.
 */
export function ClearDataDialog({ onClose, onExport }: { onClose: () => void; onExport: () => void }) {
  const [typed, setTyped] = useState('');
  const ok = typed.trim().toLowerCase() === WORD;

  const clear = async () => {
    await getClient().clearAll();
    toast('All local data was cleared.');
    onClose();
  };

  return (
    <Dialog
      open
      role="alertdialog"
      onClose={onClose}
      title="Clear all local data?"
      footer={
        <>
          <Button variant="ghost" className="mr-auto" onClick={onExport}>
            Export first
          </Button>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="danger" disabled={!ok} onClick={clear}>
            Clear data
          </Button>
        </>
      }
    >
      <p className="mb-4 text-body-sm font-normal text-text-secondary">
        This permanently deletes every task, project, event, planned block and their history from this browser. It skips the
        trash and cannot be undone.
      </p>
      <Field label={`Type “${WORD}” to confirm`} htmlFor="clear-confirm">
        <TextInput id="clear-confirm" autoFocus autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </Field>
    </Dialog>
  );
}
