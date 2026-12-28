'use client';

import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitHandle } from 'three-stdlib';
import { CakeMesh } from './cake-mesh';
import { ConfettiBurst } from './confetti-burst';
import { BOARD_BOTTOM, CANDLE_HEIGHT, fitCakeDistance, getCakeLayout } from './cake-shape';
import { cn } from '../../lib/utils';
import { useCakeStore } from '../../lib/store/cake-store';
import type { CakeConfig } from '../../lib/types';

const INITIAL_DIRECTION = new THREE.Vector3(0.04, 0.19, 1).normalize();
const CAMERA_FOV = 35;

class CakeSceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function SceneControls({ layers, bannerScale, reset, onContextLost }: { layers: number; bannerScale: number; reset: number; onContextLost: () => void }) {
  const controls = useRef<OrbitHandle>(null);
  const { camera, gl, size, invalidate } = useThree();

  useLayoutEffect(() => {
    if (!controls.current || !(camera instanceof THREE.PerspectiveCamera) || !size.width || !size.height) return;
    const { center, distance } = fitCakeDistance(layers, size.width / size.height, CAMERA_FOV, INITIAL_DIRECTION, bannerScale);
    controls.current.target.copy(center);
    // Pinch or wheel can magnify the model; reset restores the fully framed view.
    controls.current.minDistance = distance * 0.68;
    controls.current.maxDistance = distance * 1.9;
    camera.position.copy(center).addScaledVector(INITIAL_DIRECTION, distance);
    camera.lookAt(center);
    controls.current.update();
    invalidate();
  }, [camera, invalidate, layers, bannerScale, reset, size.width, size.height]);

  useEffect(() => {
    const canvas = gl.domElement;
    // Vertical touch swipes belong to the page; rotation stays available horizontally.
    canvas.style.touchAction = 'pan-y';
    const onLoss = (event: Event) => { event.preventDefault(); onContextLost(); };
    canvas.addEventListener('webglcontextlost', onLoss);
    return () => canvas.removeEventListener('webglcontextlost', onLoss);
  }, [gl, onContextLost]);

  return (
    <OrbitControls ref={controls} domElement={gl.domElement} enablePan={false} enableDamping={false} enableZoom
      minPolarAngle={Math.PI * 0.20} maxPolarAngle={Math.PI * 0.52} rotateSpeed={0.44} zoomSpeed={0.55} />
  );
}

function CakeIllustration({ config, candlesOut }: { config: CakeConfig; candlesOut: boolean }) {
  const { tiers, top, surface, crown, topperWidth, topperY, topperHeight } = getCakeLayout(config.layers, config.bannerScale);
  const candleCount = Number.isFinite(config.candles) ? Math.min(12, Math.max(1, Math.round(config.candles))) : 4;
  return (
    <div className="absolute inset-0 grid content-center justify-items-center p-8">
      <svg role="img" aria-label={`${tiers.length}-tier cake with ${candleCount} ${candlesOut ? 'unlit' : 'lit'} candles`}
        className="h-auto max-h-[75%] w-full max-w-[28rem]" viewBox={`-2.58 ${-crown - 0.12} 5.16 ${crown + 0.63}`}>
        <ellipse cy=".06" rx="2.32" ry=".22" fill="#0a080c" opacity=".3" />
        <ellipse cy="0" rx="2.27" ry=".16" fill="#d8bf9e" />
        {tiers.map(({ radius, y }) => (
          <g key={y} transform={`translate(0,${-y})`}>
            <rect x={-radius} y="-.55" rx=".085" width={radius * 2} height=".55" fill={config.cakeColor} />
            <rect x={-radius} y="-.24" width={radius * 2} height=".046" fill={config.frostingColor} opacity=".85" />
            <rect x={-radius - 0.01} y="-.60" rx=".07" width={radius * 2 + 0.02} height=".16" fill={config.frostingColor} />
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x={-radius * 0.88 + i * radius * 0.28} y="-.53" rx=".045" width=".09"
                height={0.14 + (i % 3) * 0.032} fill={config.frostingColor} />
            ))}
          </g>
        ))}
        {Array.from({ length: candleCount }, (_, i) => {
          const x = -top.radius * 0.64 + (i + 0.5) * top.radius * 1.28 / candleCount;
          return (
            <g key={i} transform={`translate(${x},${-surface})`}>
              <rect x="-.032" y={-CANDLE_HEIGHT} width=".064" height={CANDLE_HEIGHT} rx=".024" fill="#fff1cf" />
              <line y1={-CANDLE_HEIGHT - 0.04} y2={-CANDLE_HEIGHT} stroke="#392936" strokeWidth=".013" />
              {!candlesOut ? <path d="M0 -.43C-.07 -.49 -.015 -.55 .01 -.61C.015 -.55 .065 -.48 0 -.43" fill="#ffc36e" /> : null}
            </g>
          );
        })}
        <rect x={-topperWidth / 2} y={-topperY - topperHeight * 0.32} rx=".12" width={topperWidth} height={topperHeight * 0.58} fill="#fff1dc" />
        <text y={-topperY - 0.01} textAnchor="middle" fontSize={Math.min(0.22, topperWidth / Math.max(7, config.cakeName.length * 0.62))}
          fill="#653e4e" fontFamily="Georgia, serif">{config.cakeName || config.occasion || 'Cakey'}</text>
      </svg>
      <p className="mt-4 text-center text-xs text-white/75">Illustrated preview · 3D is unavailable</p>
    </div>
  );
}

// A static, single-pass cinematic bloom in the existing WebGL scene.
function SceneBloom({ scene }: { scene: CakeConfig['sceneStyle'] }) {
  const tint = ({ studio:'#b6d5b0',horizon:'#ffd39c',starlight:'#c6d9ff',confetti:'#f4bfd0',fireworks:'#f8ce8b' })[scene ?? 'studio'];
  const uniforms = useMemo(() => ({ tint: { value: new THREE.Color(tint) } }), [tint]);
  return <mesh renderOrder={-100} frustumCulled={false}>
    <planeGeometry args={[2,2]} />
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false} toneMapped={false}
      vertexShader={`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,.9999,1.);}`}
      fragmentShader={`varying vec2 vUv; uniform vec3 tint; void main(){vec2 p=vUv-vec2(.5,.65);float d=length(p*vec2(1.,.8));float halo=1.-smoothstep(.08,.58,d);float sweep=1.-smoothstep(.035,.18,abs(d-.44));float a=.085*halo+.04*sweep;gl_FragColor=vec4(tint,a);
#include <colorspace_fragment>
}`} />
  </mesh>;
}

function CountertopShadow() {
  // Render a small analytical radial shadow instead of an offscreen render + blur passes.
  return (
    <mesh position={[0, BOARD_BOTTOM - 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[7.8, 7.8]} />
      <shaderMaterial transparent depthWrite={false}
        vertexShader={`varying vec2 vUv; void main() { vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
        fragmentShader={`varying vec2 vUv; void main() { float r=distance(vUv,vec2(.5)); gl_FragColor=vec4(.03,.015,.035,.40*(1.-smoothstep(.19,.50,r))); }`} />
    </mesh>
  );
}

function Fireworks({ reduced }: { reduced: boolean }) {
  return <div aria-hidden="true" className={cn('scene-fireworks', reduced && 'reduced')}>
    {[{x:18,y:22},{x:79,y:31},{x:54,y:13}].map((origin, group) => (
      <div key={group} className="firework-origin" style={{ left: origin.x + '%', top: origin.y + '%' }}>
        {Array.from({length: 12}, (_, i) => <i key={i} style={{ '--angle': (i * 30 + group * 15) + 'deg', '--spark': ['#ffc979','#fff2ce','#f6a7a7'][group], '--delay': group * 0.17 + 's' } as CSSProperties} />)}
      </div>
    ))}
  </div>;
}

export function CakeCanvas({
  className, giftConfig, giftRevealed, giftConfettiSeed, previewSeed = 0
}: { className?: string; giftConfig?: CakeConfig; giftRevealed?: boolean; giftConfettiSeed?: number; previewSeed?: number }) {
  const config = useCakeStore((state) => giftConfig ?? state.config);
  const revealed = useCakeStore((state) => giftRevealed ?? state.revealed);
  const confettiSeed = useCakeStore((state) => giftConfettiSeed ?? state.confettiSeed);

  const root = useRef<HTMLDivElement>(null);
  const [webglLost, setWebglLost] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [reset, setReset] = useState(0);
  const [visible, setVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [celebrating, setCelebrating] = useState(false);
  const [dpr, setDpr] = useState(1);

  useEffect(() => {
    // React 19/R3F 9 may reject context creation before its canvas boundary mounts.
    // Probe WebGL2 explicitly, release the probe immediately, then mount the scene.
    try {
      const probe = document.createElement('canvas');
      const context = probe.getContext('webgl2');
      setWebglLost(!context);
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebglLost(true);
    } finally {
      setWebglReady(true);
    }
  }, []);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const quality = window.matchMedia('(min-width: 768px) and (pointer: fine)');
    const update = () => {
      setReducedMotion(motion.matches);
      setDpr(quality.matches ? Math.min(1.35, window.devicePixelRatio) : 1);
    };
    update();
    motion.addEventListener('change', update);
    quality.addEventListener('change', update);
    return () => { motion.removeEventListener('change', update); quality.removeEventListener('change', update); };
  }, []);

  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) return;
    let intersecting = true;
    const update = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; update(); });
    observer.observe(root.current);
    document.addEventListener('visibilitychange', update);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if ((!revealed && !previewSeed) || config.celebrationFx === 'none') {
      setCelebrating(false);
      return;
    }
    setCelebrating(true);
    const timeout = window.setTimeout(() => setCelebrating(false), reducedMotion ? 1600 : 2000);
    return () => window.clearTimeout(timeout);
  }, [confettiSeed, reducedMotion, revealed, previewSeed, config.celebrationFx]);

  const fallback = <CakeIllustration config={config} candlesOut={revealed} />;
  const fx = config.celebrationFx ?? 'confetti';
  const showParticles = visible && celebrating && !reducedMotion && fx === 'confetti' && webglReady && !webglLost;
  const showFireworks = visible && celebrating && fx !== 'none' && (fx === 'fireworks' || reducedMotion || webglLost);
  return (
    <div ref={root} className={cn('cake-scene absolute inset-0', className)} data-scene-style={config.sceneStyle ?? 'studio'}>
      <span aria-hidden="true" className="cake-scene-ornaments" />
      {!webglReady ? <div role="status" className="absolute inset-0 grid place-items-center text-sm text-white/60">Preparing your cake…</div> : webglLost ? fallback : (
        <CakeSceneBoundary fallback={fallback}>
          <Canvas
            aria-label={`${config.layers}-tier interactive cake preview`}
            dpr={dpr}
            frameloop={showParticles ? 'always' : 'demand'}
            fallback={fallback}
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
            camera={{ position: [0, 2, 9], fov: CAMERA_FOV, near: 0.1, far: 100 }}
          >
            <hemisphereLight args={['#fff4e8', '#b99bb1', 1.32]} />
            <directionalLight position={[-4, 7, 5]} intensity={1.55} color="#fff5e9" />
            <directionalLight position={[4, 4, -4]} intensity={0.78} color="#f0cfe2" />
            <SceneBloom scene={config.sceneStyle} />
            <CakeMesh config={config} candlesOut={revealed} />
            <CountertopShadow />
            {showParticles ? <ConfettiBurst key={confettiSeed + previewSeed} seed={confettiSeed + previewSeed} active /> : null}
            <SceneControls layers={config.layers} bannerScale={config.bannerScale ?? 1} reset={reset} onContextLost={() => setWebglLost(true)} />
          </Canvas>
          <button type="button" className="absolute bottom-4 right-4 min-h-11 rounded-full border border-white/20 bg-black/30 px-4 text-xs font-medium text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => setReset((value) => value + 1)}>Reset view</button>
        </CakeSceneBoundary>
      )}
      {showFireworks && <Fireworks key={confettiSeed + previewSeed} reduced={reducedMotion} />}
    </div>
  );
}
