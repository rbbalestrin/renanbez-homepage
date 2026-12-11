'use client';

import type { ReactNode } from 'react';
import { DioramaCanvas } from '../scene/DioramaCanvas';
import { StageProvider } from '../scene/StageContext';
import { ActionBar } from './ActionBar';
import { DioramaTextLinks } from './DioramaTextLinks';
import { ObjectLabels } from './ObjectLabels';
import { StageHud } from './StageHud';

export function StageShell({ children }: { children: ReactNode }) {
  return (
    <StageProvider>
      <div className="relative h-dvh w-screen overflow-hidden bg-[#060914] select-none">
        {/* Persistent full-screen 3D stage */}
        <div className="fixed inset-0 z-0">
          <DioramaCanvas />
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
