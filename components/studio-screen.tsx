'use client';

import dynamic from 'next/dynamic';
import NextImage from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

import { CAKE_AVATARS, CAKE_BODY_PALETTE, CAKE_FROSTING_PALETTE, CAKE_PRESETS, normalizeCakeConfig } from '../lib/cake-config';
import { useCelebrationAudio } from '../lib/audio';
import { ControlPanel } from './ui/control-panel';
import { ThemeToggle } from './ui/theme-toggle';

import { cn } from '../lib/utils';
import { useCakeStore } from '../lib/store/cake-store';
import { getLocalTopperPhoto } from '../lib/topper-photo';
import type { CakeConfig, SavedCakeDraft } from '../lib/types';

const RecipientRehearsal = dynamic(() => import('./recipient-rehearsal').then((module) => module.RecipientRehearsal), { ssr: false });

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
        'h-11 w-11 rounded-full border transition duration-200',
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
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.type) || file.size > 12_000_000) {
    throw new Error('Choose a JPEG, PNG, WebP, GIF, or AVIF image under 12 MB.');
  }
  const sourceUrl = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const loadedImage = new Image();

      loadedImage.onload = () => resolve(loadedImage);
      loadedImage.onerror = () => reject(new Error('Unable to load the selected image.'));
      loadedImage.src = sourceUrl;
    });

    const size = 512;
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

    for (const quality of [0.84, 0.74, 0.62, 0.49, 0.37]) {
      const encoded = canvas.toDataURL('image/jpeg', quality);
      if (getLocalTopperPhoto(encoded) && encoded.length <= 149_500) return encoded;
    }
    throw new Error('That photo is too detailed to use as a topper. Try a smaller photo.');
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
        'atelier-preset group relative overflow-hidden rounded-xl border p-3 text-left transition duration-200',
        active ? 'border-white/30 bg-white/12 shadow-[0_0_0_1px_rgba(255,255,255,0.12)]' : 'border-white/12 bg-white/6 hover:border-white/24 hover:bg-white/8'
      )}
      aria-pressed={active}
    >
      <svg aria-hidden="true" className="atelier-preset-art" viewBox="0 0 120 76" style={{background: `radial-gradient(ellipse at 50% 25%, ${preset.accent}38, #0c1d1a)`}}>
        <ellipse cx="60" cy="65" rx="37" ry="5" fill="#d5b986"/>
        <rect x="29" y="45" width="62" height="17" rx="5" fill={preset.config.cakeColor ?? '#e5b39b'} />
        <path d="M29 49Q39 54 49 48T69 48T91 49V44Q60 37 29 44Z" fill={preset.config.frostingColor ?? '#fff1da'}/>
        <rect x="39" y="31" width="42" height="14" rx="4" fill={preset.config.cakeColor ?? '#e5b39b'}/>
        <path d="M39 34Q46 38 53 34T67 34T81 34V30Q60 26 39 30Z" fill={preset.config.frostingColor ?? '#fff1da'}/>
        <rect x="58" y="15" width="4" height="15" rx="2" fill="#fff1d6"/>
        <path d="M60 13C56 10 59 5 60 5C61 8 64 10 60 13" fill="#ffdb79"/>
      </svg>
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
  const setSceneOptions = useCakeStore((state) => state.setSceneOptions);
  const [previewSeed, setPreviewSeed] = useState(0);
  const [rehearsal, setRehearsal] = useState<{config: CakeConfig; scheduledFor: string | null} | null>(null);
  const rehearsalTrigger = useRef<HTMLButtonElement>(null);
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
  const setGarnish = useCakeStore((state) => state.setGarnish);
  const saveCurrentDraft = useCakeStore((state) => state.saveCurrentDraft);
  const duplicateCurrentDraft = useCakeStore((state) => state.duplicateCurrentDraft);
  const duplicateDraft = useCakeStore((state) => state.duplicateDraft);
  const loadDraft = useCakeStore((state) => state.loadDraft);
  const removeDraft = useCakeStore((state) => state.removeDraft);
  const clearDrafts = useCakeStore((state) => state.clearDrafts);
  const recentDrafts = useCakeStore((state) => state.recentDrafts);
  const soundEnabled = useCakeStore((state) => state.soundEnabled);
  const musicEnabled = useCakeStore((state) => state.musicEnabled);

  const scheduledRevealAt = useCakeStore((state) => state.scheduledRevealAt);
  const setSoundEnabled = useCakeStore((state) => state.setSoundEnabled);
  const setMusicEnabled = useCakeStore((state) => state.setMusicEnabled);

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
    } catch (error) {
      setActionNote(error instanceof Error ? error.message : 'Could not read that photo');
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
    <main className="atelier-main relative isolate min-h-screen">
      <a href="#create" className="skip-to-studio">Skip to cake editor</a>
      <header className="atelier-header">
        <a className="atelier-brand" href="#top" aria-label="Cakey home"><span className="atelier-brand-mark" aria-hidden="true">✦</span><span>Cakey<span className="atelier-brand-dot">.</span></span></a>
        <nav aria-label="Site navigation"><a href="#create">The collection</a><a href="#share">Send a gift</a></nav>
        <div className="atelier-header-actions"><ThemeToggle /><a className="atelier-header-cta" href="#create">Create a cake <span aria-hidden="true">↗</span></a></div>
      </header>
      <div id="top" className="atelier-layout">
        <section className="atelier-intro">
          <div className="atelier-eyebrow"><span className="atelier-dot" /> A little magic, made by you</div>
          <h1>Make a wish.<br/><em>Send a little<br className="atelier-break"/> magic.</em></h1>
          <p>Create a cake online for someone you love. Design the details, write a hidden wish, and send a surprise they can open from anywhere.</p>
          <div className="atelier-intro-actions">
            <a className="atelier-primary" href="#create">Create your cake <span aria-hidden="true">↗</span></a>
            <a className="atelier-link" href="#create">Explore the styles <span aria-hidden="true">↓</span></a>
          </div>
        </section>
          <section className="atelier-steps" aria-label="How it works">
            <div><span>01</span><strong>Make it theirs</strong><small>Pick a seasonal design and shape.</small></div>
            <div><span>02</span><strong>Write a wish</strong><small>Personalize the banner and hidden note.</small></div>
            <div><span>03</span><strong>Send some joy</strong><small>A private link, a surprise to open.</small></div>
          </section>
        <aside id="cake-preview" className="atelier-preview" aria-label="Live cake preview">
          <div className="atelier-stage-top"><span><i/> Live atelier</span><span>{config.layers} {config.layers === 1 ? 'tier' : 'tiers'} · {config.candles} candles</span></div>
          {rehearsal ? <div className="absolute inset-0 grid place-items-center bg-[#142e25] text-white/75">Recipient rehearsal is open.</div> : <CakeCanvas previewSeed={previewSeed} />}
          <div className="atelier-stage-caption"><strong>{config.occasion || 'A little celebration'}</strong><span>Drag to rotate · Scroll or pinch to zoom</span></div>
        </aside>
        <div className="atelier-editor">
          <nav className="atelier-editor-nav" aria-label="Cake creation stages">
            <a href="#create"><span>01</span>Create</a><a href="#decorate"><span>02</span>Decorate</a><a href="#message"><span>03</span>Message</a><a href="#share"><span>04</span>Share</a>
          </nav>
          <p className="atelier-note" role="status" aria-live="polite">{actionNote ?? 'Your design stays on this device until you generate a link.'}</p>

          <section className="atelier-step" id="create"><header><span>01</span><h2>Choose the mood</h2></header>
          <ControlPanel title="Preset themes" subtitle="Start from a polished mood and refine from there.">
            <div className="grid gap-3 sm:grid-cols-2">
              {CAKE_PRESETS.map((preset) => (
                <PresetCard key={preset.id} preset={preset} active={config.themeId === preset.id} onSelect={handlePresetSelect} />
              ))}
            </div>
          </ControlPanel>
</section>
          <section className="atelier-step" id="decorate"><header><span>02</span><h2>Make it yours</h2></header>
          <ControlPanel title="Cake structure" subtitle="Adjust the silhouette, frosting finish, and the base colors.">
            <div className="space-y-5">
              <SliderField label="Layers" value={config.layers} min={1} max={8} step={1} onChange={setLayers} />
              <SliderField label="Candles" value={config.candles} min={1} max={12} step={1} onChange={setCandles} />
              <SliderField label="Board shimmer" value={config.metalness} min={0} max={1} step={0.01} suffix="" onChange={setMetalness} />
              <SliderField label="Frosting matte finish" value={config.roughness} min={0} max={1} step={0.01} suffix="" onChange={setRoughness} />
              <label className="grid gap-2 text-sm text-white/72">
                Garnish
                <select aria-label="Garnish" value={config.garnish ?? 'auto'} onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === 'auto' || value === 'minimal' || value === 'pearls' || value === 'berries') setGarnish(value);
                }} className="min-h-11 rounded-2xl border border-white/15 bg-[#25202d] px-4 text-white">
                  <option value="auto">Match the theme</option>
                  <option value="pearls">Sugar pearls</option>
                  <option value="berries">Berries and leaves</option>
                  <option value="minimal">Just piped cream</option>
                </select>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/72">Frosting</span>
                  <span className="font-mono text-xs text-white/45">{config.frostingColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CAKE_FROSTING_PALETTE.map((color) => (
                    <SwatchButton key={color} color={color} active={config.frostingColor === color} label="Select frosting color" onSelect={setFrostingColor} />
                  ))}
                  <label className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 text-xs text-white/60 transition hover:border-white/30">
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
                  <label className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 text-xs text-white/60 transition hover:border-white/30">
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

            </div>
          </ControlPanel>
          <ControlPanel title="The atmosphere" subtitle="Choose the scene, then preview a short celebration before sending.">
            <div className="scene-option-grid">
              {(['studio','horizon','starlight','confetti','fireworks'] as const).map((style) => (
                <button key={style} type="button" className="scene-option" data-style={style}
                  aria-pressed={(config.sceneStyle ?? 'studio') === style} onClick={() => setSceneOptions({sceneStyle:style})}>
                  <span className="scene-option-swatch" aria-hidden="true" /><span>{({studio:'Velvet studio',horizon:'Golden horizon',starlight:'Starlight',confetti:'Party confetti',fireworks:'Midnight fireworks'})[style]}</span>
                </button>
              ))}
            </div>
            <label className="grid gap-2 text-sm text-white/80">Reveal celebration
              <select aria-label="Reveal celebration" value={config.celebrationFx ?? 'confetti'} className="min-h-11 rounded-lg border border-white/15 bg-[#263b34] px-3"
                onChange={(event) => { const value = event.currentTarget.value; if(value === 'none' || value === 'confetti' || value === 'fireworks') setSceneOptions({celebrationFx:value}); }}>
                <option value="none">None</option><option value="confetti">Confetti</option><option value="fireworks">Fireworks</option>
              </select>
            </label>
            <button type="button" className="atelier-secondary" disabled={config.celebrationFx === 'none'} onClick={() => {
              const preview = document.getElementById('cake-preview');
              if (preview && (preview.getBoundingClientRect().top < 0 || preview.getBoundingClientRect().bottom > window.innerHeight)) preview.scrollIntoView({block:'center',behavior:'instant'});
              requestAnimationFrame(() => setPreviewSeed((seed) => seed + 1));
            }}>Preview celebration</button>
          </ControlPanel>

</section>
          <section className="atelier-step" id="message"><header><span>03</span><h2>Say something sweet</h2></header>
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
                    {config.topperMode === 'photo' && getLocalTopperPhoto(config.topperImage) ? (
                      <NextImage src={getLocalTopperPhoto(config.topperImage) ?? ''} unoptimized width={512} height={512} alt="Uploaded topper preview" className="h-full w-full object-cover" />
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
                      {getLocalTopperPhoto(config.topperImage) ? (
                        <NextImage src={getLocalTopperPhoto(config.topperImage) ?? ''} unoptimized width={512} height={512} alt="Topper photo preview" className="h-full w-full object-cover" />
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
          <SliderField label="Banner size" value={config.bannerScale ?? 1} min={0.8} max={1.5} step={0.05} suffix="×" onChange={(value) => setSceneOptions({bannerScale:value})} />
          </ControlPanel>
</section>
          <section className="atelier-step" id="share"><header><span>04</span><h2>Send the surprise</h2></header>
          <ControlPanel title="Delivery & sharing" subtitle="Create a private link and decide when the wish becomes available.">
            <div className="space-y-5">
              <p className="text-sm leading-6 text-white/62">Cakey creates a random link that does not include the recipient’s name. Share it only with the people you want to open the gift.</p>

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
          <ControlPanel title="Save and send" subtitle="Keep a draft on this device or create your private gift link.">
            <button ref={rehearsalTrigger} type="button" className="atelier-secondary" onClick={() => setRehearsal({config: normalizeCakeConfig(config), scheduledFor: scheduledRevealAt})}>Preview as recipient</button>
            <p className="text-sm text-white/72">Rehearse opening your surprise on this device, without publishing a link.</p>
            <div className="space-y-5">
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
</section>
        </div>
      </div>
      <div className="atelier-below-editor">
          <section className="atelier-faq" aria-label="Frequently asked questions">
            <h2>A little more about Cakey</h2>
            <details><summary>Can I create a birthday cake online with Cakey?</summary><p>Yes. Start with a preset, customize the frosting, candles, topper and message, then generate a shareable cake link.</p></details>
            <details><summary>Is Cakey a good birthday cake maker for fast setups?</summary><p>The birthday-ready themes let you make a polished gift in just a few edits.</p></details>
            <details><summary>Can I share a custom cake link?</summary><p>Cakey generates a private, random link that is not indexed. Anyone with the link can view the gift after any scheduled reveal time, so share it only with your intended recipients.</p></details>
            <details><summary>Does scheduling send the gift automatically?</summary><p>No. Scheduling controls when the surprise unlocks. You still need to send the private link yourself.</p></details>
            <details><summary>Does the recipient need a microphone or a 3D-capable device?</summary><p>No. The recipient can tap to open the wish without a microphone. If 3D is unavailable, Cakey provides an illustrated cake preview.</p></details>
          </section>
      </div>
      {rehearsal && <RecipientRehearsal config={rehearsal.config} scheduledFor={rehearsal.scheduledFor} onClose={() => {setRehearsal(null); requestAnimationFrame(() => rehearsalTrigger.current?.focus({preventScroll:true}));}} />}
      <footer className="atelier-footer"><span>Cakey · made for little celebrations</span><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}
