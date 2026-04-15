'use client';

import { Billboard } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type CakeTopperProps = {
  cakeName: string;
  cakeText: string;
  position: [number, number, number];
  width?: number;
  height?: number;
};

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;

    if (context.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }

    if (line) {
      lines.push(line);
    }

    line = word;
  }

  if (line) {
    lines.push(line);
  }

  if (lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    clipped[maxLines - 1] = `${clipped[maxLines - 1].replace(/\s*\S+$/, '')}…`.trim();
    return clipped;
  }

  return lines;
}

export function CakeTopper({
  cakeName,
  cakeText,
  position,
  width = 3.2,
  height = 0.98
}: CakeTopperProps) {
  const groupRef = useRef<THREE.Group>(null);

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 720;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to create cake topper texture.');
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    context.shadowColor = 'rgba(18, 18, 28, 0.26)';
    context.shadowBlur = 20;
    context.fillStyle = '#6b5373';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    const name = cakeName || 'Happy Birthday';
    context.font = 'italic 700 118px Georgia';
    context.fillText(name, canvas.width / 2, 240);

    context.shadowBlur = 0;
    context.fillStyle = '#82647d';
    context.font = '600 42px Arial';
    const messageLines = wrapText(context, cakeText || 'Wishing you the sweetest day.', 1180, 2);

    const startY = messageLines.length === 1 ? 392 : 378;
    messageLines.forEach((line, index) => {
      context.fillText(line, canvas.width / 2, startY + index * 58);
    });

    const textureMap = new THREE.CanvasTexture(canvas);
    textureMap.colorSpace = THREE.SRGBColorSpace;
    textureMap.anisotropy = 8;
    textureMap.needsUpdate = true;

    return textureMap;
  }, [cakeName, cakeText]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) {
      return;
    }

    const bob = Math.sin(clock.elapsedTime * 1.7) * 0.035;
    group.position.set(position[0], position[1] + bob, position[2]);
    group.rotation.set(Math.sin(clock.elapsedTime * 0.55) * 0.008, 0, Math.sin(clock.elapsedTime * 0.85) * 0.018);
  });

  return (
    <group ref={groupRef} position={position}>
      <Billboard follow>
        <mesh>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} transparent toneMapped={false} />
        </mesh>
      </Billboard>
    </group>
  );
}