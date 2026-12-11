import type { InteractionId } from './interactions';

/** How long one idle shine pulse lasts, rising and fading smoothly. */
export const SHINE_SECONDS = 0.85;
const AVERAGE_PERIOD_SECONDS = 8.5;
const PERIOD_JITTER = 0.25;
const VISIBLE_HIGHLIGHT = 0.01;

export interface GlowTargetState {
  id: InteractionId | null;
  intensity: number;
}

interface RunningShine {
  index: number;
  startedAt: number;
}

/**
 * Periodically shines one clickable object's golden outer edges so visitors
 * organically discover every interactive prop in the room (craftz.dog pattern).
 */
export function createShineSchedule(ids: readonly InteractionId[]) {
  const nextStarts = ids.map((_, i) => 1.8 + i * 1.4 + Math.random() * 2.5);
  let active: RunningShine | null = null;

  const nextPeriod = () =>
    AVERAGE_PERIOD_SECONDS * (1 - PERIOD_JITTER + 2 * PERIOD_JITTER * Math.random());

  return {
    step(timeSeconds: number): GlowTargetState {
      if (active && timeSeconds - active.startedAt >= SHINE_SECONDS) {
        active = null;
      }

      if (!active) {
        for (let i = 0; i < ids.length; i++) {
          const due = nextStarts[i] ?? Infinity;
          if (due <= timeSeconds) {
            active = { index: i, startedAt: timeSeconds };
            nextStarts[i] = timeSeconds + nextPeriod();
            break;
          }
        }
      }

      if (!active) return { id: null, intensity: 0 };

      const elapsed = timeSeconds - active.startedAt;
      const intensity = Math.max(0, Math.sin((Math.PI * elapsed) / SHINE_SECONDS));
      return {
        id: ids[active.index] ?? null,
        intensity,
      };
    },
  };
}

/**
 * Resolves which interactive group should glow this frame.
 * Hovered / tapped objects glow steadily and always win over the idle shine;
 * nothing glows while a page panel is open.
 */
export function resolveEdgeGlow(
  easedHighlights: ReadonlyMap<InteractionId, number>,
  idleShine: GlowTargetState,
  isPanelOpen: boolean,
): GlowTargetState {
  let bestId: InteractionId | null = null;
  let bestVal = 0;
  for (const [id, val] of easedHighlights.entries()) {
    if (val > bestVal) {
      bestVal = val;
      bestId = id;
    }
  }
  if (bestVal > VISIBLE_HIGHLIGHT && bestId) {
    return { id: bestId, intensity: bestVal };
  }
  if (isPanelOpen) {
    return { id: null, intensity: 0 };
  }
  return { id: idleShine.id, intensity: idleShine.intensity * 0.72 };
}
