'use client';

import { useEffect, useRef, useState } from 'react';
import { createKeepsake } from '../../lib/keepsake';
import type { CakeConfig } from '../../lib/types';

/** Rendered only after a real authorized reveal. No upload or API call. */
export function KeepsakeDownload({config}: {config: CakeConfig}) {
  const [status,setStatus]=useState<'idle'|'working'|'ready'|'error'>('idle');
  const [url,setUrl]=useState<string|null>(null);
  const currentUrl=useRef<string|null>(null);
  const alive=useRef(true);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;if(currentUrl.current)URL.revokeObjectURL(currentUrl.current);}},[]);
  async function download(){
    setStatus('working');
    try{
      const blob=await createKeepsake(config);
      if(!alive.current)return;
      if(currentUrl.current)URL.revokeObjectURL(currentUrl.current);
      const href=URL.createObjectURL(blob);currentUrl.current=href;setUrl(href);
      const a=document.createElement('a');a.href=href;a.download='cakey-keepsake.png';a.click();
      setStatus('ready');
    }catch{if(alive.current)setStatus('error');}
  }
  return <div className="keepsake-actions">
    <button type="button" className="atelier-primary" onClick={()=>void download()} disabled={status==='working'}>{status==='working'?'Preparing keepsake…':'Download keepsake'}</button>
    {config.topperMode==='photo'&&<p className="keepsake-note">Your photo stays out of the downloaded illustration.</p>}
    <div className="keepsake-note" role="status" aria-live="polite">
      {status==='ready'&&url?<span>Your image is ready. <a href={url} download="cakey-keepsake.png">Save PNG</a> or <a href={url} target="_blank" rel="noopener noreferrer">open image</a>.</span>:status==='error'?'The image could not be created. Try again, or use your browser’s print option to save the opening wish.':''}
    </div>
  </div>;
}
