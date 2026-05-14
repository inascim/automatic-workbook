'use client';

import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

// ---------------------------------------------------------------------------
// ProfileDialog — create or edit a profile inside a @base-ui Dialog
// ---------------------------------------------------------------------------

interface ProfileDialogProps {
  mode: 'create' | 'edit';
  profile?: { id: string; name: string; prompt: string };
  onSaved: () => void;
  trigger: React.ReactNode;
}

export function ProfileDialog({ mode, profile, onSaved, trigger }: ProfileDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(profile?.name ?? '');
  const [prompt, setPrompt] = useState(profile?.prompt ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (isOpen) {
      // Reset fields to latest profile values when opening
      setName(profile?.name ?? '');
      setPrompt(profile?.prompt ?? '');
      setError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const url = mode === 'create' ? '/api/profiles' : `/api/profiles/${profile!.id}`;
      const method = mode === 'create' ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, prompt }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'An error occurred');
        return;
      }

      setOpen(false);
      onSaved();
    } catch {
      setError('Network error — please try again');
    } finally {
      setSaving(false);
    }
  }

  const title = mode === 'create' ? 'New Profile' : 'Edit Profile';
  const submitLabel = mode === 'create' ? 'Create' : 'Save';

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger render={trigger as React.ReactElement} />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background border rounded-xl p-6 w-full max-w-lg z-50 shadow-lg">
          <Dialog.Title className="text-lg font-semibold mb-1">{title}</Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground mb-4">
            {mode === 'create'
              ? 'Create a new prompt profile for workbook generation.'
              : 'Update the profile name or prompt.'}
          </Dialog.Description>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-name" className="text-sm font-medium">
                Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={100}
                placeholder="e.g. Concise Summary"
                className="flex w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-prompt" className="text-sm font-medium">
                Prompt
              </label>
              <Textarea
                id="profile-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                required
                minLength={10}
                rows={6}
                placeholder="Describe how the workbook should be generated..."
              />
            </div>

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 mt-2">
              <Dialog.Close render={<Button type="button" variant="outline">Cancel</Button>} />
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : submitLabel}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ---------------------------------------------------------------------------
// DeleteConfirmDialog — @base-ui AlertDialog for delete confirmation
// ---------------------------------------------------------------------------

interface DeleteConfirmDialogProps {
  open: boolean;
  profileName: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DeleteConfirmDialog({
  open,
  profileName,
  onConfirm,
  onCancel,
}: DeleteConfirmDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setError(null);
    setDeleting(true);
    try {
      await onConfirm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete profile';
      setError(msg);
    } finally {
      setDeleting(false);
    }
  }

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) {
      setError(null);
      onCancel();
    }
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 bg-black/50 z-40" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background border rounded-xl p-6 w-full max-w-md z-50 shadow-lg">
          <AlertDialog.Title className="text-lg font-semibold">
            Delete &ldquo;{profileName}&rdquo;?
          </AlertDialog.Title>
          <AlertDialog.Description className="text-sm text-muted-foreground mt-1">
            This action cannot be undone.
          </AlertDialog.Description>

          {error && (
            <p className="text-sm text-destructive mt-3" role="alert">
              {error}
            </p>
          )}

          <div className="flex gap-2 justify-end mt-4">
            <AlertDialog.Close render={<Button variant="outline" disabled={deleting}>Cancel</Button>} />
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
