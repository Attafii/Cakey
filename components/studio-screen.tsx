'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { CAKE_AVATARS, CAKE_BODY_PALETTE, CAKE_FROSTING_PALETTE, CAKE_PRESETS } from '../lib/cake-config';
import { useCelebrationAudio } from '../lib/audio';
import { ControlPanel } from './ui/control-panel';
import { cn } from '../lib/utils';
import { useCakeStore } from '../lib/store/cake-store';
import { buildShareSlugPreview } from '../lib/slug';
import type { SavedCakeDraft } from '../lib/types';

const CakeCanvas = dynamic(() => import('./scene/cake-canvas').then((module) => module.CakeCanvas), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[42rem] place-items-center rounded-[32px] border border-white/12 bg-white/5 text-sm text-white/55 lg:h-[calc(100vh-3rem)] lg:min-h-[46rem]">
      Loading the cake laboratory...
    </div>
  )
});

type SliderFieldProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (value: number) => void;
};

function SliderField({ label, value, min, max, step, suffix, onChange }: SliderFieldProps) {
  const inputId = `slider-${label.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <label htmlFor={inputId} className="grid gap-2">
      <div className="flex items-center justify-between text-sm text-white/72">
        <span>{label}</span>
        <span className="font-mono text-xs text-white/45">
          {value}
          {suffix ?? ''}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-white"
      />
    </label>
  );
}

type SwatchProps = {
  color: string;
  active: boolean;
  label: string;
  onSelect: (color: string) => void;
};

function SwatchButton({ color, active, label, onSelect }: SwatchProps) {
  return (
    <button
      type="button"
      aria-label={`${label} ${color}`}
      aria-pressed={active}
      onClick={() => onSelect(color)}
      className={cn(
        'h-10 w-10 rounded-full border transition duration-200',
        active ? 'border-white/80 shadow-[0_0_0_4px_rgba(255,255,255,0.12)]' : 'border-white/15 hover:border-white/50'
      )}
      style={{ backgroundColor: color }}
    />
  );
}

function buildSignatureGlyph(cakeName: string, occasion: string) {
  const words = `${cakeName} ${occasion}`.split(/\s+/).filter(Boolean);
  const initials = words.map((word) => word[0]).join('').slice(0, 2).toUpperCase();

  return initials || 'CB';
}

function formatSavedAt(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}

function formatScheduledRevealAt(value: string | null) {
  if (!value) {
    return 'Reveal immediately';
  }

  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}

function formatDateTimeLocalValue(value: Date) {
  const year = value.getFullYear().toString().padStart(4, '0');
  const month = (value.getMonth() + 1).toString().padStart(2, '0');
  const day = value.getDate().toString().padStart(2, '0');
  const hours = value.getHours().toString().padStart(2, '0');
  const minutes = value.getMinutes().toString().padStart(2, '0');

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

async function resizeTopperPhoto(file: File) {
  const sourceUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const loadedImage = new Image();

      loadedImage.onload = () => resolve(loadedImage);
      loadedImage.onerror = () => reject(new Error('Unable to load the selected image.'));
      loadedImage.src = sourceUrl;
    });

    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to prepare the topper image.');
    }

    const scale = Math.max(size / image.width, size / image.height);
    const drawWidth = image.width * scale;
    const drawHeight = image.height * scale;
    const drawX = (size - drawWidth) / 2;
    const drawY = (size - drawHeight) / 2;

    context.fillStyle = '#fffaf5';
    context.fillRect(0, 0, size, size);
    context.drawImage(image, drawX, drawY, drawWidth, drawHeight);

    return canvas.toDataURL('image/jpeg', 0.9);
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

type PresetCardProps = {
  preset: (typeof CAKE_PRESETS)[number];
  active: boolean;
  onSelect: (presetId: string) => void;
};

function PresetCard({ preset, active, onSelect }: PresetCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(preset.id)}
      className={cn(
        'group relative overflow-hidden rounded-[28px] border p-4 text-left transition duration-200',
        active ? 'border-white/30 bg-white/12 shadow-[0_0_0_1px_rgba(255,255,255,0.12)]' : 'border-white/12 bg-white/6 hover:border-white/24 hover:bg-white/8'
      )}
      style={active ? { boxShadow: `0 0 0 1px ${preset.accent}44 inset` } : undefined}
    >
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${preset.accent}, rgba(255,255,255,0.08))` }} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.34em] text-white/45">{preset.category === 'core' ? 'Core theme' : 'Seasonal pack'}</p>
          <h3 className="mt-2 font-display text-xl text-white">{preset.title}</h3>
        </div>
        <span className="mt-1 h-3 w-3 rounded-full" style={{ backgroundColor: preset.accent }} />
      </div>
      <p className="mt-3 text-sm leading-6 text-white/62">{preset.description}</p>
      <div className="mt-4 flex items-center justify-between text-[0.62rem] uppercase tracking-[0.28em] text-white/45">
        <span>{active ? 'Applied' : 'Use theme'}</span>
        <span>{preset.id.replace(/-/g, ' ')}</span>
      </div>
    </button>
  );
}

type ModeButtonProps = {
  label: string;
  description: string;
  active: boolean;
  onClick: () => void;
};

function ModeButton({ label, description, active, onClick }: ModeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-[24px] border px-4 py-4 text-left transition duration-200',
        active ? 'border-white/32 bg-white/12 shadow-[0_0_0_1px_rgba(255,255,255,0.12)]' : 'border-white/12 bg-white/6 hover:border-white/24 hover:bg-white/8'
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-white">{label}</span>
        <span className={active ? 'h-2.5 w-2.5 rounded-full bg-white' : 'h-2.5 w-2.5 rounded-full bg-white/30'} />
      </div>
      <p className="mt-2 text-sm leading-6 text-white/58">{description}</p>
    </button>
  );
}

type DraftCardProps = {
  draft: SavedCakeDraft;
  onLoad: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

function DraftCard({ draft, onLoad, onDuplicate, onRemove }: DraftCardProps) {
  const sourcePreset = CAKE_PRESETS.find((entry) => entry.id === draft.sourcePresetId);
  const topperLabel = draft.config.topperMode === 'photo' ? 'Photo topper' : draft.config.topperMode === 'avatar' ? 'Avatar topper' : 'Signature topper';

  return (
    <article className="rounded-[28px] border border-white/10 bg-white/6 p-4 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.34em] text-white/45">Saved {formatSavedAt(draft.savedAt)}</p>
          <h3 className="mt-2 font-display text-xl text-white">{draft.name}</h3>
        </div>
        {sourcePreset ? (
          <span className="rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[0.62rem] uppercase tracking-[0.24em] text-white/58">
            {sourcePreset.title}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[0.62rem] uppercase tracking-[0.24em] text-white/45">
        {draft.config.occasion.trim() ? <span className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-white/72">{draft.config.occasion}</span> : null}
        {draft.config.age.trim() ? <span className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-white/72">Age {draft.config.age}</span> : null}
        <span className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-white/60">{topperLabel}</span>
      </div>
      <p className="mt-3 text-sm leading-6 text-white/64">{draft.config.cakeText || draft.config.message}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onLoad}
          className="rounded-full border border-white/12 bg-white/8 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white transition hover:bg-white/12"
        >
          Load
        </button>
        <button
          type="button"
          onClick={onDuplicate}
          className="rounded-full border border-white/12 bg-white/8 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white transition hover:bg-white/12"
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="rounded-full border border-rose-200/20 bg-rose-500/10 px-4 py-2 text-xs uppercase tracking-[0.28em] text-rose-100/90 transition hover:bg-rose-500/18"
        >
          Delete
        </button>
      </div>
    </article>
  );
}

type ToggleRowProps = {
  label: string;
  description: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void | Promise<void>;
};

function ToggleRow({ label, description, enabled, onChange }: ToggleRowProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className="flex w-full items-center justify-between gap-4 rounded-[24px] border border-white/10 bg-white/6 px-4 py-4 text-left transition hover:border-white/20 hover:bg-white/8"
    >
      <span className="grid gap-1">
        <span className="text-sm font-medium text-white">{label}</span>
        <span className="text-sm leading-6 text-white/55">{description}</span>
      </span>
      <span
        className={enabled ? 'relative inline-flex h-8 w-14 flex-none items-center rounded-full bg-white/90 transition' : 'relative inline-flex h-8 w-14 flex-none items-center rounded-full bg-white/14 transition'}
        aria-hidden="true"
      >
        <span className={enabled ? 'ml-[1.45rem] h-6 w-6 rounded-full bg-slate-950 shadow-sm transition' : 'ml-1 h-6 w-6 rounded-full bg-white shadow-sm transition'} />
      </span>
    </button>
  );
}

export function StudioScreen() {
  const config = useCakeStore((state) => state.config);
  const publishing = useCakeStore((state) => state.publishing);
  const error = useCakeStore((state) => state.error);
  const shareUrl = useCakeStore((state) => state.shareUrl);
  const publish = useCakeStore((state) => state.publish);
  const applyPreset = useCakeStore((state) => state.applyPreset);
  const setLayers = useCakeStore((state) => state.setLayers);
  const setCandles = useCakeStore((state) => state.setCandles);
  const setFrostingColor = useCakeStore((state) => state.setFrostingColor);
  const setCakeColor = useCakeStore((state) => state.setCakeColor);
  const setMetalness = useCakeStore((state) => state.setMetalness);
  const setRoughness = useCakeStore((state) => state.setRoughness);
  const setCakeName = useCakeStore((state) => state.setCakeName);
  const setCakeText = useCakeStore((state) => state.setCakeText);
  const setMessage = useCakeStore((state) => state.setMessage);
  const setOccasion = useCakeStore((state) => state.setOccasion);
  const setAge = useCakeStore((state) => state.setAge);
  const setTopperMode = useCakeStore((state) => state.setTopperMode);
  const setTopperAvatar = useCakeStore((state) => state.setTopperAvatar);
  const setTopperImage = useCakeStore((state) => state.setTopperImage);
  const saveCurrentDraft = useCakeStore((state) => state.saveCurrentDraft);
  const duplicateCurrentDraft = useCakeStore((state) => state.duplicateCurrentDraft);
  const duplicateDraft = useCakeStore((state) => state.duplicateDraft);
  const loadDraft = useCakeStore((state) => state.loadDraft);
  const removeDraft = useCakeStore((state) => state.removeDraft);
  const clearDrafts = useCakeStore((state) => state.clearDrafts);
  const recentDrafts = useCakeStore((state) => state.recentDrafts);
  const soundEnabled = useCakeStore((state) => state.soundEnabled);
  const musicEnabled = useCakeStore((state) => state.musicEnabled);
  const shareSlug = useCakeStore((state) => state.shareSlug);
  const scheduledRevealAt = useCakeStore((state) => state.scheduledRevealAt);
  const setSoundEnabled = useCakeStore((state) => state.setSoundEnabled);
  const setMusicEnabled = useCakeStore((state) => state.setMusicEnabled);
  const setShareSlug = useCakeStore((state) => state.setShareSlug);
  const setScheduledRevealAt = useCakeStore((state) => state.setScheduledRevealAt);
  const { playSelectCue, playSaveCue, playDuplicateCue, playToggleCue, startMusic, stopMusic } = useCelebrationAudio();

  const [publishedLink, setPublishedLink] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [actionNote, setActionNote] = useState<string | null>(null);
  const scheduledRevealValue = scheduledRevealAt ? formatDateTimeLocalValue(new Date(scheduledRevealAt)) : '';
  const minimumScheduledRevealValue = formatDateTimeLocalValue(new Date());

  useEffect(() => {
    if (!musicEnabled) {
      stopMusic();
      return;
    }

    void startMusic().catch(() => undefined);
  }, [musicEnabled, startMusic, stopMusic]);

  useEffect(() => {
    if (!actionNote) {
      return;
    }

    const timeout = window.setTimeout(() => setActionNote(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [actionNote]);

  const selectedAvatar = CAKE_AVATARS.find((avatar) => avatar.id === config.topperAvatar) ?? CAKE_AVATARS[0];
  const signatureGlyph = buildSignatureGlyph(config.cakeName, config.occasion);
  const previewSlug = buildShareSlugPreview(config.cakeName, config.occasion, shareSlug);
  const playCue = async (cue: () => Promise<void>) => {
    if (!soundEnabled) {
      return;
    }

    await cue().catch(() => undefined);
  };

  const handlePublish = async () => {
    const result = await publish();

    // publish() now keeps failures in the Zustand error state and returns null
    // for handled errors, so we avoid crashing the page during link generation.
    if (!result) {
      return;
    }

    const absoluteLink = `${window.location.origin}${result.shareUrl}`;
    setPublishedLink(absoluteLink);
    setCopyState('idle');
    setActionNote('Share link generated');
  };

  const handleCopy = async () => {
    if (!publishedLink) {
      return;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(publishedLink);
      }
      setCopyState('copied');
      setActionNote('Share link copied');
    } catch {
      setCopyState('error');
    }
  };

  const handlePresetSelect = async (presetId: string) => {
    applyPreset(presetId);
    setActionNote('Preset theme applied');
    await playCue(playSelectCue);
  };

  const handleSaveDraft = async () => {
    const draft = saveCurrentDraft();
    if (!draft) {
      return;
    }

    setActionNote(`Saved "${draft.name}"`);
    await playCue(playSaveCue);
  };

  const handleDuplicateCurrent = async () => {
    const draft = duplicateCurrentDraft();
    if (!draft) {
      return;
    }

    setActionNote(`Duplicated "${draft.name}"`);
    await playCue(playDuplicateCue);
  };

  const handleLoadDraft = async (draftId: string) => {
    loadDraft(draftId);
    setActionNote('Draft loaded');
    await playCue(playSelectCue);
  };

  const handleDuplicateDraft = async (draftId: string) => {
    const draft = duplicateDraft(draftId);
    if (!draft) {
      return;
    }

    setActionNote(`Cloned "${draft.name}"`);
    await playCue(playDuplicateCue);
  };

  const handleRemoveDraft = (draftId: string) => {
    removeDraft(draftId);
    setActionNote('Draft removed');
  };

  const handleTopperMode = async (mode: 'text' | 'avatar' | 'photo') => {
    setTopperMode(mode);
    setActionNote(mode === 'photo' ? 'Upload a photo topper' : `${mode === 'avatar' ? 'Avatar' : 'Signature'} topper selected`);
    await playCue(playSelectCue);
  };

  const handleAvatarSelect = async (avatarId: (typeof CAKE_AVATARS)[number]['id']) => {
    setTopperAvatar(avatarId);
    setTopperMode('avatar');
    setActionNote('Avatar topper selected');
    await playCue(playSelectCue);
  };

  const handleTopperUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';

    if (!file) {
      return;
    }

    try {
      const image = await resizeTopperPhoto(file);
      setTopperImage(image);
      setTopperMode('photo');
      setActionNote('Photo topper uploaded');
      await playCue(playSelectCue);
    } catch {
      setActionNote('Could not read that photo');
    }
  };

  const handleSoundToggle = async (enabled: boolean) => {
    setSoundEnabled(enabled);

    if (enabled) {
      await playToggleCue().catch(() => undefined);
    }
  };

  const handleMusicToggle = async (enabled: boolean) => {
    setMusicEnabled(enabled);

    if (enabled) {
      if (soundEnabled) {
        await playToggleCue().catch(() => undefined);
      }
      await startMusic().catch(() => undefined);
      return;
    }

    stopMusic();
  };

  return (
    <main className="relative isolate min-h-screen overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(340px,440px)_1fr] lg:items-start">
        <div className="order-2 space-y-5 lg:order-1">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, type: 'spring', stiffness: 120, damping: 18 }}
            className="rounded-[36px] border border-white/12 bg-white/8 p-6 shadow-glass backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-[0.34em] text-white/45">Birthday cake maker</p>
                <h1 className="mt-3 font-display text-5xl tracking-tight text-white sm:text-6xl">Create a cake online with Cakey</h1>
                <p className="mt-4 max-w-md text-sm leading-6 text-white/68">
                  Design a birthday cake online with polished 3D themes, custom toppers, and reveal-ready wishes that are easy to share.
                </p>
              </div>
              <div className="hidden rounded-[28px] border border-white/12 bg-white/6 px-4 py-3 text-right sm:block">
                <p className="text-[0.62rem] uppercase tracking-[0.28em] text-white/42">Workspace</p>
                <p className="mt-2 font-display text-3xl text-white">{recentDrafts.length}</p>
                <p className="text-xs text-white/55">saved drafts</p>
              </div>
            </div>
          </motion.div>

          <section className="rounded-[36px] border border-white/12 bg-white/8 p-6 shadow-glass backdrop-blur-xl">
            <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
              <div>
                <p className="text-xs uppercase tracking-[0.34em] text-white/45">SEO guide</p>
                <h2 className="mt-3 font-display text-3xl leading-tight text-white sm:text-4xl">Create a cake online for birthdays, anniversaries, and reveal moments.</h2>
                <p className="mt-4 text-sm leading-7 text-white/68">
                  Cakey is a birthday cake maker for people searching for creating a cake online or making a birthday cake fast. Start from a preset, tailor the colors and topper, and publish a shareable link that feels polished on desktop and mobile.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/60">Birthday cake maker</span>
                  <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/60">Create a cake online</span>
                  <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/60">Making a birthday cake</span>
                  <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/60">Custom reveal links</span>
                </div>
              </div>

              <div className="grid gap-3">
                <article className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                  <h3 className="font-display text-xl text-white">Create a cake online</h3>
                  <p className="mt-2 text-sm leading-6 text-white/62">Start with a birthday preset, edit the frosting, and add candles without fighting a complex editor.</p>
                </article>
                <article className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                  <h3 className="font-display text-xl text-white">Birthday cake maker</h3>
                  <p className="mt-2 text-sm leading-6 text-white/62">Personalize the topper, dedicate the plaque, and keep the design elegant enough for a shared celebration page.</p>
                </article>
                <article className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                  <h3 className="font-display text-xl text-white">Search-friendly reveal links</h3>
                  <p className="mt-2 text-sm leading-6 text-white/62">Publish a clean URL, schedule the reveal, and give search engines a clear, canonical version of each cake.</p>
                </article>
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-3">
              <article className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                <p className="text-[0.62rem] uppercase tracking-[0.32em] text-white/45">FAQ</p>
                <h3 className="mt-2 font-display text-lg text-white">Can I create a birthday cake online?</h3>
                <p className="mt-2 text-sm leading-6 text-white/62">Yes. Choose a preset, customize the cake, and publish a shareable celebration page.</p>
              </article>
              <article className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                <p className="text-[0.62rem] uppercase tracking-[0.32em] text-white/45">FAQ</p>
                <h3 className="mt-2 font-display text-lg text-white">Is Cakey good for making a birthday cake fast?</h3>
                <p className="mt-2 text-sm leading-6 text-white/62">Yes. Birthday presets and quick customization keep the process focused and simple.</p>
              </article>
              <article className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                <p className="text-[0.62rem] uppercase tracking-[0.32em] text-white/45">FAQ</p>
                <h3 className="mt-2 font-display text-lg text-white">Can I share a custom cake link?</h3>
                <p className="mt-2 text-sm leading-6 text-white/62">Yes. Cakey generates a clean slug and can schedule the wish for a future reveal.</p>
              </article>
            </div>
          </section>

          <ControlPanel title="Preset themes" subtitle="Start from a polished mood and refine from there.">
            <div className="grid gap-3 sm:grid-cols-2">
              {CAKE_PRESETS.map((preset) => (
                <PresetCard key={preset.id} preset={preset} active={config.themeId === preset.id} onSelect={handlePresetSelect} />
              ))}
            </div>
          </ControlPanel>

          <ControlPanel title="Personalization" subtitle="Names, ages, occasion tags, and the dedication line that appears on the plaque.">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 sm:col-span-1">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Name on top</span>
                  <span className="font-mono text-xs text-white/45">{config.cakeName.length}/32</span>
                </div>
                <input
                  type="text"
                  value={config.cakeName}
                  onChange={(event) => setCakeName(event.target.value)}
                  maxLength={32}
                  className="rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="Happy Birthday, Maya"
                />
              </label>

              <label className="grid gap-2 sm:col-span-1">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Occasion tag</span>
                  <span className="font-mono text-xs text-white/45">{config.occasion.length}/28</span>
                </div>
                <input
                  type="text"
                  value={config.occasion}
                  onChange={(event) => setOccasion(event.target.value)}
                  maxLength={28}
                  className="rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="Birthday / Graduation / Anniversary"
                />
              </label>

              <label className="grid gap-2 sm:col-span-1">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Age</span>
                  <span className="font-mono text-xs text-white/45">{config.age.length}/12</span>
                </div>
                <input
                  type="text"
                  value={config.age}
                  onChange={(event) => setAge(event.target.value)}
                  maxLength={12}
                  className="rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="24"
                />
              </label>

              <label className="grid gap-2 sm:col-span-2">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Dedication line</span>
                  <span className="font-mono text-xs text-white/45">{config.cakeText.length}/72</span>
                </div>
                <textarea
                  value={config.cakeText}
                  onChange={(event) => setCakeText(event.target.value)}
                  rows={3}
                  maxLength={72}
                  className="min-h-24 rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="A short dedication that sits on the plaque."
                />
              </label>

              <label className="grid gap-2 sm:col-span-2">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Reveal message</span>
                  <span className="font-mono text-xs text-white/45">{config.message.length}/240</span>
                </div>
                <textarea
                  value={config.message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={5}
                  maxLength={240}
                  className="min-h-32 rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="Write the hidden wish that unlocks after the candles go out."
                />
              </label>
            </div>
          </ControlPanel>

          <ControlPanel title="Topper style" subtitle="Choose a signature seal, an avatar badge, or a photo topper.">
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <ModeButton label="Signature" description="Monogram seal" active={config.topperMode === 'text'} onClick={() => void handleTopperMode('text')} />
                <ModeButton label="Avatar" description="Icon badge" active={config.topperMode === 'avatar'} onClick={() => void handleTopperMode('avatar')} />
                <ModeButton label="Photo" description="Upload a portrait" active={config.topperMode === 'photo'} onClick={() => void handleTopperMode('photo')} />
              </div>

              <div className="rounded-[28px] border border-white/10 bg-white/6 p-4">
                <div className="flex items-center gap-4">
                    <div className="flex h-20 w-20 flex-none items-center justify-center overflow-hidden rounded-[24px] border border-white/12 bg-white/10 text-white shadow-[0_12px_30px_rgba(0,0,0,0.18)]">
                    {config.topperMode === 'photo' && config.topperImage ? (
                      <img src={config.topperImage} alt="Uploaded topper preview" className="h-full w-full object-cover" />
                    ) : config.topperMode === 'avatar' ? (
                      <span className="font-display text-4xl leading-none text-white">{selectedAvatar.glyph}</span>
                    ) : (
                      <span className="font-display text-3xl tracking-[0.12em] text-white">{signatureGlyph}</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[0.62rem] uppercase tracking-[0.34em] text-white/45">
                      {config.topperMode === 'photo' ? 'Photo topper' : config.topperMode === 'avatar' ? 'Avatar topper' : 'Signature topper'}
                    </p>
                    <h3 className="mt-2 font-display text-xl text-white">{config.cakeName.trim() || config.occasion.trim() || 'Cakey'}</h3>
                    <p className="mt-2 max-w-lg text-sm leading-6 text-white/62">
                      {config.topperMode === 'photo'
                        ? 'Upload a square crop or portrait. The badge will stay elegant and focused inside the topper frame.'
                        : config.topperMode === 'avatar'
                          ? 'Pick a small icon that matches the mood of the celebration.'
                          : 'A clean monogram keeps the cake minimal while still feeling personal.'}
                    </p>
                  </div>
                </div>
              </div>

              {config.topperMode !== 'photo' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-white/72">Avatar picker</p>
                    <span className="text-xs uppercase tracking-[0.28em] text-white/45">{selectedAvatar.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {CAKE_AVATARS.map((avatar) => (
                      <button
                        key={avatar.id}
                        type="button"
                        onClick={() => void handleAvatarSelect(avatar.id)}
                        className={cn(
                          'grid place-items-center rounded-[22px] border px-3 py-3 transition duration-200',
                          config.topperAvatar === avatar.id && config.topperMode === 'avatar'
                            ? 'border-white/32 bg-white/12 shadow-[0_0_0_1px_rgba(255,255,255,0.12)]'
                            : 'border-white/12 bg-white/6 hover:border-white/24 hover:bg-white/8'
                        )}
                      >
                        <span className="text-2xl leading-none text-white">{avatar.glyph}</span>
                        <span className="mt-2 text-[0.58rem] uppercase tracking-[0.24em] text-white/50">{avatar.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {config.topperMode === 'photo' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/8 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white transition hover:bg-white/12">
                      Upload photo
                      <input type="file" accept="image/*" onChange={(event) => void handleTopperUpload(event)} className="sr-only" />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setTopperImage(null);
                        setActionNote('Photo topper cleared');
                      }}
                      disabled={!config.topperImage}
                      className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/8 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Remove photo
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[88px_1fr] sm:items-center">
                    <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-[26px] border border-white/12 bg-white/8">
                      {config.topperImage ? (
                        <img src={config.topperImage} alt="Topper photo preview" className="h-full w-full object-cover" />
                      ) : (
                        <span className="font-display text-3xl text-white/55">+</span>
                      )}
                    </div>
                    <p className="text-sm leading-6 text-white/62">
                      Use a square portrait for the cleanest result. The app automatically crops and softens the image for the topper frame.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </ControlPanel>

          <ControlPanel title="Delivery & sharing" subtitle="Choose a memorable link and decide when the wish becomes available.">
            <div className="space-y-5">
              <label className="grid gap-2">
                <div className="flex items-center justify-between gap-4 text-sm text-white/72">
                  <span>Custom share slug</span>
                  <span className="font-mono text-xs text-white/45">/{previewSlug}</span>
                </div>
                <input
                  type="text"
                  value={shareSlug}
                  onChange={(event) => setShareSlug(event.target.value)}
                  maxLength={64}
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="happy-birthday-aya"
                />
                <p className="text-sm leading-6 text-white/58">
                  Leave this blank and Cakey will generate a clean slug from the cake name and occasion.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full border border-white/12 bg-white/6 px-3 py-1 font-mono text-xs tracking-[0.22em] text-white/78">/{previewSlug}</span>
                  <button
                    type="button"
                    onClick={() => setShareSlug('')}
                    className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white transition hover:bg-white/12"
                  >
                    Auto-generate
                  </button>
                </div>
              </label>

              <div className="grid gap-2">
                <div className="flex items-center justify-between gap-4 text-sm text-white/72">
                  <span>Scheduled reveal</span>
                  <span className="font-mono text-xs text-white/45">{formatScheduledRevealAt(scheduledRevealAt)}</span>
                </div>
                <div className="rounded-[28px] border border-white/12 bg-white/6 p-4">
                  <input
                    type="datetime-local"
                    value={scheduledRevealValue}
                    onChange={(event) => setScheduledRevealAt(event.target.value ? new Date(event.target.value).toISOString() : null)}
                    min={minimumScheduledRevealValue}
                    step={900}
                    className="w-full rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                    aria-label="Scheduled reveal date and time"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm leading-6 text-white/58">The wish stays locked until the chosen moment, then the candle reveal can begin.</p>
                    <button
                      type="button"
                      onClick={() => setScheduledRevealAt(null)}
                      disabled={!scheduledRevealAt}
                      className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Clear schedule
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </ControlPanel>

          <ControlPanel title="Cake structure" subtitle="Adjust the silhouette, frosting finish, and the base colors.">
            <div className="space-y-5">
              <SliderField label="Layers" value={config.layers} min={1} max={8} step={1} onChange={setLayers} />
              <SliderField label="Candles" value={config.candles} min={1} max={12} step={1} onChange={setCandles} />
              <SliderField label="Metalness" value={config.metalness} min={0} max={1} step={0.01} suffix="" onChange={setMetalness} />
              <SliderField label="Roughness" value={config.roughness} min={0} max={1} step={0.01} suffix="" onChange={setRoughness} />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/72">Frosting</span>
                  <span className="font-mono text-xs text-white/45">{config.frostingColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CAKE_FROSTING_PALETTE.map((color) => (
                    <SwatchButton key={color} color={color} active={config.frostingColor === color} label="Select frosting color" onSelect={setFrostingColor} />
                  ))}
                  <label className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 text-xs text-white/60 transition hover:border-white/30">
                    <span>Pick</span>
                    <input
                      type="color"
                      value={config.frostingColor}
                      onChange={(event) => setFrostingColor(event.target.value)}
                      aria-label="Custom frosting color"
                      className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/72">Cake body</span>
                  <span className="font-mono text-xs text-white/45">{config.cakeColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CAKE_BODY_PALETTE.map((color) => (
                    <SwatchButton key={color} color={color} active={config.cakeColor === color} label="Select cake body color" onSelect={setCakeColor} />
                  ))}
                  <label className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 text-xs text-white/60 transition hover:border-white/30">
                    <span>Pick</span>
                    <input
                      type="color"
                      value={config.cakeColor}
                      onChange={(event) => setCakeColor(event.target.value)}
                      aria-label="Custom cake body color"
                      className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex items-center justify-center rounded-full border border-white/14 bg-white px-5 py-3 text-sm font-medium text-slate-950 transition hover:scale-[1.01] hover:bg-white/95"
                >
                  Save current design
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateCurrent}
                  className="inline-flex items-center justify-center rounded-full border border-white/14 bg-white/8 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/14"
                >
                  Duplicate current
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearDrafts();
                    setActionNote('Drafts cleared');
                  }}
                  disabled={recentDrafts.length === 0}
                  className="inline-flex items-center justify-center rounded-full border border-white/14 bg-white/8 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/14 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  Clear drafts
                </button>
              </div>

              {actionNote ? <p className="text-sm leading-6 text-white/68">{actionNote}</p> : null}

              {recentDrafts.length > 0 ? (
                <div className="grid gap-3">
                  {recentDrafts.map((draft) => (
                    <DraftCard
                      key={draft.id}
                      draft={draft}
                      onLoad={() => void handleLoadDraft(draft.id)}
                      onDuplicate={() => void handleDuplicateDraft(draft.id)}
                      onRemove={() => handleRemoveDraft(draft.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm leading-6 text-white/58">
                  Save the current cake to build a local gallery. Duplicate any draft to branch a new design without rebuilding.
                </div>
              )}

              <div className="border-t border-white/10 pt-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handlePublish}
                      disabled={publishing}
                      className="inline-flex items-center justify-center rounded-full border border-white/14 bg-white px-5 py-3 text-sm font-medium text-slate-950 transition hover:scale-[1.01] hover:bg-white/95 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {publishing ? 'Publishing…' : 'Generate share link'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopy}
                      disabled={!publishedLink}
                      className="inline-flex items-center justify-center rounded-full border border-white/14 bg-white/8 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/14 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Copy failed' : 'Copy link'}
                    </button>
                  </div>

                  {error ? <p className="text-sm leading-6 text-rose-200">{error}</p> : null}

                  {publishedLink ? (
                    <div className="rounded-[24px] border border-white/12 bg-white/6 p-4">
                      <p className="text-[0.68rem] uppercase tracking-[0.32em] text-white/45">Share URL</p>
                      <a href={shareUrl ?? publishedLink} className="mt-2 block break-all font-mono text-sm text-white/80 underline-offset-4 hover:underline">
                        {publishedLink}
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </ControlPanel>

          <ControlPanel title="Sound mood" subtitle="Tiny cues and a soft loop make the studio feel deliberate instead of noisy.">
            <div className="space-y-3">
              <ToggleRow
                label="Sound cues"
                description="Gentle chimes for presets, saves, and topper changes."
                enabled={soundEnabled}
                onChange={(enabled) => void handleSoundToggle(enabled)}
              />
              <ToggleRow
                label="Music"
                description="A soft celebration loop that sits beneath the workspace."
                enabled={musicEnabled}
                onChange={(enabled) => void handleMusicToggle(enabled)}
              />
            </div>
          </ControlPanel>
        </div>

        <div className="order-1 relative min-h-[42rem] overflow-hidden rounded-[32px] border border-white/12 bg-white/5 shadow-glass lg:fixed lg:right-8 lg:top-6 lg:z-20 lg:h-[calc(100vh-3rem)] lg:min-h-[46rem] lg:w-[clamp(28rem,40vw,46rem)] lg:order-2 lg:self-start">
          <CakeCanvas />
        </div>
      </div>
    </main>
  );
}