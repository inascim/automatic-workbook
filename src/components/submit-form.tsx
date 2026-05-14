'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import type { JobState } from '@/hooks/use-jobs';

interface Profile {
  id: string;
  name: string;
  isDefault: boolean;
}

interface SubmitFormProps {
  onJobsCreated: (jobs: JobState[]) => void;
}

export function SubmitForm({ onJobsCreated }: SubmitFormProps) {
  const [urlText, setUrlText] = useState('');
  const [transcriptProvider, setTranscriptProvider] = useState('youtube-captions');
  const [aiProvider, setAiProvider] = useState('claude');
  const [profileId, setProfileId] = useState('');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fetch profiles on mount
  useEffect(() => {
    fetch('/api/profiles')
      .then(r => r.json())
      .then(data => {
        if (data.profiles) {
          setProfiles(data.profiles);
          const def = data.profiles.find((p: Profile) => p.isDefault);
          if (def) setProfileId(def.id);
        }
      })
      .catch(() => {/* profiles load failure is non-fatal */});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const urls = urlText
      .split('\n')
      .map(u => u.trim())
      .filter(u => u.length > 0);

    if (urls.length === 0) {
      setSubmitError('Please enter at least one YouTube URL.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls, transcriptProvider, aiProvider, profileId: profileId || undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error ?? 'Submission failed');
        return;
      }

      onJobsCreated(data.jobs);
      setUrlText('');
    } catch {
      setSubmitError('Network error — could not reach the server.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium" htmlFor="url-input">
          YouTube URL(s)
        </label>
        <Textarea
          id="url-input"
          placeholder="Paste one YouTube URL per line"
          value={urlText}
          onChange={e => setUrlText(e.target.value)}
          rows={4}
          className="resize-none font-mono text-sm"
          disabled={isSubmitting}
        />
      </div>

      <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
        <CollapsibleTrigger className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors py-1">
          {isAdvancedOpen ? '▾' : '▸'} Advanced options
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-3 pt-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">Transcript provider</label>
            <Select value={transcriptProvider} onValueChange={v => { if (v) setTranscriptProvider(v); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="youtube-captions">YouTube Captions</SelectItem>
                <SelectItem value="whisper">OpenAI Whisper</SelectItem>
                <SelectItem value="gemini">Gemini (Audio)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">AI provider</label>
            <Select value={aiProvider} onValueChange={v => { if (v) setAiProvider(v); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="claude">Claude (Anthropic)</SelectItem>
                <SelectItem value="openai">GPT-4o (OpenAI)</SelectItem>
                <SelectItem value="gemini">Gemini (Google)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {profiles.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium">Prompt profile</label>
              <Select value={profileId} onValueChange={v => { if (v) setProfileId(v); }}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}{p.isDefault ? ' (default)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>

      {submitError && (
        <p className="text-sm text-destructive">{submitError}</p>
      )}

      <Button type="submit" disabled={isSubmitting || urlText.trim().length === 0}>
        {isSubmitting ? 'Submitting…' : 'Generate Workbook'}
      </Button>
    </form>
  );
}
