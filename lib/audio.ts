'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type BlowDetectionState = {
  start: () => Promise<void>;
  stop: () => void;
  listening: boolean;
  starting: boolean;
  level: number;
  error: string | null;
};

type CelebrationAudioState = {
  primeAudio: () => Promise<void>;
  playSelectCue: () => Promise<void>;
  playSaveCue: () => Promise<void>;
  playDuplicateCue: () => Promise<void>;
  playToggleCue: () => Promise<void>;
  playBlowCue: () => Promise<void>;
  playRevealCue: () => Promise<void>;
  startMusic: () => Promise<void>;
  stopMusic: () => void;
  musicPlaying: boolean;
};

const CELEBRATION_PROGRESSIONS = [
  [261.63, 329.63, 392],
  [293.66, 369.99, 440],
  [329.63, 415.3, 493.88],
  [392, 493.88, 587.33]
] as const;

function createTone(audioContext: AudioContext, frequency: number, duration: number, volume: number, type: OscillatorType = 'sine') {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, audioContext.currentTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration + 0.02);

  return { oscillator, gain };
}

function createNoiseBurst(audioContext: AudioContext, duration: number, volume: number) {
  const sampleRate = audioContext.sampleRate;
  const frameCount = Math.floor(sampleRate * duration);
  const buffer = audioContext.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);

  for (let index = 0; index < frameCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
  }

  const source = audioContext.createBufferSource();
  source.buffer = buffer;

  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 980;
  filter.Q.value = 0.75;

  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, audioContext.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);
  source.start();
  source.stop(audioContext.currentTime + duration + 0.02);
}

export function useBlowDetection(onBlow: () => void): BlowDetectionState {
  const [listening, setListening] = useState(false);
  const [starting, setStarting] = useState(false);
  const generation = useRef(0);
  const pending = useRef(false);
  const timeout = useRef<number | null>(null);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const blowStreakRef = useRef(0);
  const onBlowRef = useRef(onBlow);

  useEffect(() => {
    onBlowRef.current = onBlow;
  }, [onBlow]);

  const cleanup = useCallback(() => {
    generation.current += 1;
    pending.current = false;
    if (timeout.current !== null) window.clearTimeout(timeout.current);
    timeout.current = null;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    analyserRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== 'closed') void context.close().catch(() => undefined);
    blowStreakRef.current = 0;
    setStarting(false);
    setListening(false);
    setLevel(0);
  }, []);

  useEffect(() => {
    const hidden = () => { if (document.hidden) cleanup(); };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', cleanup);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', cleanup);
      cleanup();
    };
  }, [cleanup]);

  const stop = useCallback(() => {
    cleanup();
    setError(null);
  }, [cleanup]);

  const start = useCallback(async () => {
    if (streamRef.current || pending.current) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setError('Microphone unavailable. Use the tap button instead.');
      return;
    }
    const request = ++generation.current;
    pending.current = true;
    setStarting(true);
    setError(null);
    timeout.current = window.setTimeout(() => {
      cleanup();
      setError('Microphone timed out. You can tap to blow out the candles.');
    }, 45_000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (request !== generation.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const audioContext = new window.AudioContext();
      audioContextRef.current = audioContext;
      await audioContext.resume();
      if (request !== generation.current) return;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      audioContext.createMediaStreamSource(stream).connect(analyser);
      analyserRef.current = analyser;
      pending.current = false;
      setStarting(false);
      setListening(true);

      const samples = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        const activeAnalyser = analyserRef.current;
        if (!activeAnalyser || request !== generation.current) return;
        activeAnalyser.getByteTimeDomainData(samples);
        let squares = 0;
        for (const sample of samples) {
          const normalized = (sample - 128) / 128;
          squares += normalized * normalized;
        }
        const rms = Math.sqrt(squares / samples.length);
        setLevel(rms);
        blowStreakRef.current = rms > 0.18 ? blowStreakRef.current + 1 : Math.max(0, blowStreakRef.current - 1);
        if (blowStreakRef.current >= 7) {
          stop();
          onBlowRef.current();
          return;
        }
        rafRef.current = window.requestAnimationFrame(loop);
      };
      rafRef.current = window.requestAnimationFrame(loop);
    } catch {
      if (request !== generation.current) return;
      cleanup();
      setError('Microphone could not start. You can tap to blow out the candles.');
    }
  }, [cleanup, stop]);

  return { start, stop, listening, starting, level, error };
}

export function useCelebrationAudio(): CelebrationAudioState {
  const audioContextRef = useRef<AudioContext | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const musicStepRef = useRef(0);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const ensureAudioContext = useCallback(async () => {
    const AudioContextClass = window.AudioContext;

    if (!AudioContextClass) {
      throw new Error('Web Audio API is not available in this browser.');
    }

    let audioContext = audioContextRef.current;

    if (!audioContext) {
      audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;
    }

    if (audioContext.state !== 'running') {
      await audioContext.resume();
    }

    return audioContext;
  }, []);

  const primeAudio = useCallback(async () => {
    await ensureAudioContext();
  }, [ensureAudioContext]);

  const playSoftChord = useCallback(
    async (frequencies: number[], duration: number, volume: number, type: OscillatorType = 'sine') => {
      const audioContext = await ensureAudioContext();

      frequencies.forEach((frequency, index) => {
        const delay = index * 0.015;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + delay);

        gain.gain.setValueAtTime(0.0001, audioContext.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(volume / frequencies.length, audioContext.currentTime + delay + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + delay + duration);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(audioContext.currentTime + delay);
        oscillator.stop(audioContext.currentTime + delay + duration + 0.02);
      });
    },
    [ensureAudioContext]
  );

  const playSelectCue = useCallback(async () => {
    await playSoftChord([523.25, 659.25], 0.18, 0.08, 'triangle');
  }, [playSoftChord]);

  const playSaveCue = useCallback(async () => {
    await playSoftChord([392, 493.88, 587.33], 0.28, 0.1, 'sine');
  }, [playSoftChord]);

  const playDuplicateCue = useCallback(async () => {
    await playSoftChord([329.63, 440, 554.37], 0.24, 0.08, 'triangle');
  }, [playSoftChord]);

  const playToggleCue = useCallback(async () => {
    await playSoftChord([698.46, 880], 0.14, 0.06, 'square');
  }, [playSoftChord]);

  const playBlowCue = useCallback(async () => {
    const audioContext = await ensureAudioContext();
    createNoiseBurst(audioContext, 0.22, 0.12);
    createTone(audioContext, 164.81, 0.28, 0.06, 'triangle');
  }, [ensureAudioContext]);

  const playRevealCue = useCallback(async () => {
    const audioContext = await ensureAudioContext();
    createTone(audioContext, 523.25, 0.24, 0.08, 'triangle');
    createTone(audioContext, 659.25, 0.28, 0.07, 'triangle');
    createTone(audioContext, 783.99, 0.34, 0.06, 'sine');
  }, [ensureAudioContext]);

  const stopMusic = useCallback(() => {
    if (musicTimerRef.current !== null) {
      window.clearInterval(musicTimerRef.current);
      musicTimerRef.current = null;
    }

    musicStepRef.current = 0;
    setMusicPlaying(false);
  }, []);

  const startMusic = useCallback(async () => {
    if (musicTimerRef.current !== null) {
      return;
    }

    const audioContext = await ensureAudioContext();
    setMusicPlaying(true);

    const playStep = () => {
      const step = musicStepRef.current % CELEBRATION_PROGRESSIONS.length;
      const chord = CELEBRATION_PROGRESSIONS[step];

      chord.forEach((frequency, index) => {
        const delay = index * 0.04;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + delay);

        gain.gain.setValueAtTime(0.0001, audioContext.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.018 / chord.length, audioContext.currentTime + delay + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + delay + 0.9);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);
        oscillator.start(audioContext.currentTime + delay);
        oscillator.stop(audioContext.currentTime + delay + 0.96);
      });

      musicStepRef.current += 1;
    };

    playStep();
    musicTimerRef.current = window.setInterval(playStep, 1200);
  }, [ensureAudioContext]);

  useEffect(() => () => {
    stopMusic();
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, [stopMusic]);

  return {
    primeAudio,
    playSelectCue,
    playSaveCue,
    playDuplicateCue,
    playToggleCue,
    playBlowCue,
    playRevealCue,
    startMusic,
    stopMusic,
    musicPlaying
  };
}