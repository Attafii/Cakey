'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GiftPreview, GiftReveal } from '../lib/share-contract';
import { ControlPanel } from './ui/control-panel';
import { ThemeToggle } from './ui/theme-toggle';
import { WishCard } from './ui/wish-card';
import { useBlowDetection, useCelebrationAudio } from '../lib/audio';

const CakeCanvas = dynamic(() => import('./scene/cake-canvas').then((module) => module.CakeCanvas), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-[30rem] place-items-center text-sm text-white/60">Loading the gift scene…</div>
});

type Snapshot = { preview: GiftPreview; localTick: number };

export function ShareScreen({ giftKey }: { giftKey: string }) {
  const reduceMotion = useReducedMotion();
  const endpoint = '/api/cakes/' + encodeURIComponent(giftKey);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [wish, setWish] = useState<GiftReveal | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [revealError, setRevealError] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const pendingReveal = useRef<AbortController | null>(null);
  const pendingPreview = useRef<AbortController | null>(null);
  const { playBlowCue, playRevealCue, startMusic, stopMusic, musicPlaying } = useCelebrationAudio();

  const refresh = useCallback(async () => {
    if (pendingPreview.current) return;
    const aborter = new AbortController();
    pendingPreview.current = aborter;
    setLoadError(null);
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal: aborter.signal });
      if (!response.ok) {
        throw new Error(response.status === 404 ? 'This gift link could not be found.' : 'The gift could not load right now. Please try again.');
      }
      const preview: GiftPreview = await response.json();
      if (!aborter.signal.aborted) setSnapshot({ preview, localTick: performance.now() });
    } catch (error) {
      if (!aborter.signal.aborted) setLoadError(error instanceof Error ? error.message : 'The gift could not load right now.');
    } finally {
      if (pendingPreview.current === aborter) pendingPreview.current = null;
    }
  }, [endpoint]);

  useEffect(() => {
    void refresh();
    return () => {
      pendingPreview.current?.abort();
      pendingReveal.current?.abort();
      pendingPreview.current = null;
      pendingReveal.current = null;
    };
  }, [refresh]);

  useEffect(() => {
    if (snapshot?.preview.state !== 'scheduled' || loadError) return;
    const delay = Date.parse(snapshot.preview.scheduledFor) - Date.parse(snapshot.preview.serverNow);
    if (!Number.isFinite(delay)) return;
    const remaining = () => Math.max(0, delay - (performance.now() - snapshot.localTick));
    const update = () => setTimeLeft(remaining());
    update();
    const interval = window.setInterval(update, 1000);
    let timer: number | undefined;
    const verifyWhenDue = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      if (document.hidden) return;
      if (remaining() <= 0) {
        void refresh();
        return;
      }
      // Resynchronize only near the scheduled time or when the tab becomes visible.
      timer = window.setTimeout(() => {
        if (!document.hidden) void refresh();
      }, Math.max(2000, Math.min(900_000, remaining() + 200)));
    };
    verifyWhenDue();
    document.addEventListener('visibilitychange', verifyWhenDue);
    return () => {
      window.clearInterval(interval);
      if (timer !== undefined) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', verifyWhenDue);
    };
  }, [loadError, refresh, snapshot]);

  const ready = snapshot?.preview.state === 'ready' ? snapshot.preview : null;
  const scheduled = snapshot?.preview.state === 'scheduled' ? snapshot.preview : null;
  const reveal = async () => {
    if (!ready || wish || pendingReveal.current) return;
    const aborter = new AbortController();
    pendingReveal.current = aborter;
    setRevealing(true);
    setRevealError(null);
    try {
      const response = await fetch(endpoint, { method: 'POST', cache: 'no-store', signal: aborter.signal });
      if (response.status === 423) {
        const preview: GiftPreview = await response.json();
        if (!aborter.signal.aborted) setSnapshot({ preview, localTick: performance.now() });
        return;
      }
      if (!response.ok) throw new Error('Your wish could not open right now. Please try again.');
      const revealed: GiftReveal = await response.json();
      if (aborter.signal.aborted) return;
      setWish(revealed);
      if (soundEnabled) {
        void playBlowCue().catch(() => undefined);
        void playRevealCue().catch(() => undefined);
      }
    } catch (error) {
      if (!aborter.signal.aborted) setRevealError(error instanceof Error ? error.message : 'Your wish could not open right now.');
    } finally {
      if (pendingReveal.current === aborter) {
        pendingReveal.current = null;
        setRevealing(false);
      }
    }
  };

  const mic = useBlowDetection(() => { void reveal(); });
  const config = wish?.config ?? (ready ? { ...ready.config, message: '', topperImage: null } : null);

  return (
    <main className="atelier-recipient relative isolate min-h-screen overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
      <header className="recipient-nav"><Link href="/" prefetch={false} className="atelier-brand">Cakey<span className="atelier-brand-dot">.</span></Link><ThemeToggle /></header>
      <div className={config
        ? 'mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(280px,420px)_minmax(0,1fr)] lg:items-start'
        : 'mx-auto grid max-w-xl grid-cols-[minmax(0,1fr)] pt-12 sm:pt-24'}>
        <div className="order-2 min-w-0 space-y-5 lg:order-1">
          <div className={config ? 'recipient-heading' : 'recipient-heading text-center'}>
            {!config && <div aria-hidden="true" className="recipient-envelope" />}
            <p className="text-xs uppercase tracking-[0.2em] text-[#efcc90]">A private surprise</p>
            <h1 className="mt-3 font-display text-5xl tracking-tight text-white sm:text-6xl">{ready ? 'Make a wish.' : 'A little magic.'}</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/75">
              {ready ? 'Your gift is ready. Blow or tap to put out the candles and open the wish.' : 'Someone made you a cake with Cakey.'}
            </p>
          </div>
          {loadError ? (
            <ControlPanel title="Gift unavailable" subtitle={loadError}>
              <button type="button" className={button} onClick={() => void refresh()}>Try again</button>
            </ControlPanel>
          ) : scheduled ? (
            <ControlPanel title="Not quite time yet" subtitle="Your surprise stays private until the scheduled reveal.">
              <p className="text-sm leading-6 text-white/75">
                {Number.isFinite(Date.parse(scheduled.scheduledFor)) ? new Date(scheduled.scheduledFor).toLocaleString() : 'Reveal time unavailable'}
              </p>
              {timeLeft !== null && <p className="mt-3 font-display text-3xl text-white">{formatCountdown(timeLeft)}</p>}
            </ControlPanel>
          ) : ready ? (
            <ControlPanel title="Make a wish" subtitle="Choose the microphone or use the tap button. No microphone is needed to open your gift.">
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => { mic.stop(); void reveal(); }} disabled={revealing || Boolean(wish)} className={button}>
                  {wish ? 'Wish unlocked' : revealing ? 'Opening wish…' : 'Tap to blow the candles'}
                </button>
                {mic.listening ? (
                  <button type="button" className={outline} onClick={mic.stop}>Stop microphone</button>
                ) : (
                  <button type="button" className={outline} onClick={() => void mic.start()} disabled={revealing || Boolean(wish) || mic.starting}>
                    {mic.starting ? 'Requesting access…' : 'Enable microphone'}
                  </button>
                )}
              </div>
              {mic.listening && <progress className="mt-4 w-full" aria-label="Microphone level" max={1} value={mic.level} />}
              {(mic.error || revealError) && <p role="status" className="mt-3 text-sm text-amber-200">{revealError || mic.error}</p>}
              <button type="button" className={outline + ' mt-4'} onClick={() => setSoundEnabled(!soundEnabled)} aria-pressed={soundEnabled}>
                Sound cues: {soundEnabled ? 'On' : 'Off'}
              </button>
              <button type="button" className={outline + ' mt-4 ml-2'} onClick={() => {
                if (musicPlaying) stopMusic();
                else void startMusic().catch(() => undefined);
              }} aria-pressed={musicPlaying}>Music: {musicPlaying ? 'On' : 'Off'}</button>
            </ControlPanel>
          ) : <p role="status" className="text-sm text-white/60">Opening your gift…</p>}
        </div>
        {config && (
          <div className="recipient-gift-stage order-1 relative min-w-0 lg:sticky lg:top-6 lg:order-2">
          <div className="relative min-w-0 min-h-[28rem] overflow-hidden rounded-[28px] border border-white/15 bg-white/5 lg:h-[calc(100svh-3rem)]">
            <CakeCanvas giftConfig={config} giftRevealed={Boolean(wish)} giftConfettiSeed={wish ? 1 : 0} />
            <AnimatePresence>
              {wish && <motion.div key="wish-backdrop" aria-hidden="true" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} className="pointer-events-none absolute inset-0 z-10 bg-[#061914]/20" />}
            </AnimatePresence>
          </div>
          <AnimatePresence>{wish && <WishCard key="wish" config={config} shareId="Private gift" keepsakeConfig={wish.config} />}</AnimatePresence>
          </div>
        )}
      </div>
    </main>
  );
}

const button = 'inline-flex items-center justify-center rounded-full border border-white/14 bg-white px-5 py-3 text-sm font-medium text-slate-950 disabled:cursor-not-allowed disabled:opacity-60';
const outline = 'inline-flex items-center justify-center rounded-full border border-white/20 px-5 py-3 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60';
function formatCountdown(ms: number) {
  if (ms <= 0) return 'Checking reveal time…';
  const seconds = Math.ceil(ms / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return [days ? days + 'd' : '', hours ? hours + 'h' : '', minutes ? minutes + 'm' : '', (seconds % 60) + 's'].filter(Boolean).join(' ');
}