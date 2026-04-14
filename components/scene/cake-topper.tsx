'use client';

import { Billboard } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

type CakeTopperProps = {
  cakeName: string;
  cakeText: string;
  position: [number, number, number];
  width?: number;
  height?: number;
};

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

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
  width = 3.8,
  height = 1.25
}: CakeTopperProps) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 720;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to create cake topper texture.');
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    drawRoundedRect(context, 42, 42, canvas.width - 84, canvas.height - 84, 92);
    context.fillStyle = 'rgba(247, 243, 238, 0.88)';
    context.fill();
    context.strokeStyle = 'rgba(255, 255, 255, 0.54)';
    context.lineWidth = 10;
    context.stroke();

    context.shadowColor = 'rgba(30, 20, 38, 0.12)';
    context.shadowBlur = 36;
    context.fillStyle = '#6b5373';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    const name = cakeName || 'Happy Birthday';
    context.font = 'italic 700 118px Georgia';
    context.fillText(name, canvas.width / 2, 250);

    context.shadowBlur = 0;
    context.fillStyle = '#82647d';
    context.font = '600 42px Arial';
    const messageLines = wrapText(context, cakeText || 'Wishing you the sweetest day.', 1180, 2);

    const startY = messageLines.length === 1 ? 402 : 388;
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

  return (
    <Billboard position={position} follow>
      <group>
        <mesh position={[0, 0, -0.04]}>
          <planeGeometry args={[width + 0.18, height + 0.14]} />
          <meshPhysicalMaterial color="#f4ece3" transparent opacity={0.18} roughness={0.18} metalness={0.04} />
        </mesh>
        <mesh>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} transparent toneMapped={false} />
        </mesh>
      </group>
    </Billboard>
  );
}