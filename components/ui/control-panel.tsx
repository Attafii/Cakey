'use client';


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
    <section
      className={cn('atelier-panel', className)}
      role="region"
      aria-label={title}
    >
      <div className="mb-5 space-y-2">

        <h2 className="font-display text-2xl text-white">{title}</h2>
        {subtitle ? <p className="max-w-prose text-sm leading-6 text-white/65">{subtitle}</p> : null}
      </div>
      <div className="space-y-5">{children}</div>
      {footer ? <div className="mt-5 border-t border-white/10 pt-5">{footer}</div> : null}
    </section>
  );
}