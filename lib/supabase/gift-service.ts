import type { GiftPreview, GiftReveal } from '../share-contract';
import { canUseGiftPhoto, isCakeColor } from './gift-validation';
import type { StoredGift } from './repository';

const isScheduled = (schedule: string | null, now: number) =>
  schedule !== null && (!Number.isFinite(Date.parse(schedule)) || Date.parse(schedule) > now);

export function previewGift(record: StoredGift, now = Date.now()): GiftPreview {
  const { scheduledFor, config } = record;
  const serverNow = new Date(now).toISOString();
  if (scheduledFor !== null && isScheduled(scheduledFor, now)) {
    return { state: 'scheduled', scheduledFor, serverNow };
  }
  return {
    state: 'ready', scheduledFor, serverNow,
    config: {
      layers: config.layers, candles: config.candles,
      frostingColor: isCakeColor(config.frostingColor) ? config.frostingColor : '#f7f4ef',
      cakeColor: isCakeColor(config.cakeColor) ? config.cakeColor : '#f58bc8',
      metalness: config.metalness, roughness: config.roughness,
      cakeName: config.cakeName, cakeText: config.cakeText, themeId: config.themeId,
      occasion: config.occasion, age: config.age, topperAvatar: config.topperAvatar,
      garnish: config.garnish,
      sceneStyle: config.sceneStyle,
      bannerScale: config.bannerScale,
      celebrationFx: config.celebrationFx,
      topperMode: config.topperMode === 'photo' ? 'avatar' : config.topperMode
    }
  };
}

export function revealGift(record: StoredGift, now = Date.now()): GiftReveal | null {
  const preview = previewGift(record, now);
  if (preview.state !== 'ready') return null;
  const { message, topperImage, topperMode } = record.config;
  const photo = topperMode === 'photo' && canUseGiftPhoto(topperImage, true) ? topperImage : null;
  return { config: { ...preview.config, message, topperMode: photo ? 'photo' : preview.config.topperMode, topperImage: photo } };
}