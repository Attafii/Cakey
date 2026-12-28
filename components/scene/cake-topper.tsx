'use client';

import { Billboard } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { CAKE_AVATARS } from '../../lib/cake-config';
import { getLocalTopperPhoto } from '../../lib/topper-photo';
import type { CakeConfig } from '../../lib/types';

type CakeTopperProps = {
  config: Pick<CakeConfig, 'cakeName' | 'cakeText' | 'occasion' | 'age' | 'topperMode' | 'topperAvatar' | 'topperImage'>;
  position: [number, number, number];
  width: number;
  height: number;
};

function splitMessage(context: CanvasRenderingContext2D, text: string, width: number) {
  const result: string[] = [];
  let current = '';
  for (const word of text.trim().split(/\s+/)) {
    const next = current ? `${current} ${word}` : word;
    if (current && context.measureText(next).width > width) {
      result.push(current);
      current = word;
    } else current = next;
  }
  if (current) result.push(current);
  return result.length > 2 ? [result[0], `${result[1]}…`] : result;
}

const avatarPaths: Record<CakeConfig['topperAvatar'], string> = {
  spark: 'M12 1 Q13.6 10.4 23 12 Q13.6 13.6 12 23 Q10.4 13.6 1 12 Q10.4 10.4 12 1Z',
  heart: 'M12 21S2.5 15.2 2.5 8.4C2.5 2.9 9 2.2 12 6.2C15 2.2 21.5 2.9 21.5 8.4C21.5 15.2 12 21 12 21Z',
  star: 'M12 2L15.1 8.6L22.3 9.6L17 14.6L18.3 21.8L12 18.3L5.7 21.8L7 14.6L1.7 9.6L8.9 8.6Z',
  moon: 'M19.9 17.4A9.7 9.7 0 0 1 6.6 4.1 9.8 9.8 0 1 0 19.9 17.4Z',
  flower: 'M12 6.9C8.8-.4 3.6 3.4 6.6 9.1C-1.3 9.3 1.1 16.4 7.6 14.7C5.5 22.2 11.7 24.3 12 17.2C15.2 24 21.7 19.1 17 14.7C24.9 15.5 23.7 8.1 17.2 9.1C20.5 2.2 13.9 1.2 12 6.9Z',
  balloon: 'M19.6 9.1C19.6 13.9 15.4 18.3 12 18.3S4.4 13.9 4.4 9.1 7.6 2 12 2 19.6 4.2 19.6 9.1Z M12 18.3Q8.3 19.5 10.9 21.4Q12.7 22.1 11.5 23.5',
  sun: 'M12 7.2A4.8 4.8 0 1 0 12 16.8 4.8 4.8 0 1 0 12 7.2Z M12 1V4 M12 20V23 M1 12H4 M20 12H23 M4.2 4.2L6.3 6.3 M17.7 17.7L19.8 19.8 M19.8 4.2L17.7 6.3 M6.3 17.7L4.2 19.8',
  cloud: 'M6.5 18.5A4.5 4.5 0 0 1 6 9.5 6 6 0 0 1 17.4 8.5 5 5 0 1 1 18 18.5Z'
};

function drawAvatar(context: CanvasRenderingContext2D, avatar: CakeConfig['topperAvatar']) {
  context.save();
  context.translate(86, 100);
  context.scale(2.4, 2.4);
  context.fillStyle = '#6d4252';
  context.strokeStyle = '#6d4252';
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.lineWidth = 1.2;
  const path = new Path2D(avatarPaths[avatar]);
  context.fill(path);
  context.stroke(path);
  if (avatar === 'flower') {
    context.fillStyle = '#f1c076';
    context.beginPath();
    context.arc(12, 12, 2.6, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawCrop(context: CanvasRenderingContext2D, photo: HTMLImageElement) {
  const size = Math.min(photo.naturalWidth, photo.naturalHeight);
  context.drawImage(photo, (photo.naturalWidth - size) / 2, (photo.naturalHeight - size) / 2, size, size, 61, 75, 106, 106);
}

export function CakeTopper({ config, position, width, height }: CakeTopperProps) {
  const invalidate = useThree((state) => state.invalidate);
  const [photo, setPhoto] = useState<{ source: string; image: HTMLImageElement } | null>(null);
  const source = config.topperMode === 'photo' ? getLocalTopperPhoto(config.topperImage) : null;
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 320;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    return map;
  }, []);

  const { age, cakeName, cakeText, occasion, topperAvatar, topperMode } = config;
  const avatar = CAKE_AVATARS.find((entry) => entry.id === topperAvatar) ?? CAKE_AVATARS[0];
  const glyph = Array.from(cakeName.trim().split(/\s+/).map((word) => Array.from(word)[0] ?? '').join('')).slice(0, 2).join('').toUpperCase() || 'C';
  useEffect(() => {
    if (!source) return;
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth <= 2048 && image.naturalHeight <= 2048) setPhoto({ source, image });
    };
    image.src = source;
    return () => { image.onload = null; };
  }, [source]);

  useEffect(() => {
    const draw = () => {
      const canvas = texture.image;
      if (!(canvas instanceof HTMLCanvasElement)) return;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.save();
      context.translate(24, 24);
      context.scale(1.5, 1);
      const background = context.createLinearGradient(0, 10, 0, 260);
      background.addColorStop(0, '#fffbf2');
      background.addColorStop(1, '#ead3b6');
      context.beginPath();
      context.roundRect(15, 29, 450, 224, 40);
      context.fillStyle = background;
      context.fill();
      context.strokeStyle = '#c79b69';
      context.lineWidth = 2.5;
      context.stroke();
      context.beginPath();
      context.roundRect(24, 38, 432, 206, 33);
      context.strokeStyle = 'rgba(150,96,57,.27)';
      context.lineWidth = 1.5;
      context.stroke();

      context.beginPath();
      context.arc(114, 128, 53, 0, Math.PI * 2);
      context.fillStyle = topperMode === 'avatar' ? avatar.accent : '#ead1b6';
      context.fill();
      context.save();
      context.clip();
      if (source && photo?.source === source) {
        drawCrop(context, photo.image);
      } else if (topperMode === 'avatar') {
        drawAvatar(context, topperAvatar);
      } else {
        context.font = 'bold 42px Georgia, serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = '#633f4a';
        context.fillText(glyph, 114, 130);
      }
      context.restore();

      context.textAlign = 'left';
      context.textBaseline = 'alphabetic';
      const label = [occasion.trim(), age.trim()].filter(Boolean).join(' · ');
      context.font = '600 20px Arial, sans-serif';
      context.fillStyle = '#875136';
      if (label) context.fillText(label, 190, 93, 237);
      context.font = 'italic bold 43px Georgia, serif';
      context.fillStyle = '#4e2d3a';
      context.fillText(cakeName.trim() || 'Made for you', 188, 140, 241);
      context.font = '400 20px Arial, sans-serif';
      context.fillStyle = '#6c4742';
      splitMessage(context, cakeText, 239).forEach((line, i) => context.fillText(line, 191, 178 + i * 26, 238));
      context.restore();
      texture.needsUpdate = true;
      invalidate();
    };
    const timer = window.setTimeout(draw, 76);
    return () => window.clearTimeout(timer);
  }, [age, avatar.accent, cakeName, cakeText, glyph, invalidate, occasion, photo, source, texture, topperAvatar, topperMode]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <Billboard position={position} follow>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} alphaTest={0.02} />
      </mesh>
    </Billboard>
  );
}
