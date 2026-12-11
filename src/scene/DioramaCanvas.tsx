'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Outline, Vignette } from '@react-three/postprocessing';
import type { OutlineEffect } from 'postprocessing';
import { Component, Suspense, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useRouter } from 'waku';
import { ALL_INTERACTIONS, type InteractionId, interactionFromPathname } from './interactions';
import { OfficeDiorama } from './OfficeDiorama';
import { createShineSchedule, resolveEdgeGlow } from './shineSchedule';
import { useStage } from './StageContext';

const ALL_IDS = ALL_INTERACTIONS.map((i) => i.id);
const EDGE_COLOR = 0xf6c56b;
const MAX_EDGE_STRENGTH = 4.2;

class WebGLErrorBoundary extends Component<
  { onError: () => void; fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onError: () => void; fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Drives the craftz.dog golden outer-edge outline directly inside useFrame
 * (zero React re-renders): hovers glow steadily, and while idle one clickable
 * object briefly shines every ~8.5s to hint interactivity.
 */
function PostEffects() {
  const router = useRouter();
  const { hoveredId, touchPreviewId, outlineMeshesRef } = useStage();
  const outlineRef = useRef<OutlineEffect | null>(null);
  const easedHighlights = useMemo(
    () => new Map<InteractionId, number>(ALL_IDS.map((id) => [id, 0])),
    [],
  );
  const schedule = useMemo(() => createShineSchedule(ALL_IDS), []);
  const lastSelectionId = useRef<InteractionId | null>(null);

  const isPanelOpen = interactionFromPathname(router.path) !== null;
  const highlightedId = hoveredId ?? touchPreviewId;

  useFrame((state, rawDelta) => {
    const effect = outlineRef.current;
    if (!effect) return;

    const delta = Math.min(rawDelta, 0.05);
    const step = 1 - Math.exp(-delta * 14);
    for (const id of ALL_IDS) {
      const target = id === highlightedId && !isPanelOpen ? 1 : 0;
      const cur = easedHighlights.get(id) ?? 0;
      const next = cur + (target - cur) * step;
      easedHighlights.set(id, next < 0.004 && target === 0 ? 0 : next);
    }

    const idleShine = schedule.step(state.clock.elapsedTime);
    const glow = resolveEdgeGlow(easedHighlights, idleShine, isPanelOpen);

    if (glow.id !== lastSelectionId.current) {
      lastSelectionId.current = glow.id;
      const meshes = glow.id ? (outlineMeshesRef.current.get(glow.id) ?? []) : [];
      effect.selection.set(meshes);
    }
    effect.edgeStrength = glow.intensity * MAX_EDGE_STRENGTH;
  });

  return (
    <EffectComposer multisampling={0} autoClear={false}>
      <Outline
        ref={outlineRef}
        visibleEdgeColor={EDGE_COLOR}
        hiddenEdgeColor={EDGE_COLOR}
        xRay={false}
        blur
        edgeStrength={0}
        pulseSpeed={0}
        resolutionScale={0.5}
      />
      <Bloom mipmapBlur luminanceThreshold={1.18} intensity={0.44} radius={0.62} />
      <Vignette offset={0.28} darkness={0.48} />
    </EffectComposer>
  );
}

function StaticFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#060914]">
      <img
        src="/images/diorama-fallback.webp"
        alt="Renan Bez nighttime 3D voxel home office diorama"
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export function DioramaCanvas() {
  const { setHoveredId, setTouchPreviewId, setSceneFailed } = useStage();
  const [mounted, setMounted] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState(true);

  useEffect(() => {
    setMounted(true);
    try {
      const testCanvas = document.createElement('canvas');
      const ctx = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!ctx) {
        setWebglAvailable(false);
        setSceneFailed(true);
      }
    } catch {
      setWebglAvailable(false);
      setSceneFailed(true);
    }
  }, [setSceneFailed]);

  if (!mounted) {
    return null;
  }

  if (!webglAvailable) {
    return <StaticFallback />;
  }

  return (
    <WebGLErrorBoundary
      onError={() => setSceneFailed(true)}
      fallback={<StaticFallback />}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{
          position: [3.9146, 6.2328, 9.3518],
          fov: 19.64,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.05,
        }}
        onPointerMissed={() => {
          setHoveredId(null);
          setTouchPreviewId(null);
        }}
      >
        <color attach="background" args={['#060914']} />
        <Suspense fallback={null}>
          <OfficeDiorama />
          <PostEffects />
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  );
}
