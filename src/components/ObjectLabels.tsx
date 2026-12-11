'use client';

import { ALL_INTERACTIONS, type InteractionId } from '../scene/interactions';
import { useStage } from '../scene/StageContext';

/**
 * Floating object label matching craftz.dog's exact clean rounded-full Nunito pill.
 */
export function ObjectLabels() {
  const { hoveredId, labelElementsRef } = useStage();

  const register = (id: InteractionId) => (el: HTMLElement | null) => {
    if (el) {
      labelElementsRef.current.set(id, el);
    } else {
      labelElementsRef.current.delete(id);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {ALL_INTERACTIONS.map((item) => {
        const isShown = hoveredId === item.id;
        return (
          <div
            key={item.id}
            ref={register(item.id)}
            className="pointer-events-none absolute top-0 left-0 will-change-transform"
          >
            <span
              data-object-label={item.id}
              className={`block -translate-x-1/2 -translate-y-[calc(100%+0.5rem)] rounded-full bg-stone-950/80 px-4 py-1.5 text-lg font-bold whitespace-nowrap text-stone-50 shadow-lg transition-opacity duration-150 ${
                isShown ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {item.floatingLabel}
            </span>
          </div>
        );
      })}
    </div>
  );
}
