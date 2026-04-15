'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { CAKE_BODY_PALETTE, CAKE_FROSTING_PALETTE } from '../lib/cake-config';
import { ControlPanel } from './ui/control-panel';
import { cn } from '../lib/utils';
import { useCakeStore } from '../lib/store/cake-store';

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

export function StudioScreen() {
  const config = useCakeStore((state) => state.config);
  const publishing = useCakeStore((state) => state.publishing);
  const error = useCakeStore((state) => state.error);
  const shareUrl = useCakeStore((state) => state.shareUrl);
  const publish = useCakeStore((state) => state.publish);
  const setLayers = useCakeStore((state) => state.setLayers);
  const setCandles = useCakeStore((state) => state.setCandles);
  const setFrostingColor = useCakeStore((state) => state.setFrostingColor);
  const setCakeColor = useCakeStore((state) => state.setCakeColor);
  const setMetalness = useCakeStore((state) => state.setMetalness);
  const setRoughness = useCakeStore((state) => state.setRoughness);
  const setCakeName = useCakeStore((state) => state.setCakeName);
  const setCakeText = useCakeStore((state) => state.setCakeText);
  const setMessage = useCakeStore((state) => state.setMessage);

  const [publishedLink, setPublishedLink] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');

  const handlePublish = async () => {
    const result = await publish();
    const absoluteLink = `${window.location.origin}${result.shareUrl}`;
    setPublishedLink(absoluteLink);
    setCopyState('idle');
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
    } catch {
      setCopyState('error');
    }
  };

  return (
    <main className="relative isolate min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(320px,420px)_1fr] lg:items-start">
        <div className="order-2 space-y-5 lg:order-1">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: 'spring', stiffness: 120, damping: 18 }}>
            <p className="text-xs uppercase tracking-[0.34em] text-white/45">Attafii.dev gift laboratory</p>
            <h1 className="mt-3 font-display text-5xl tracking-tight text-white sm:text-6xl">Cakey</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/68">
              Build a high-end 3D cake, write the wish, and publish a URL that only reveals the message after the recipient blows out the candles.
            </p>
          </motion.div>

          <ControlPanel title="Cake controls" subtitle="Tune the cake in real time with a synchronized Zustand store.">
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

              <label className="grid gap-2">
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

              <label className="grid gap-2">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Top text</span>
                  <span className="font-mono text-xs text-white/45">{config.cakeText.length}/72</span>
                </div>
                <textarea
                  value={config.cakeText}
                  onChange={(event) => setCakeText(event.target.value)}
                  rows={3}
                  maxLength={72}
                  className="min-h-24 rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="Wishing you the sweetest day."
                />
              </label>

              <label className="grid gap-2">
                <div className="flex items-center justify-between text-sm text-white/72">
                  <span>Wish message</span>
                  <span className="font-mono text-xs text-white/45">{config.message.length}/240</span>
                </div>
                <textarea
                  value={config.message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={5}
                  maxLength={240}
                  className="min-h-32 rounded-[24px] border border-white/12 bg-white/6 px-4 py-3 text-sm leading-6 text-white placeholder:text-white/30 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/15"
                  placeholder="Write the message the recipient will unlock."
                />
              </label>

              {error ? <p className="text-sm leading-6 text-rose-200">{error}</p> : null}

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

              {publishedLink ? (
                <div className="rounded-[24px] border border-white/12 bg-white/6 p-4">
                  <p className="text-[0.68rem] uppercase tracking-[0.32em] text-white/45">Share URL</p>
                  <a href={shareUrl ?? publishedLink} className="mt-2 block break-all font-mono text-sm text-white/80 underline-offset-4 hover:underline">
                    {publishedLink}
                  </a>
                </div>
              ) : null}
            </div>
          </ControlPanel>
        </div>

        <div className="order-1 relative min-h-[42rem] overflow-hidden rounded-[32px] border border-white/12 bg-white/5 shadow-glass lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:min-h-[46rem] lg:order-2 lg:self-start">
          <CakeCanvas />
        </div>
      </div>
    </main>
  );
}