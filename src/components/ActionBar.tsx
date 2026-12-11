'use client';

import { useState } from 'react';
import { useRouter } from 'waku';
import {
  INTERACTIONS,
  type InteractionTarget,
  interactionFromPathname,
} from '../scene/interactions';
import { useStage } from '../scene/StageContext';

/**
 * Slide-up pixel-art action bar shown only on touch devices after tapping an object once.
 */
export function ActionBar() {
  const router = useRouter();
  const {
    touchPreviewId,
    setTouchPreviewId,
    isSceneReady,
    triggerCoffeeEgg,
    triggerPokemonEgg,
  } = useStage();

  const isPanelOpen = interactionFromPathname(router.path) !== null;
  const activeTarget = touchPreviewId ? INTERACTIONS[touchPreviewId] : null;
  const [shownTarget, setShownTarget] = useState<InteractionTarget | null>(null);

  if (activeTarget && activeTarget !== shownTarget) {
    setShownTarget(activeTarget);
  }

  if (!isSceneReady || isPanelOpen || !shownTarget) {
    return null;
  }

  const isOpen = activeTarget !== null;

  const handleOpen = () => {
    setTouchPreviewId(null);
    if (shownTarget.kind === 'route' && shownTarget.href) {
      router.push(shownTarget.href as '/works' | '/about' | '/books' | '/uses');
    } else if (shownTarget.kind === 'external' && shownTarget.href) {
      window.open(shownTarget.href, '_blank', 'noopener,noreferrer');
    } else if (shownTarget.id === 'pokemon') {
      triggerPokemonEgg();
    } else if (shownTarget.id === 'coffee') {
      triggerCoffeeEgg();
    }
  };

  return (
    <aside
      aria-label="Selected object"
      aria-hidden={!isOpen}
      data-open={isOpen ? '' : undefined}
      className="action-bar fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="pixel-box mx-auto flex max-w-lg items-center gap-4 py-2 pr-2 pl-4 text-stone-100">
        <div className="min-w-0 flex-1">
          <p className="truncate font-pixel text-lg text-campfire">{shownTarget.label}</p>
          <p className="truncate text-sm text-stone-300">{shownTarget.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleOpen}
          className="min-h-11 shrink-0 bg-campfire px-4 font-pixel text-lg text-night-sky outline-none active:bg-amber-200 focus-visible:ring-2 focus-visible:ring-campfire focus-visible:ring-offset-2 focus-visible:ring-offset-night-sky"
        >
          {shownTarget.buttonLabel}
        </button>
      </div>
    </aside>
  );
}
