'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import type { CakeConfig } from '../../lib/types';
import { KeepsakeDownload } from './keepsake-download';

type WishCardProps = {
  config: Pick<CakeConfig, 'cakeName' | 'cakeText' | 'message' | 'occasion' | 'age' | 'topperMode'>;
  shareId: string;
  keepsakeConfig?: CakeConfig;
};

export function WishCard({ config, shareId, keepsakeConfig }: WishCardProps) {
  const reduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    cardRef.current?.focus();
  }, []);

  return (
    <motion.article
      ref={cardRef}
      role="status"
      aria-live="polite"
      tabIndex={-1}
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.32 }}
      className="wish-card absolute bottom-4 left-4 right-4 z-20 mx-auto w-auto max-w-[28rem] max-h-[calc(100%-2rem)] overflow-y-auto rounded-[20px] border border-[#e4c38b]/35 p-5 text-white shadow-[0_20px_50px_rgba(6,25,22,0.45)] sm:bottom-auto sm:left-auto sm:right-6 sm:top-6"

    >
      <p className="text-[0.68rem] uppercase tracking-[0.35em] text-white/60">Wish card</p>
      <h3 className="mt-3 font-display text-3xl text-white">{config.cakeName.trim() || 'Your message is unlocked'}</h3>
      <div className="mt-4 flex flex-wrap gap-2 text-[0.66rem] uppercase tracking-[0.28em] text-white/70">
        {config.occasion.trim() ? <span className="rounded-full border border-white/14 bg-white/10 px-3 py-1 text-white/86">{config.occasion}</span> : null}
        {config.age.trim() ? <span className="rounded-full border border-white/14 bg-white/10 px-3 py-1 text-white/86">Age {config.age}</span> : null}
        <span className="rounded-full border border-white/14 bg-white/10 px-3 py-1 text-white/78">{config.topperMode === 'photo' ? 'Photo topper' : config.topperMode === 'avatar' ? 'Avatar topper' : 'Signature topper'}</span>
      </div>
      {config.cakeText.trim() ? (
        <div className="mt-5 rounded-[24px] border border-white/10 bg-white/8 p-4">
          <p className="text-[0.64rem] uppercase tracking-[0.34em] text-white/60">Dedication</p>
          <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-white/92">{config.cakeText}</p>
        </div>
      ) : null}
      <div className="mt-5 rounded-[24px] border border-white/10 bg-white/10 p-4">
        <p className="text-[0.64rem] uppercase tracking-[0.34em] text-white/60">Unlocked message</p>
        <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-white/92">{config.message}</p>
      </div>
      {keepsakeConfig && <KeepsakeDownload config={keepsakeConfig} />}
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-white/70">
        <span>Share link</span>
        <span className="font-mono tracking-[0.24em] text-white/88">{shareId}</span>
      </div>
    </motion.article>
  );
}