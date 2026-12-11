'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const NOOP_RAYCAST = () => {};
const PUFF_COUNT = 16;

interface PuffState {
  age: number;
  life: number;
  offsetX: number;
  offsetZ: number;
  driftPhase: number;
  speed: number;
  baseScale: number;
}

interface CoffeeSteamProps {
  origin: THREE.Vector3;
  burstTick: number;
  hovered: boolean;
}

export function CoffeeSteam({ origin, burstTick, hovered }: CoffeeSteamProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const burstRef = useRef(0);
  const lastBurstTick = useRef(burstTick);

  const puffs = useMemo<PuffState[]>(() => {
    return Array.from({ length: PUFF_COUNT }, (_, i) => ({
      age: (i / PUFF_COUNT) * 2.4,
      life: 1.9 + (i % 4) * 0.28,
      offsetX: ((i * 37) % 100 - 50) * 0.00038,
      offsetZ: ((i * 53) % 100 - 50) * 0.00038,
      driftPhase: i * 1.17,
      speed: 0.11 + (i % 3) * 0.024,
      baseScale: 0.011 + (i % 3) * 0.004,
    }));
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffeedd'),
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const delta = Math.min(rawDelta, 0.05);
    if (burstTick !== lastBurstTick.current) {
      lastBurstTick.current = burstTick;
      burstRef.current = 1.0;
    }
    burstRef.current = Math.max(0, burstRef.current - delta * 0.72);

    const energy = 1 + burstRef.current * 1.7 + (hovered ? 0.35 : 0);
    const t = state.clock.elapsedTime;
    material.opacity = 0.24 + burstRef.current * 0.26 + (hovered ? 0.08 : 0);

    for (let i = 0; i < PUFF_COUNT; i++) {
      const p = puffs[i]!;
      p.age += delta * energy;
      if (p.age >= p.life) {
        p.age -= p.life;
      }
      const progress = p.age / p.life;
      const rise = progress * (0.24 + burstRef.current * 0.14);
      const swayX = Math.sin(t * 2.1 + p.driftPhase + progress * 4.0) * (0.014 + progress * 0.022);
      const swayZ = Math.cos(t * 1.7 + p.driftPhase + progress * 3.2) * (0.01 + progress * 0.018);

      // Fade in quickly, swell, then shrink out cleanly
      const envelope = Math.sin(progress * Math.PI);
      const scale = p.baseScale * (0.65 + progress * 1.55) * envelope * (1 + burstRef.current * 0.45);

      dummy.position.set(
        origin.x + p.offsetX + swayX,
        origin.y + 0.012 + rise,
        origin.z + p.offsetZ + swayZ,
      );
      dummy.rotation.set(progress * 0.6, t * 0.7 + p.driftPhase, progress * 0.4);
      dummy.scale.setScalar(Math.max(0.0001, scale));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, PUFF_COUNT]}
      raycast={NOOP_RAYCAST}
      frustumCulled={false}
      renderOrder={4}
    />
  );
}
