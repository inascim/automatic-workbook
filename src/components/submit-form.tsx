'use client';

import { useState, useEffect, useRef } from 'react';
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

type InputMode = 'youtube' | 'file';

const MODEL_OPTIONS: Record<string, { value: string; label: string }[]> = {
  claude: [
    { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku (fast)' },
    { value: 'claude-sonnet-4-5-20251001', label: 'Claude Sonnet (balanced)' },
    { value: 'claude-opus-4-5-20251001', label: 'Claude Opus (best quality)' },
  ],
  openai: [
    { value: 'gpt-4o', label: 'GPT-4o' },
  ],
  gemini: [
    { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  ],
};

const DEFAULT_MODEL: Record<string, string> = {
  claude: 'claude-haiku-4-5-20251001',
  openai: 'gpt-4o',
  gemini: 'gemini-2.0-flash',
};

export function SubmitForm({ onJobsCreated }: SubmitFormProps) {
  const [inputMode, setInputMode] = useState<InputMode>('youtube');
  const [urlText, setUrlText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [transcriptProvider, setTranscriptProvider] = useState('youtube-captions');
  const [aiProvider, setAiProvider] = useState('claude');
  const [aiModel, setAiModel] = useState('claude-haiku-4-5-20251001');
  const [profileId, setProfileId] = useState('');
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

  function handleProviderChange(provider: string) {
    setAiProvider(provider);
    setAiModel(DEFAULT_MODEL[provider] ?? '');
  }

  function switchMode(mode: InputMode) {
    setInputMode(mode);
    setSubmitError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (inputMode === 'file') {
      if (!selectedFile) {
        setSubmitError('Please select a .txt file.');
        return;
      }
      setIsSubmitting(true);
      try {
        const transcriptText = await selectedFile.text();
        const res = await fetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'file',
            transcriptText,
            fileName: selectedFile.name,
            aiProvider,
            aiModel,
            profileId: profileId || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setSubmitError(data.error ?? 'Submission failed');
          return;
        }
        onJobsCreated(data.jobs);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch {
        setSubmitError('Network error — could not reach the server.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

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
        body: JSON.stringify({ urls, transcriptProvider, aiProvider, aiModel, profileId: profileId || undefined }),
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

  const canSubmit = inputMode === 'youtube'
    ? urlText.trim().length > 0
    : selectedFile !== null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Mode toggle */}
      <div className="flex rounded-md border overflow-hidden text-sm">
        <button
          type="button"
          onClick={() => switchMode('youtube')}
          className={`flex-1 py-1.5 px-3 transition-colors ${inputMode === 'youtube' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:text-foreground'}`}
        >
          YouTube URL
        </button>
        <button
          type="button"
          onClick={() => switchMode('file')}
          className={`flex-1 py-1.5 px-3 transition-colors ${inputMode === 'file' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:text-foreground'}`}
        >
          Text file
        </button>
      </div>

      {inputMode === 'youtube' ? (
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
      ) : (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium" htmlFor="file-input">
            Transcript file (.txt)
          </label>
          <input
            id="file-input"
            ref={fileInputRef}
            type="file"
            accept=".txt,text/plain"
            disabled={isSubmitting}
            onChange={e => setSelectedFile(e.target.files?.[0] ?? null)}
            className="text-sm file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-muted file:text-foreground hover:file:bg-muted/80 cursor-pointer"
          />
          {selectedFile && (
            <p className="text-xs text-muted-foreground">{selectedFile.name} — {(selectedFile.size / 1024).toFixed(1)} KB</p>
          )}
        </div>
      )}

      <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
        <CollapsibleTrigger className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors py-1">
          {isAdvancedOpen ? '▾' : '▸'} Advanced options
        </CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-3 pt-3">
          {inputMode === 'youtube' && (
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
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">AI provider</label>
            <Select value={aiProvider} onValueChange={v => { if (v) handleProviderChange(v); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="claude">Claude (Anthropic)</SelectItem>
                <SelectItem value="openai">OpenAI</SelectItem>
                <SelectItem value="gemini">Gemini (Google)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">AI model</label>
            <Select value={aiModel} onValueChange={v => { if (v) setAiModel(v); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(MODEL_OPTIONS[aiProvider] ?? []).map(m => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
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

      <Button type="submit" disabled={isSubmitting || !canSubmit}>
        {isSubmitting ? 'Submitting…' : 'Generate Workbook'}
      </Button>
    </form>
  );
}
