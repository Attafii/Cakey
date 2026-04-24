'use client';

import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { CakeRecord } from '../lib/types';
import { ControlPanel } from './ui/control-panel';
import { WishCard } from './ui/wish-card';
import { useBlowDetection, useCelebrationAudio } from '../lib/audio';
import { useCakeStore } from '../lib/store/cake-store';

const CakeCanvas = dynamic(() => import('./scene/cake-canvas').then((module) => module.CakeCanvas), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[42rem] place-items-center rounded-[32px] border border-white/12 bg-white/5 text-sm text-white/55 lg:h-[calc(100vh-3rem)] lg:min-h-[46rem]">
      Loading the gift scene...
    </div>
  )
});

type ShareScreenProps = {
  initialRecord: CakeRecord;
};

export function ShareScreen({ initialRecord }: ShareScreenProps) {
  const hydrateConfig = useCakeStore((state) => state.hydrateConfig);
  const setShareIdentity = useCakeStore((state) => state.setShareIdentity);
  const setRevealed = useCakeStore((state) => state.setRevealed);
  const triggerConfetti = useCakeStore((state) => state.triggerConfetti);
  const setListening = useCakeStore((state) => state.setListening);
  const setMicLevel = useCakeStore((state) => state.setMicLevel);
  const soundEnabled = useCakeStore((state) => state.soundEnabled);
  const musicEnabled = useCakeStore((state) => state.musicEnabled);
  const setSoundEnabled = useCakeStore((state) => state.setSoundEnabled);
  const setMusicEnabled = useCakeStore((state) => state.setMusicEnabled);
  const config = useCakeStore((state) => state.config);
  const revealed = useCakeStore((state) => state.revealed);
  const shareId = useCakeStore((state) => state.shareId);
  const [now, setNow] = useState(() => Date.now());
  const { playBlowCue, playRevealCue, playToggleCue, startMusic, stopMusic } = useCelebrationAudio();
  const scheduledForValue = initialRecord.scheduled_for;
  const scheduledFor = scheduledForValue ? new Date(scheduledForValue) : null;
  const revealLocked = Boolean(scheduledFor && now < scheduledFor.getTime());
  const scheduledLabel = formatScheduledRevealAt(scheduledForValue);
  const countdownLabel = scheduledFor ? formatCountdown(scheduledFor.getTime() - now) : null;

  useEffect(() => {
    hydrateConfig(initialRecord.config);
    setShareIdentity(initialRecord.slug ?? initialRecord.id);
    setRevealed(false);
  }, [hydrateConfig, initialRecord.config, initialRecord.id, initialRecord.slug, setRevealed, setShareIdentity]);

  useEffect(() => {
    if (!scheduledFor) {
      return;
    }

    const tick = () => setNow(Date.now());

    tick();
    const interval = window.setInterval(tick, 1000);

    return () => window.clearInterval(interval);
  }, [scheduledForValue]);

  useEffect(() => {
    if (!musicEnabled) {
      stopMusic();
      return;
    }

    void startMusic().catch(() => undefined);
  }, [musicEnabled, startMusic, stopMusic]);

  const { start, stop, level, listening, error } = useBlowDetection(() => {
    if (soundEnabled) {
      void playBlowCue().catch(() => undefined);
      void playRevealCue().catch(() => undefined);
    }

    setRevealed(true);
    triggerConfetti();
    stop();
  });

  useEffect(() => {
    setMicLevel(level);
  }, [level, setMicLevel]);

  useEffect(() => {
    setListening(listening);
  }, [listening, setListening]);

  return (
    <main className="relative isolate min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[minmax(320px,420px)_1fr] lg:items-start">
        <div className="order-2 space-y-5 lg:order-1">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05, type: 'spring', stiffness: 120, damping: 18 }}>
            <p className="text-xs uppercase tracking-[0.34em] text-white/45">Attafii.dev gift experience</p>
            <h1 className="mt-3 font-display text-5xl tracking-tight text-white sm:text-6xl">Cakey</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/68">
              The wish is locked inside the scene. The recipient must blow out the candles to reveal the message.
            </p>
          </motion.div>

          <ControlPanel
            title="Blow to unlock"
            subtitle={
              revealLocked
                ? 'This wish is scheduled for a later delivery, so the microphone stays paused until the reveal time.'
                : 'Microphone input is monitored in real time to detect a strong exhale over the candle flames.'
            }
          >
            <div className="space-y-4">
              {scheduledFor ? (
                <div className="rounded-[24px] border border-white/10 bg-white/6 p-4">
                  <p className="text-[0.64rem] uppercase tracking-[0.34em] text-white/45">Scheduled delivery</p>
                  <p className="mt-2 text-sm leading-6 text-white/72">Unlocks on {scheduledLabel}.</p>
                  <p className="mt-3 font-display text-3xl text-white">{revealLocked ? countdownLabel : 'Ready now'}</p>
                </div>
              ) : null}
              <p className="text-sm leading-6 text-white/70">
                {revealLocked
                  ? 'The candles become interactive once the scheduled delivery time arrives.'
                  : 'Enable the microphone, then blow toward the candle flames. A confetti burst and glass card appear only after the burn-out threshold is detected.'}
              </p>
              <button
                type="button"
                onClick={start}
                disabled={listening || revealed || revealLocked}
                className="inline-flex items-center justify-center rounded-full border border-white/14 bg-white px-5 py-3 text-sm font-medium text-slate-950 transition hover:scale-[1.01] hover:bg-white/95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {revealed ? 'Wish unlocked' : revealLocked ? 'Waiting for schedule' : listening ? 'Listening…' : 'Enable microphone'}
              </button>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-white/70">
                  <span>Blow level</span>
                  <span className="font-mono text-xs text-white/45">{Math.round(level * 100)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    animate={{ width: `${Math.min(100, Math.round(level * 280))}%` }}
                    transition={{ type: 'spring', stiffness: 160, damping: 24 }}
                    className="h-full rounded-full bg-gradient-to-r from-white/25 via-white to-amber-200"
                  />
                </div>
              </div>
              {error ? <p className="text-sm leading-6 text-amber-200/90">{error}</p> : null}
            </div>
          </ControlPanel>

          <ControlPanel title="Sound mood" subtitle="Keep the celebration subtle, then let the reveal bloom when the candles go out.">
            <div className="space-y-3">
              <ToggleRow
                label="Sound cues"
                description="Tiny chimes for theme changes, saves, and the candle blow."
                enabled={soundEnabled}
                onChange={async (enabled) => {
                  setSoundEnabled(enabled);
                  if (enabled) {
                    await playToggleCue().catch(() => undefined);
                  }
                }}
              />
              <ToggleRow
                label="Music"
                description="A soft looping soundtrack that stays out of the way."
                enabled={musicEnabled}
                onChange={async (enabled) => {
                  setMusicEnabled(enabled);
                  if (enabled) {
                    await playToggleCue().catch(() => undefined);
                    await startMusic().catch(() => undefined);
                  } else {
                    stopMusic();
                  }
                }}
              />
            </div>
          </ControlPanel>
        </div>

        <div className="order-1 relative min-h-[42rem] overflow-hidden rounded-[32px] border border-white/12 bg-white/5 shadow-glass lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:min-h-[46rem] lg:order-2 lg:self-start">
          <CakeCanvas />
          <AnimatePresence>
            {revealed ? (
              <motion.div
                key="wish-backdrop"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="pointer-events-none absolute inset-0 z-10 bg-slate-950/45 backdrop-blur-sm"
              />
            ) : null}
            {revealed ? <WishCard key={shareId ?? initialRecord.id} config={config} shareId={shareId ?? initialRecord.id} /> : null}
          </AnimatePresence>
        </div>
      </div>
    </main>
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
        className={
          enabled
            ? 'relative inline-flex h-8 w-14 flex-none items-center rounded-full bg-white/90 transition'
            : 'relative inline-flex h-8 w-14 flex-none items-center rounded-full bg-white/14 transition'
        }
        aria-hidden="true"
      >
        <span
          className={
            enabled
              ? 'ml-[1.45rem] h-6 w-6 rounded-full bg-slate-950 shadow-sm transition'
              : 'ml-1 h-6 w-6 rounded-full bg-white shadow-sm transition'
          }
        />
      </span>
    </button>
  );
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

function formatCountdown(millisecondsUntilReveal: number) {
  const totalSeconds = Math.max(0, Math.floor(millisecondsUntilReveal / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];

  if (days > 0) {
    parts.push(`${days}d`);
  }

  if (days > 0 || hours > 0) {
    parts.push(`${hours}h`);
  }

  if (days > 0 || hours > 0 || minutes > 0) {
    parts.push(`${minutes}m`);
  }

  parts.push(`${seconds}s`);

  return parts.join(' ');
}