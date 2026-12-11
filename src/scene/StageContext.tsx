'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import type { Mesh } from 'three';
import type { InteractionId } from './interactions';

export interface ScreenPoint {
  x: number;
  y: number;
}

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
  sceneFailed: boolean;
  setSceneFailed: (failed: boolean) => void;
  /** Screen coordinates of the object that opened the current panel */
  panelOriginRef: MutableRefObject<{ path: string; point: ScreenPoint } | null>;
  rememberPanelOrigin: (path: string, point: ScreenPoint) => void;
  /** DOM map for 3D-projected floating labels above each interactive object */
  labelElementsRef: MutableRefObject<Map<InteractionId, HTMLElement>>;
  /** Interactive outline mesh groups registered by OfficeDiorama for the Outline pass */
  outlineMeshesRef: MutableRefObject<Map<InteractionId, Mesh[]>>;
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
  const [sceneFailed, setSceneFailed] = useState(false);

  const panelOriginRef = useRef<{ path: string; point: ScreenPoint } | null>(null);
  const labelElementsRef = useRef<Map<InteractionId, HTMLElement>>(new Map());
  const outlineMeshesRef = useRef<Map<InteractionId, Mesh[]>>(new Map());

  const rememberPanelOrigin = useCallback((path: string, point: ScreenPoint) => {
    panelOriginRef.current = { path, point };
  }, []);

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
      sceneFailed,
      setSceneFailed,
      panelOriginRef,
      rememberPanelOrigin,
      labelElementsRef,
      outlineMeshesRef,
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
      sceneFailed,
      rememberPanelOrigin,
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
