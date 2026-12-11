'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { InteractionId } from './interactions';

interface StageContextValue {
  hoveredId: InteractionId | null;
  setHoveredId: (id: InteractionId | null) => void;
  /** Mobile first-tap preview lock */
  touchPreviewId: InteractionId | null;
  setTouchPreviewId: (id: InteractionId | null) => void;
  /** Temporary preview override when triggering an easter egg */
  activeEggPreview: InteractionId | null;
  coffeeRefills: number;
  pokemonClicks: number;
  coffeeBurstTick: number;
  pokemonBounceTick: number;
  triggerCoffeeEgg: () => void;
  triggerPokemonEgg: () => void;
  isSceneReady: boolean;
  setSceneReady: (ready: boolean) => void;
}

const StageContext = createContext<StageContextValue | null>(null);

export function StageProvider({ children }: { children: ReactNode }) {
  const [hoveredId, setHoveredId] = useState<InteractionId | null>(null);
  const [touchPreviewId, setTouchPreviewId] = useState<InteractionId | null>(null);
  const [activeEggPreview, setActiveEggPreview] = useState<InteractionId | null>(null);
  const [coffeeRefills, setCoffeeRefills] = useState(0);
  const [pokemonClicks, setPokemonClicks] = useState(0);
  const [coffeeBurstTick, setCoffeeBurstTick] = useState(0);
  const [pokemonBounceTick, setPokemonBounceTick] = useState(0);
  const [isSceneReady, setSceneReady] = useState(false);

  const flashEggPreview = useCallback((id: InteractionId) => {
    setActiveEggPreview(id);
    window.setTimeout(() => {
      setActiveEggPreview((current) => (current === id ? null : current));
    }, 3600);
  }, []);

  const triggerCoffeeEgg = useCallback(() => {
    setCoffeeRefills((c) => c + 1);
    setCoffeeBurstTick((t) => t + 1);
    flashEggPreview('coffee');
  }, [flashEggPreview]);

  const triggerPokemonEgg = useCallback(() => {
    setPokemonClicks((c) => c + 1);
    setPokemonBounceTick((t) => t + 1);
    flashEggPreview('pokemon');
  }, [flashEggPreview]);

  const value = useMemo<StageContextValue>(
    () => ({
      hoveredId,
      setHoveredId,
      touchPreviewId,
      setTouchPreviewId,
      activeEggPreview,
      coffeeRefills,
      pokemonClicks,
      coffeeBurstTick,
      pokemonBounceTick,
      triggerCoffeeEgg,
      triggerPokemonEgg,
      isSceneReady,
      setSceneReady,
    }),
    [
      hoveredId,
      touchPreviewId,
      activeEggPreview,
      coffeeRefills,
      pokemonClicks,
      coffeeBurstTick,
      pokemonBounceTick,
      triggerCoffeeEgg,
      triggerPokemonEgg,
      isSceneReady,
    ],
  );

  return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

export function useStage() {
  const ctx = useContext(StageContext);
  if (!ctx) {
    throw new Error('useStage must be used inside StageProvider');
  }
  return ctx;
}
