'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import type { CakeConfig } from '../../lib/types';

type WishCardProps = {
  config: Pick<CakeConfig, 'cakeName' | 'cakeText' | 'message' | 'occasion' | 'age' | 'topperMode'>;
  shareId: string;
};

export function WishCard({ config, shareId }: WishCardProps) {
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
      initial={{ opacity: 0, y: 30, scale: 0.96, filter: 'blur(12px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: 14, scale: 0.98, filter: 'blur(10px)' }}
      transition={{ type: 'spring', stiffness: 150, damping: 18 }}
      className="absolute bottom-4 left-4 right-4 z-20 mx-auto w-full max-w-[28rem] overflow-hidden rounded-[32px] border border-white/16 bg-transparent p-6 text-white shadow-[0_32px_100px_rgba(2,6,23,0.7)] backdrop-blur-md sm:bottom-auto sm:left-auto sm:right-6 sm:top-6"
      style={{
        backgroundImage: 'linear-gradient(180deg, rgba(2, 6, 23, 0.96) 0%, rgba(15, 23, 42, 0.9) 100%)'
      }}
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
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-white/70">
        <span>Share link</span>
        <span className="font-mono tracking-[0.24em] text-white/88">{shareId}</span>
      </div>
    </motion.article>
  );
}