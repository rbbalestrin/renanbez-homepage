'use client';

import type { ReactNode } from 'react';
import { DioramaCanvas } from '../scene/DioramaCanvas';
import { StageProvider } from '../scene/StageContext';
import { StageHud } from './StageHud';

export function StageShell({ children }: { children: ReactNode }) {
  return (
    <StageProvider>
      <div className="relative h-dvh w-screen overflow-hidden bg-[#060914] select-none">
        {/* Persistent full-screen 3D stage */}
        <div className="fixed inset-0 z-0">
          <DioramaCanvas />
        </div>

        {/* Minimal persistent HUD */}
        <StageHud />

        {/* Route-specific terminal overlay panels */}
        <main className="relative z-30">{children}</main>
      </div>
    </StageProvider>
  );
}
