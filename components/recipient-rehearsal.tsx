'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { CakeConfig } from '../lib/types';
import { WishCard } from './ui/wish-card';

const CakeCanvas = dynamic(() => import('./scene/cake-canvas').then((module) => module.CakeCanvas), {
  ssr: false,
  loading: () => <div className="absolute inset-0 grid place-items-center text-sm text-white/75">Preparing your preview.</div>
});

/** Sender-only rehearsal. This component never reads a gift URL or calls a gift API. */
export function RecipientRehearsal({ config, scheduledFor, onClose }: {
  config: CakeConfig; scheduledFor: string | null; onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [waiting, setWaiting] = useState(Boolean(scheduledFor));
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  const sceneConfig = revealed ? config : {
    ...config, message: '', topperImage: null, topperMode: config.topperMode === 'photo' ? 'avatar' as const : config.topperMode
  };

  return (
    <dialog ref={dialogRef} className="recipient-rehearsal" aria-labelledby="recipient-rehearsal-title"
      onCancel={(event) => { event.preventDefault(); close(); }}>
      <header className="recipient-rehearsal-header">
        <div><p className="rehearsal-badge">Preview only · Not published</p>
          <h2 id="recipient-rehearsal-title">Preview as recipient</h2>
        </div>
        <button type="button" className="atelier-secondary" onClick={close} autoFocus>Back to editor</button>
      </header>
      {waiting ? <section className="rehearsal-envelope">
        <div className="recipient-envelope" aria-hidden="true" />
        <h3>Not quite time yet</h3>
        <p>Your surprise stays private until the time you choose.</p>
        {scheduledFor && <p className="rehearsal-date">{new Date(scheduledFor).toLocaleString()}</p>}
        <button type="button" className="atelier-primary" onClick={() => setWaiting(false)}>Skip waiting in preview</button>
      </section> : <div className="rehearsal-content">
        <div className="rehearsal-scene">
          <CakeCanvas giftConfig={sceneConfig} giftRevealed={revealed} giftConfettiSeed={revealed ? 1 : 0} />
        </div>
        {revealed && <WishCard config={config} shareId="Local rehearsal" />}
        <div className="rehearsal-actions">
          <p>{revealed ? 'This is how your wish opens. Your draft is still yours.' : 'Your recipient can tap to blow the candles and reveal the wish. No microphone is needed.'}</p>
          {!revealed ? <button type="button" className="atelier-primary" onClick={() => setRevealed(true)}>Tap to blow the candles</button> :
            <button type="button" className="atelier-primary" onClick={() => { setRevealed(false); setWaiting(Boolean(scheduledFor)); }}>Replay preview</button>}
        </div>
      </div>}
    </dialog>
  );
}
