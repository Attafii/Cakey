'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CAKE_PRESETS, DEFAULT_CAKE_CONFIG, normalizeCakeConfig } from '../cake-config';
import type { CakeConfig, CakePublishOptions, SavedCakeDraft } from '../types';

const STORAGE_NAME = 'cakey-studio-state';
const MAX_DRAFTS = 6;

const storage = createJSONStorage(() => ({
  getItem: (name: string) => {
    if (typeof window === 'undefined') {
      return null;
    }

    return window.localStorage.getItem(name);
  },
  setItem: (name: string, value: string) => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(name, value);
  },
  removeItem: (name: string) => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.removeItem(name);
  }
}));

type CakeStore = {
  config: CakeConfig;
  shareId: string | null;
  shareUrl: string | null;
  shareSlug: string;
  scheduledRevealAt: string | null;
  publishing: boolean;
  error: string | null;
  revealed: boolean;
  listening: boolean;
  micLevel: number;
  confettiSeed: number;
  recentDrafts: SavedCakeDraft[];
  soundEnabled: boolean;
  musicEnabled: boolean;
  hydrateConfig: (config: Partial<CakeConfig>) => void;
  applyPreset: (presetId: string) => void;
  setLayers: (layers: number) => void;
  setSceneOptions: (patch: Pick<Partial<CakeConfig>, 'sceneStyle' | 'bannerScale' | 'celebrationFx'>) => void;
  setCandles: (candles: number) => void;
  setGarnish: (garnish: CakeConfig['garnish']) => void;
  setFrostingColor: (color: string) => void;
  setCakeColor: (color: string) => void;
  setMetalness: (metalness: number) => void;
  setRoughness: (roughness: number) => void;
  setCakeName: (cakeName: string) => void;
  setCakeText: (cakeText: string) => void;
  setMessage: (message: string) => void;
  setOccasion: (occasion: string) => void;
  setAge: (age: string) => void;
  setTopperMode: (mode: CakeConfig['topperMode']) => void;
  setTopperAvatar: (avatar: CakeConfig['topperAvatar']) => void;
  setTopperImage: (image: string | null) => void;
  saveCurrentDraft: () => SavedCakeDraft | null;
  duplicateCurrentDraft: () => SavedCakeDraft | null;
  duplicateDraft: (draftId: string) => SavedCakeDraft | null;
  loadDraft: (draftId: string) => void;
  removeDraft: (draftId: string) => void;
  clearDrafts: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setShareSlug: (slug: string) => void;
  setScheduledRevealAt: (scheduledRevealAt: string | null) => void;
  setShareIdentity: (shareId: string | null) => void;
  setListening: (listening: boolean) => void;
  setMicLevel: (level: number) => void;
  setRevealed: (revealed: boolean) => void;
  triggerConfetti: () => void;
  publish: () => Promise<{ id: string; shareUrl: string } | null>;
  resetSession: () => void;
};

function mergeConfig(current: CakeConfig, patch: Partial<CakeConfig>): CakeConfig {
  return normalizeCakeConfig({ ...current, ...patch });
}

function draftSignature(config: CakeConfig) {
  return JSON.stringify(config);
}

function draftTitle(config: CakeConfig) {
  const name = config.cakeName.trim();
  if (name) {
    return name;
  }

  const occasion = config.occasion.trim();
  if (occasion) {
    return occasion;
  }

  const preset = CAKE_PRESETS.find((entry) => entry.id === config.themeId);
  return preset?.title ?? 'Untitled cake';
}

function upsertDraft(drafts: SavedCakeDraft[], nextDraft: SavedCakeDraft) {
  const nextSignature = draftSignature(nextDraft.config);
  const filtered = drafts.filter((draft) => draft.id !== nextDraft.id && draftSignature(draft.config) !== nextSignature);
  return [nextDraft, ...filtered].slice(0, MAX_DRAFTS);
}

function buildPublishOptions(state: CakeStore): CakePublishOptions {
  return {
    shareSlug: state.shareSlug,
    scheduledRevealAt: state.scheduledRevealAt
  };
}

function formatPublishErrorMessage(caughtError: unknown) {
  const message = caughtError instanceof Error ? caughtError.message : 'Unable to publish cake.';

  // When Supabase returns a schema-cache mismatch, surface a clearer message
  // instead of exposing the raw PostgREST error to the user.
  if (/could not find the 'released_at' column of 'cake_configs' in the schema cache/i.test(message)) {
    return 'The database schema cache is missing cake_configs.released_at. Apply the latest migration and refresh the Supabase schema cache, then try again.';
  }

  return message;
}

export const useCakeStore = create<CakeStore>()(
  persist(
    (set, get) => ({
      config: DEFAULT_CAKE_CONFIG,
      shareId: null,
      shareUrl: null,
      shareSlug: '',
      scheduledRevealAt: null,
      publishing: false,
      error: null,
      revealed: false,
      listening: false,
      micLevel: 0,
      confettiSeed: 0,
      recentDrafts: [],
      soundEnabled: true,
      musicEnabled: true,
      hydrateConfig: (config) => {
        set({ config: normalizeCakeConfig(config) });
      },
      applyPreset: (presetId) => {
        const preset = CAKE_PRESETS.find((entry) => entry.id === presetId);

        if (!preset) {
          return;
        }

        set({ config: normalizeCakeConfig({ ...DEFAULT_CAKE_CONFIG, ...preset.config, themeId: preset.id }) });
      },
      setSceneOptions: (patch) => {
        set((state) => ({ config: mergeConfig(state.config, patch) }));
      },
      setLayers: (layers) => {
        set((state) => ({ config: mergeConfig(state.config, { layers }) }));
      },
      setCandles: (candles) => {
        set((state) => ({ config: mergeConfig(state.config, { candles }) }));
      },
      setGarnish: (garnish) => {
        set((state) => ({ config: mergeConfig(state.config, { garnish }) }));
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
      setOccasion: (occasion) => {
        set((state) => ({ config: mergeConfig(state.config, { occasion }) }));
      },
      setAge: (age) => {
        set((state) => ({ config: mergeConfig(state.config, { age }) }));
      },
      setTopperMode: (topperMode) => {
        set((state) => ({ config: mergeConfig(state.config, { topperMode }) }));
      },
      setTopperAvatar: (topperAvatar) => {
        set((state) => ({ config: mergeConfig(state.config, { topperAvatar }) }));
      },
      setTopperImage: (topperImage) => {
        set((state) => ({ config: mergeConfig(state.config, { topperImage }) }));
      },
      saveCurrentDraft: () => {
        const current = get().config;
        const draft: SavedCakeDraft = {
          id: crypto.randomUUID(),
          name: draftTitle(current),
          savedAt: new Date().toISOString(),
          config: current,
          sourcePresetId: current.themeId
        };

        set((state) => ({ recentDrafts: upsertDraft(state.recentDrafts, draft) }));

        return draft;
      },
      duplicateCurrentDraft: () => {
        const current = get().config;
        const cloned: SavedCakeDraft = {
          id: crypto.randomUUID(),
          name: `${draftTitle(current)} copy`,
          savedAt: new Date().toISOString(),
          config: current,
          sourcePresetId: current.themeId
        };

        set((state) => ({ recentDrafts: upsertDraft(state.recentDrafts, cloned) }));

        return cloned;
      },
      duplicateDraft: (draftId) => {
        const draft = get().recentDrafts.find((entry) => entry.id === draftId);

        if (!draft) {
          return null;
        }

        const cloned: SavedCakeDraft = {
          id: crypto.randomUUID(),
          name: `${draft.name} copy`,
          savedAt: new Date().toISOString(),
          config: draft.config,
          sourcePresetId: draft.sourcePresetId
        };

        set((state) => ({
          config: draft.config,
          recentDrafts: upsertDraft(state.recentDrafts, cloned)
        }));

        return cloned;
      },
      loadDraft: (draftId) => {
        const draft = get().recentDrafts.find((entry) => entry.id === draftId);

        if (!draft) {
          return;
        }

        set({ config: draft.config });
      },
      removeDraft: (draftId) => {
        set((state) => ({ recentDrafts: state.recentDrafts.filter((draft) => draft.id !== draftId) }));
      },
      clearDrafts: () => {
        set({ recentDrafts: [] });
      },
      setSoundEnabled: (enabled) => {
        set({ soundEnabled: enabled });
      },
      setMusicEnabled: (enabled) => {
        set({ musicEnabled: enabled });
      },
      setShareSlug: (slug) => {
        set({ shareSlug: slug });
      },
      setScheduledRevealAt: (scheduledRevealAt) => {
        set({ scheduledRevealAt });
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
          const publishOptions = buildPublishOptions(get());
          const response = await fetch('/api/cakes', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              config: get().config,
              shareSlug: publishOptions.shareSlug,
              scheduledRevealAt: publishOptions.scheduledRevealAt
            })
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
          const message = formatPublishErrorMessage(caughtError);

          // Keep the error in store state for the UI, but do not rethrow.
          // The caller can inspect the returned null value and avoid an
          // unhandled runtime error during link generation.
          set({ publishing: false, error: message });
          return null;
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
    }),
    {
      name: STORAGE_NAME,
      storage,
      partialize: (state) => ({
        config: state.config,
        recentDrafts: state.recentDrafts,
        soundEnabled: state.soundEnabled,
        musicEnabled: state.musicEnabled,
        shareSlug: state.shareSlug,
        scheduledRevealAt: state.scheduledRevealAt
      })
    }
  )
);