'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';

type WishCardProps = {
  message: string;
  shareId: string;
};

export function WishCard({ message, shareId }: WishCardProps) {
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
      className="absolute bottom-4 left-4 right-4 mx-auto w-full max-w-[28rem] rounded-[32px] border border-white/15 bg-white/12 p-6 shadow-glass backdrop-blur-xl sm:bottom-auto sm:left-auto sm:right-6 sm:top-6"
    >
      <p className="text-[0.68rem] uppercase tracking-[0.35em] text-white/45">Wish card</p>
      <h3 className="mt-3 font-display text-3xl text-white">Your message is unlocked</h3>
      <p className="mt-4 whitespace-pre-wrap text-base leading-7 text-white/82">{message}</p>
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-white/55">
        <span>Share ID</span>
        <span className="font-mono tracking-[0.24em] text-white/75">{shareId}</span>
      </div>
    </motion.article>
  );
}