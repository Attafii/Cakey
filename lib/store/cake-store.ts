'use client';

import { create } from 'zustand';
import { DEFAULT_CAKE_CONFIG, normalizeCakeConfig } from '../cake-config';
import type { CakeConfig } from '../types';

type CakeStore = {
  config: CakeConfig;
  shareId: string | null;
  shareUrl: string | null;
  publishing: boolean;
  error: string | null;
  revealed: boolean;
  listening: boolean;
  micLevel: number;
  confettiSeed: number;
  hydrateConfig: (config: Partial<CakeConfig>) => void;
  setLayers: (layers: number) => void;
  setCandles: (candles: number) => void;
  setFrostingColor: (color: string) => void;
  setCakeColor: (color: string) => void;
  setMetalness: (metalness: number) => void;
  setRoughness: (roughness: number) => void;
  setCakeName: (cakeName: string) => void;
  setCakeText: (cakeText: string) => void;
  setMessage: (message: string) => void;
  setShareIdentity: (shareId: string | null) => void;
  setListening: (listening: boolean) => void;
  setMicLevel: (level: number) => void;
  setRevealed: (revealed: boolean) => void;
  triggerConfetti: () => void;
  publish: () => Promise<{ id: string; shareUrl: string }>;
  resetSession: () => void;
};

function mergeConfig(current: CakeConfig, patch: Partial<CakeConfig>): CakeConfig {
  return normalizeCakeConfig({ ...current, ...patch });
}

export const useCakeStore = create<CakeStore>((set, get) => ({
  config: DEFAULT_CAKE_CONFIG,
  shareId: null,
  shareUrl: null,
  publishing: false,
  error: null,
  revealed: false,
  listening: false,
  micLevel: 0,
  confettiSeed: 0,
  hydrateConfig: (config) => {
    set({ config: normalizeCakeConfig(config) });
  },
  setLayers: (layers) => {
    set((state) => ({ config: mergeConfig(state.config, { layers }) }));
  },
  setCandles: (candles) => {
    set((state) => ({ config: mergeConfig(state.config, { candles }) }));
  },
  setFrostingColor: (frostingColor) => {
    set((state) => ({ config: mergeConfig(state.config, { frostingColor }) }));
  },
  setCakeColor: (cakeColor) => {
    set((state) => ({ config: mergeConfig(state.config, { cakeColor }) }));
  },
  setMetalness: (metalness) => {
    set((state) => ({ config: mergeConfig(state.config, { metalness }) }));
  },
  setRoughness: (roughness) => {
    set((state) => ({ config: mergeConfig(state.config, { roughness }) }));
  },
  setCakeName: (cakeName) => {
    set((state) => ({ config: mergeConfig(state.config, { cakeName }) }));
  },
  setCakeText: (cakeText) => {
    set((state) => ({ config: mergeConfig(state.config, { cakeText }) }));
  },
  setMessage: (message) => {
    set((state) => ({ config: mergeConfig(state.config, { message }) }));
  },
  setShareIdentity: (shareId) => {
    set({ shareId, shareUrl: shareId ? `/${shareId}` : null });
  },
  setListening: (listening) => {
    set({ listening });
  },
  setMicLevel: (level) => {
    set({ micLevel: Math.max(0, level) });
  },
  setRevealed: (revealed) => {
    set({ revealed });
  },
  triggerConfetti: () => {
    set((state) => ({ confettiSeed: state.confettiSeed + 1 }));
  },
  publish: async () => {
    set({ publishing: true, error: null });

    try {
      const response = await fetch('/api/cakes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ config: get().config })
      });

      const payload = (await response.json().catch(() => ({}))) as {
        id?: string;
        shareUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.id || !payload.shareUrl) {
        throw new Error(payload.error ?? 'Unable to publish cake.');
      }

      const shareUrl = payload.shareUrl.startsWith('/') ? payload.shareUrl : `/${payload.shareUrl}`;
      set({ publishing: false, shareId: payload.id, shareUrl });

      return { id: payload.id, shareUrl };
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Unable to publish cake.';
      set({ publishing: false, error: message });
      throw new Error(message);
    }
  },
  resetSession: () => {
    set({
      shareId: null,
      shareUrl: null,
      publishing: false,
      error: null,
      revealed: false,
      listening: false,
      micLevel: 0,
      confettiSeed: 0
    });
  }
}));