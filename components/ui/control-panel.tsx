'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

type ControlPanelProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function ControlPanel({ title, subtitle, children, footer, className }: ControlPanelProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 140, damping: 18 }}
      className={cn('rounded-[32px] border border-white/12 bg-white/10 p-5 shadow-glass backdrop-blur-xl', className)}
      role="region"
      aria-label={title}
    >
      <div className="mb-5 space-y-2">
        <p className="text-[0.68rem] uppercase tracking-[0.35em] text-white/45">Attafii.dev</p>
        <h2 className="font-display text-2xl text-white">{title}</h2>
        {subtitle ? <p className="max-w-prose text-sm leading-6 text-white/65">{subtitle}</p> : null}
      </div>
      <div className="space-y-5">{children}</div>
      {footer ? <div className="mt-5 border-t border-white/10 pt-5">{footer}</div> : null}
    </motion.section>
  );
}