'use client';

import { Billboard } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CAKE_AVATARS } from '../../lib/cake-config';
import type { CakeConfig } from '../../lib/types';

type CakeTopperProps = {
  config: Pick<CakeConfig, 'cakeName' | 'cakeText' | 'occasion' | 'age' | 'topperMode' | 'topperAvatar' | 'topperImage'>;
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

function drawRoundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawCircle(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.closePath();
}

function drawImageCover(context: CanvasRenderingContext2D, image: CanvasImageSource, x: number, y: number, width: number, height: number) {
  const sourceWidth = 'naturalWidth' in image ? image.naturalWidth : 'width' in image ? image.width : width;
  const sourceHeight = 'naturalHeight' in image ? image.naturalHeight : 'height' in image ? image.height : height;
  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = width / height;

  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;

  if (sourceRatio > targetRatio) {
    sw = sourceHeight * targetRatio;
    sx = (sourceWidth - sw) / 2;
  } else {
    sh = sourceWidth / targetRatio;
    sy = (sourceHeight - sh) / 2;
  }

  context.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}

function buildSignatureGlyph(cakeName: string, occasion: string) {
  const words = `${cakeName} ${occasion}`.split(/\s+/).filter(Boolean);
  const initials = words.map((word) => word[0]).join('').slice(0, 2).toUpperCase();

  return initials || 'CB';
}

export function CakeTopper({
  config,
  position,
  width = 3.45,
  height = 1.14
}: CakeTopperProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [loadedPhoto, setLoadedPhoto] = useState<HTMLImageElement | null>(null);
  const hasName = config.cakeName.trim().length > 0;
  const hasText = config.cakeText.trim().length > 0;
  const hasOccasion = config.occasion.trim().length > 0;
  const hasAge = config.age.trim().length > 0;
  const signatureGlyph = useMemo(() => buildSignatureGlyph(config.cakeName, config.occasion), [config.cakeName, config.occasion]);
  const topperLabel = config.topperMode === 'photo' ? 'Photo topper' : config.topperMode === 'avatar' ? 'Avatar topper' : 'Signature topper';

  useEffect(() => {
    if (config.topperMode !== 'photo' || !config.topperImage) {
      setLoadedPhoto(null);
      return;
    }

    let active = true;
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (active) {
        setLoadedPhoto(image);
      }
    };
    image.onerror = () => {
      if (active) {
        setLoadedPhoto(null);
      }
    };
    image.src = config.topperImage;

    return () => {
      active = false;
    };
  }, [config.topperImage, config.topperMode]);

  const avatar = CAKE_AVATARS.find((entry) => entry.id === config.topperAvatar) ?? CAKE_AVATARS[0];

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 720;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Unable to create cake topper texture.');
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    context.save();
    context.shadowColor = 'rgba(18, 18, 28, 0.2)';
    context.shadowBlur = 26;

    const plaqueGradient = context.createLinearGradient(0, 120, 0, 616);
    plaqueGradient.addColorStop(0, 'rgba(255, 250, 246, 0.98)');
    plaqueGradient.addColorStop(1, 'rgba(243, 229, 216, 0.92)');

    drawRoundedRect(context, 118, 96, canvas.width - 236, canvas.height - 192, 118);
    context.fillStyle = plaqueGradient;
    context.fill();
    context.lineWidth = 16;
    context.strokeStyle = 'rgba(186, 146, 98, 0.58)';
    context.stroke();

    context.shadowBlur = 0;
    context.fillStyle = 'rgba(255, 255, 255, 0.56)';
    drawRoundedRect(context, 156, 132, canvas.width - 312, canvas.height - 264, 90);
    context.fill();

    const badgeX = 354;
    const badgeY = 356;
    const badgeRadius = 138;
    const textLeft = 530;
    const textRight = canvas.width - 180;
    const textBlockWidth = textRight - textLeft;

    drawCircle(context, badgeX, badgeY, badgeRadius);
    const badgeGradient = context.createLinearGradient(badgeX - badgeRadius, badgeY - badgeRadius, badgeX + badgeRadius, badgeY + badgeRadius);
    badgeGradient.addColorStop(0, config.topperMode === 'text' ? 'rgba(243, 229, 216, 0.96)' : avatar.accent);
    badgeGradient.addColorStop(1, 'rgba(255, 255, 255, 0.92)');
    context.fillStyle = badgeGradient;
    context.fill();

    context.save();
    context.clip();
    if (loadedPhoto) {
      drawImageCover(context, loadedPhoto, badgeX - badgeRadius, badgeY - badgeRadius, badgeRadius * 2, badgeRadius * 2);
    } else if (config.topperMode === 'avatar') {
      context.fillStyle = 'rgba(255, 255, 255, 0.18)';
      context.fillRect(badgeX - badgeRadius, badgeY - badgeRadius, badgeRadius * 2, badgeRadius * 2);
      context.fillStyle = '#ffffff';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = '700 114px Georgia';
      context.fillText(avatar.glyph, badgeX, badgeY + 4);
    } else {
      context.fillStyle = 'rgba(255, 255, 255, 0.2)';
      context.fillRect(badgeX - badgeRadius, badgeY - badgeRadius, badgeRadius * 2, badgeRadius * 2);
      context.fillStyle = '#5e4258';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = '700 96px Georgia';
      context.fillText(signatureGlyph, badgeX, badgeY + 4);
    }
    context.restore();

    context.lineWidth = 12;
    context.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    drawCircle(context, badgeX, badgeY, badgeRadius - 8);
    context.stroke();

    context.fillStyle = '#5e4258';
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';

    const labelParts = [config.occasion, config.age ? `${config.age}` : ''].filter(Boolean);

    if (labelParts.length > 0) {
      context.font = '700 34px Arial';
      context.fillStyle = '#a56d52';
      context.fillText(labelParts.join(' · '), textLeft, 212);
    }

    if (hasName) {
      context.font = 'italic 700 114px Georgia';
      context.fillStyle = '#5e4258';
      context.fillText(config.cakeName, textLeft, 308);
    }

    if (hasText) {
      context.shadowBlur = 0;
      context.fillStyle = '#795d52';
      context.font = '600 42px Arial';
      const messageLines = wrapText(context, config.cakeText, textBlockWidth, 2);

      const startY = hasName ? (messageLines.length === 1 ? 420 : 404) : messageLines.length === 1 ? 382 : 366;
      messageLines.forEach((line, index) => {
        context.fillText(line, textLeft, startY + index * 58);
      });
    }

    context.fillStyle = 'rgba(186, 146, 98, 0.12)';
    drawRoundedRect(context, textLeft, 500, 248, 60, 30);
    context.fill();
    context.fillStyle = '#7a5f54';
    context.font = '600 28px Arial';
    context.fillText(topperLabel, textLeft + 24, 540);

    context.restore();

    const textureMap = new THREE.CanvasTexture(canvas);
    textureMap.colorSpace = THREE.SRGBColorSpace;
    textureMap.anisotropy = 8;
    textureMap.needsUpdate = true;

    return textureMap;
  }, [avatar.accent, avatar.glyph, config.age, config.cakeName, config.cakeText, config.occasion, config.topperMode, loadedPhoto, signatureGlyph, topperLabel]);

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