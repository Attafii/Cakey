'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type BlowDetectionState = {
  start: () => Promise<void>;
  stop: () => void;
  listening: boolean;
  level: number;
  error: string | null;
};

export function useBlowDetection(onBlow: () => void): BlowDetectionState {
  const [listening, setListening] = useState(false);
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
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    analyserRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }

    blowStreakRef.current = 0;
    setListening(false);
    setLevel(0);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    cleanup();
    setError(null);
  }, [cleanup]);

  const start = useCallback(async () => {
    if (listening) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone monitoring is not supported in this browser.');
      return;
    }

    try {
      setError(null);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext;

      if (!AudioContextClass) {
        throw new Error('Web Audio API is not available in this browser.');
      }

      const audioContext = new AudioContextClass();
      await audioContext.resume();

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      streamRef.current = stream;
      setListening(true);

      const samples = new Uint8Array(analyser.frequencyBinCount);
      const threshold = 0.18;
      const requiredStreak = 7;

      const loop = () => {
        const activeAnalyser = analyserRef.current;
        if (!activeAnalyser) {
          return;
        }

        activeAnalyser.getByteTimeDomainData(samples);

        let sumSquares = 0;
        for (let index = 0; index < samples.length; index += 1) {
          const normalized = (samples[index] - 128) / 128;
          sumSquares += normalized * normalized;
        }

        const rms = Math.sqrt(sumSquares / samples.length);
        setLevel(rms);

        if (rms > threshold) {
          blowStreakRef.current += 1;
        } else {
          blowStreakRef.current = Math.max(0, blowStreakRef.current - 1);
        }

        if (blowStreakRef.current >= requiredStreak) {
          onBlowRef.current();
          stop();
          return;
        }

        rafRef.current = window.requestAnimationFrame(loop);
      };

      rafRef.current = window.requestAnimationFrame(loop);
    } catch (caughtError) {
      cleanup();
      setError(caughtError instanceof Error ? caughtError.message : 'Microphone access was denied.');
    }
  }, [cleanup, listening, stop]);

  return { start, stop, listening, level, error };
}