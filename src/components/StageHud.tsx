'use client';

import { Link } from 'waku';
import { useStage } from '../scene/StageContext';

/**
 * Minimal craftz.dog-style chrome: just the site name top-left and quiet copyright bottom-left.
 * The 3D office itself is the navigation surface.
 */
export function StageHud() {
  const { setTouchPreviewId } = useStage();

  return (
    <>
      <header className="fixed top-0 left-0 z-20 p-6">
        <Link
          to="/"
          onClick={() => setTouchPreviewId(null)}
          className="group inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-stone-50 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] transition hover:text-campfire"
        >
          <span
            aria-hidden
            className="inline-grid size-4 place-items-center bg-campfire/90 font-pixel text-[11px] leading-none text-night-sky transition-transform duration-200 group-hover:rotate-12"
          >
            R
          </span>
          <span>Renan Bez</span>
        </Link>
      </header>

      <footer className="pointer-events-none fixed bottom-0 left-0 z-20 p-6 text-xs text-stone-300/60">
        &copy; {new Date().getFullYear()} Renan Bez. All Rights Reserved.
      </footer>
    </>
  );
}
