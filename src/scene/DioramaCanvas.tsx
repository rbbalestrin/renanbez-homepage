'use client';

import { Canvas } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Component, Suspense, type ReactNode, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OfficeDiorama } from './OfficeDiorama';
import { useStage } from './StageContext';

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function StaticFallback({ message }: { message?: string }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#060914]">
      <img
        src="/images/diorama-fallback.png"
        alt="Renan Bez nighttime 3D voxel home office diorama"
        className="h-full w-full object-contain"
      />
      {message && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 rounded-md border border-slate-700/60 bg-[#070b18]/85 px-3 py-1.5 font-mono text-xs text-slate-300 backdrop-blur">
          {message}
        </div>
      )}
    </div>
  );
}

export function DioramaCanvas() {
  const { isSceneReady, setSceneFailed } = useStage();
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
    return <StaticFallback />;
  }

  if (!webglAvailable) {
    return <StaticFallback message="Static preview mode (WebGL unavailable)" />;
  }

  return (
    <div className="relative h-full w-full bg-[#060914]">
      {/* Instant static still beneath the canvas that fades out seamlessly once 3D is live */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#060914] transition-opacity duration-700 ${
          isSceneReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <img
          src="/images/diorama-fallback.png"
          alt="Loading 3D office diorama"
          className="h-full w-full object-contain opacity-90"
        />
      </div>

      <WebGLErrorBoundary fallback={<StaticFallback message="Switched to static view" />}>
        <Canvas
          shadows
          dpr={[1, 2]}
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
        >
          <color attach="background" args={['#060914']} />
          <Suspense fallback={null}>
            <OfficeDiorama />
            <EffectComposer multisampling={4}>
              <Bloom
                mipmapBlur
                luminanceThreshold={1.18}
                intensity={0.44}
                radius={0.62}
              />
              <Vignette offset={0.28} darkness={0.48} />
            </EffectComposer>
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
