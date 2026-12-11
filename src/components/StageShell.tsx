'use client';

import { lazy, Suspense, type ReactNode } from 'react';
import { StageProvider } from '../scene/StageContext';
import { ActionBar } from './ActionBar';
import { DioramaTextLinks } from './DioramaTextLinks';
import { ObjectLabels } from './ObjectLabels';
import { StageHud } from './StageHud';

const LazyDioramaCanvas = lazy(() =>
  import('../scene/DioramaCanvas').then((m) => ({ default: m.DioramaCanvas })),
);

function InstantStill() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#060914]">
      <img
        src="/images/diorama-fallback.png"
        alt="Renan Bez nighttime 3D voxel home office diorama"
        className="h-full w-full object-contain opacity-90"
      />
    </div>
  );
}

export function StageShell({ children }: { children: ReactNode }) {
  return (
    <StageProvider>
      <div className="relative h-dvh w-screen overflow-hidden bg-[#060914] select-none">
        {/* Persistent full-screen 3D stage (code-split so initial still paints instantly) */}
        <div className="fixed inset-0 z-0">
          <Suspense fallback={<InstantStill />}>
            <LazyDioramaCanvas />
          </Suspense>
        </div>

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
