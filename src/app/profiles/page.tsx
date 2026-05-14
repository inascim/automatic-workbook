'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ProfileList } from '@/components/profile-list';
import { ProfileDialog } from '@/components/profile-form';

interface Profile {
  id: string;
  name: string;
  prompt: string;
  isDefault: boolean;
}

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/profiles');
      const data = await res.json();
      if (data.profiles) {
        setProfiles(data.profiles);
      }
    } catch {
      // Non-fatal — keep existing list
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Prompt Profiles</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage workbook generation prompts</p>
          </div>
          <div className="flex items-center gap-3">
            <a href="/" className="text-sm text-muted-foreground hover:underline">
              &larr; Back to workbooks
            </a>
            <ProfileDialog
              mode="create"
              onSaved={refresh}
              trigger={<Button>New Profile</Button>}
            />
          </div>
        </div>

        {loading && <p className="text-muted-foreground">Loading profiles...</p>}

        {!loading && profiles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-muted-foreground">No profiles yet. Create one to get started.</p>
          </div>
        )}

        {!loading && profiles.length > 0 && (
          <ProfileList profiles={profiles} onChanged={refresh} />
        )}
      </div>
    </main>
  );
}
