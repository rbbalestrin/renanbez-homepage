'use client';

import { lazy, Suspense, type ReactNode } from 'react';
import { StageProvider, useStage } from '../scene/StageContext';
import { ActionBar } from './ActionBar';
import { DioramaTextLinks } from './DioramaTextLinks';
import { LoadingIndicator } from './LoadingIndicator';
import { ObjectLabels } from './ObjectLabels';
import { StageHud } from './StageHud';

const LazyDioramaCanvas = lazy(() =>
  import('../scene/DioramaCanvas').then((m) => ({ default: m.DioramaCanvas })),
);

function StageViewport() {
  const { isSceneReady, sceneFailed } = useStage();

  return (
    <>
      <div
        data-diorama-status={sceneFailed ? 'failed' : isSceneReady ? 'ready' : 'loading'}
        className={`fixed inset-0 z-0 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
          isSceneReady || sceneFailed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <Suspense fallback={null}>
          <LazyDioramaCanvas />
        </Suspense>
      </div>

      {!isSceneReady && !sceneFailed && <LoadingIndicator />}
    </>
  );
}

export function StageShell({ children }: { children: ReactNode }) {
  return (
    <StageProvider>
      <div className="relative h-dvh w-screen overflow-hidden bg-[#060914] select-none">
        {/* Persistent full-screen 3D stage with craftz.dog pixel LoadingIndicator */}
        <StageViewport />

        {/* 3D-tracked floating object labels */}
        <ObjectLabels />

        {/* Keyboard & fallback accessible links */}
        <DioramaTextLinks />

        {/* Minimal craftz.dog-style header & copyright footer */}
        <StageHud />

        {/* Touch-only slide-up pixel action bar */}
        <ActionBar />

        {/* Centered pixel-art RPG terminal dialog overlays */}
        <main className="relative z-30">{children}</main>
      </div>
    </StageProvider>
  );
}
