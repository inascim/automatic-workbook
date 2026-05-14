'use client';

import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProfileDialog, DeleteConfirmDialog } from '@/components/profile-form';

interface Profile {
  id: string;
  name: string;
  prompt: string;
  isDefault: boolean;
}

interface ProfileListProps {
  profiles: Profile[];
  onChanged: () => void;
}

export function ProfileList({ profiles, onChanged }: ProfileListProps) {
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    const res = await fetch(`/api/profiles/${deleteTarget.id}`, { method: 'DELETE' });
    const data = await res.json();

    if (!res.ok) {
      // Throw so DeleteConfirmDialog can display the error inline
      throw new Error(data.error ?? 'Failed to delete profile');
    }

    setDeleteTarget(null);
    onChanged();
  }

  if (profiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-muted-foreground">No profiles yet. Create one to get started.</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="flex flex-col gap-2 p-4 border rounded-lg bg-card"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium truncate">{profile.name}</span>
                {profile.isDefault && (
                  <Badge variant="secondary">Default</Badge>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <ProfileDialog
                  mode="edit"
                  profile={{ id: profile.id, name: profile.name, prompt: profile.prompt }}
                  onSaved={onChanged}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Edit profile"
                      aria-label={`Edit ${profile.name}`}
                    >
                      <Pencil />
                    </Button>
                  }
                />

                <Button
                  variant="ghost"
                  size="icon-sm"
                  title={profile.isDefault ? 'Cannot delete the default profile' : 'Delete profile'}
                  aria-label={`Delete ${profile.name}`}
                  disabled={profile.isDefault}
                  onClick={() => setDeleteTarget(profile)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>

            <p className="text-sm text-muted-foreground line-clamp-2">
              {profile.prompt.slice(0, 100)}{profile.prompt.length > 100 ? '…' : ''}
            </p>
          </div>
        ))}
      </div>

      {deleteTarget && (
        <DeleteConfirmDialog
          open={true}
          profileName={deleteTarget.name}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
