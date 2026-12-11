'use client';

import { useGLTF } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useRouter } from 'waku';
import { CoffeeSteam } from './CoffeeSteam';
import {
  ALL_INTERACTIONS,
  INTERACTIONS,
  type InteractionId,
  interactionFromPathname,
  resolveInteractionFromObject,
} from './interactions';
import { MonitorPreviewBank } from './monitorCanvas';
import { MoonlightShafts } from './MoonlightShafts';
import { useStage } from './StageContext';

const MODEL_URL = '/models/office_diorama.glb';
const DRACO_PATH = '/draco/';

const NOOP_RAYCAST = () => {};

// Exact Blender Camera_Hero framing in glTF Y-up space
const HERO_CAM_POS = new THREE.Vector3(3.9146, 6.2328, 9.3518);
const HERO_CAM_TARGET = new THREE.Vector3(0.0, 0.91, -0.1056);
const BASE_CAM_OFFSET = HERO_CAM_POS.clone().sub(HERO_CAM_TARGET);

// Keep only the 2 highest-impact shadow casters (baked once into static shadow maps!)
const SHADOW_CASTING_LIGHTS = new Set([
  'Web Moon through upper pane',
  'Web Display bounce',
]);

// Prune 9 negligible micro-spotlights (<1% visual delta) to nearly halve fragment-shader light cost
const PRUNED_MICRO_LIGHTS = new Set([
  'Web Aluminum glint',
  'Web Babel sky spill',
  'Web Ceramic glint',
  'Web Chair edge',
  'Web Moonlit joinery',
  'Web Plinth grazing light',
  'Web Poster reflection',
  'Web Rack diode spill',
  'Web Velvet face',
]);

// Calibrate Blender KHR_lights_punctual (RAW) candela intensities for Three.js physical lights + AgX
const LIGHT_INTENSITY_SCALE = 1.18;

const PER_LIGHT_MULTIPLIER: Record<string, number> = {
  'Web Display bounce': 0.44,
  'Web Silk fill': 0.76,
  'Web Walnut rim': 0.78,
  'Web Shelf wash 1': 0.74,
  'Web Shelf wash 2': 0.74,
  'Web Shelf wash 3': 0.74,
  'Web Shelf wash 4': 0.74,
  'Web Moon through upper pane': 1.28,
  'Web Moon through near pane': 1.18,
  'Web Window reveal': 1.12,
  'Web Velvet rim': 1.25,
};

const ANIMATED_NODE_NAMES = new Set(['porygon_plush', 'gengar_plush', 'coffee_mug']);

// Occluders stay raycastable so hovering the chair or desk front blocks props hidden behind them
const OCCLUDER_PREFIXES = ['Desk', 'Task chair', 'Task_chair'];
const isOccluder = (name: string) => OCCLUDER_PREFIXES.some((p) => name.startsWith(p));

useGLTF.preload(MODEL_URL, DRACO_PATH);

export function OfficeDiorama() {
  const gltf = useGLTF(MODEL_URL, DRACO_PATH);
  const router = useRouter();
  const { camera, gl, size } = useThree();
  const {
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
    setSceneReady,
    rememberPanelOrigin,
    labelElementsRef,
    outlineMeshesRef,
  } = useStage();

  const previewBank = useMemo(() => new MonitorPreviewBank(), []);
  const screenMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const idleBabelMapRef = useRef<THREE.Texture | null>(null);
  const idleBabelEmissiveRef = useRef<THREE.Texture | null>(null);
  const steamOriginRef = useRef<THREE.Vector3>(new THREE.Vector3(0.9438, 0.8786, -0.6171));

  // References for interactive animations
  const porygonRef = useRef<THREE.Object3D | null>(null);
  const gengarRef = useRef<THREE.Object3D | null>(null);
  const mugRef = useRef<THREE.Object3D | null>(null);
  const basePositions = useRef<Map<THREE.Object3D, THREE.Vector3>>(new Map());
  const baseRotations = useRef<Map<THREE.Object3D, THREE.Euler>>(new Map());
  const labelAnchors = useRef<Map<InteractionId, THREE.Vector3>>(new Map());
  const nodeAnchors = useRef<Map<string, THREE.Vector3>>(new Map());
  const activeAnchorNodeRef = useRef<Map<InteractionId, string>>(new Map());

  // Reusable scratch objects for zero per-frame allocations inside useFrame
  const scratchOffset = useMemo(() => new THREE.Vector3(), []);
  const scratchDesired = useMemo(() => new THREE.Vector3(), []);
  const scratchSpherical = useMemo(() => new THREE.Spherical(), []);
  const scratchProjected = useMemo(() => new THREE.Vector3(), []);

  const pokemonAnimRef = useRef(0);
  const lastPokemonTick = useRef(pokemonBounceTick);
  const coffeeAnimRef = useRef(0);
  const lastCoffeeTick = useRef(coffeeBurstTick);

  // Camera parallax state
  const pointerTarget = useRef({ x: 0, y: 0 });
  const currentParallax = useRef({ x: 0, y: 0 });
  const reducedMotionRef = useRef(false);

  const activeRouteId = interactionFromPathname(router.path);
  const isPanelOpen = activeRouteId !== null;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerTarget.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Configure loaded GLB scene once (prune lights, bake static shadows, disable static raycasts)
  useEffect(() => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);

    const groupedOutlines = new Map<InteractionId, THREE.Mesh[]>();
    const lightsToRemove: THREE.Object3D[] = [];

    root.traverse((obj) => {
      if (obj instanceof THREE.SpotLight) {
        const normalizedName = (obj.name || obj.parent?.name || '').replace(/_/g, ' ').trim();
        if (PRUNED_MICRO_LIGHTS.has(normalizedName)) {
          lightsToRemove.push(obj);
          return;
        }
        if (!obj.userData.__calibrated) {
          obj.userData.__calibrated = true;
          const specific = PER_LIGHT_MULTIPLIER[normalizedName] ?? 1.0;
          obj.intensity = obj.intensity * LIGHT_INTENSITY_SCALE * specific;
          obj.decay = 2;
          obj.distance = 12;

          if (obj.color.r > 1.2) {
            const maxC = Math.max(obj.color.r, obj.color.g, obj.color.b);
            obj.color.multiplyScalar(1 / maxC);
            obj.intensity *= 1.05;
          }

          if (SHADOW_CASTING_LIGHTS.has(normalizedName)) {
            obj.castShadow = true;
            obj.shadow.mapSize.set(1024, 1024);
            obj.shadow.bias = -0.0005;
            obj.shadow.normalBias = 0.015;
          } else {
            obj.castShadow = false;
          }
        }
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
        return;
      }

      if (obj.name === 'coffee_steam_anchor') {
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        steamOriginRef.current.copy(worldPos);
      }

      if (obj.name === 'porygon_plush') {
        porygonRef.current = obj;
        if (!basePositions.current.has(obj)) {
          basePositions.current.set(obj, obj.position.clone());
          baseRotations.current.set(obj, obj.rotation.clone());
        }
      } else if (obj.name === 'gengar_plush') {
        gengarRef.current = obj;
        if (!basePositions.current.has(obj)) {
          basePositions.current.set(obj, obj.position.clone());
          baseRotations.current.set(obj, obj.rotation.clone());
        }
      } else if (obj.name === 'coffee_mug') {
        mugRef.current = obj;
        if (!basePositions.current.has(obj)) {
          basePositions.current.set(obj, obj.position.clone());
          baseRotations.current.set(obj, obj.rotation.clone());
        }
      }

      if (obj instanceof THREE.Mesh) {
        const interactionId = resolveInteractionFromObject(obj);
        const isSteamProxy =
          obj.name === 'Steam hit area' || obj.name === 'Steam_hit_area';

        if (interactionId) {
          if (!isSteamProxy) {
            const list = groupedOutlines.get(interactionId) ?? [];
            list.push(obj);
            groupedOutlines.set(interactionId, list);
          }
        } else if (!isOccluder(obj.name) && !(obj.parent && isOccluder(obj.parent.name))) {
          // Background geometry (walls, floor, rug, plinth, window) skips raycasting
          obj.raycast = NOOP_RAYCAST;
        }

        // Freeze static mesh matrices so Three.js skips redundant per-frame matrix math
        let isAnimatedChild = ANIMATED_NODE_NAMES.has(obj.name);
        let p = obj.parent;
        while (p && !isAnimatedChild) {
          if (ANIMATED_NODE_NAMES.has(p.name)) isAnimatedChild = true;
          p = p.parent;
        }
        if (!isAnimatedChild) {
          obj.updateMatrix();
          obj.matrixAutoUpdate = false;
        }

        obj.castShadow = !isSteamProxy;
        obj.receiveShadow = !isSteamProxy;

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

          if (isSteamProxy || mat.name === 'Steam interaction') {
            mat.transparent = true;
            mat.opacity = 0;
            mat.depthWrite = false;
            continue;
          }

          if (mat.map) {
            mat.map.anisotropy = 4;
          }

          if (obj.name === 'monitor_screen' || mat.name === 'Babel at dusk') {
            screenMatRef.current = mat;
            if (!idleBabelMapRef.current) {
              idleBabelMapRef.current = mat.map;
              idleBabelEmissiveRef.current = mat.emissiveMap ?? mat.map;
            }
            mat.emissive = new THREE.Color('#ffffff');
            mat.emissiveIntensity = 1.28;
            mat.roughness = 0.28;
            mat.toneMapped = false;
          }

          if (mat.name === 'df2142' || mat.name === 'ff4251') {
            mat.emissiveIntensity = 2.4;
            mat.toneMapped = false;
          } else if (mat.name === 'led' || mat.name === 'amber') {
            mat.emissiveIntensity = 2.8;
            mat.toneMapped = false;
          } else if (mat.name === 'shelf_glow') {
            mat.emissiveIntensity = 2.2;
            mat.toneMapped = false;
          } else if (mat.name === 'After midnight') {
            mat.emissiveIntensity = 1.15;
          }
        }
      }
    });

    for (const light of lightsToRemove) {
      light.removeFromParent();
    }

    outlineMeshesRef.current = groupedOutlines;

    // Compute world-space top-center anchor for EVERY interactive node (so multi-prop
    // groups like Porygon+Gengar or Bookshelf+DeskBook place the label over the hovered prop!)
    const defaultAnchors = new Map<InteractionId, THREE.Vector3>();
    const perNode = new Map<string, THREE.Vector3>();
    const box = new THREE.Box3();
    for (const item of ALL_INTERACTIONS) {
      for (const rawName of item.nodes) {
        if (rawName === 'Steam hit area' || rawName === 'coffee_steam_anchor') continue;
        const nodeObj =
          root.getObjectByName(rawName) ??
          root.getObjectByName(rawName.replace(/\s+/g, '_'));
        if (!nodeObj) continue;
        box.setFromObject(nodeObj);
        if (box.isEmpty()) continue;

        let xAnchor = (box.min.x + box.max.x) * 0.5;
        let yAnchor = box.max.y + 0.04;
        let zAnchor = (box.min.z + box.max.z) * 0.5;

        // Custom visual polish for multi-part silhouettes
        if (rawName === 'bookshelf') {
          // Stay clear of Gengar perched on top of the bookshelf
          yAnchor = box.max.y - 0.22;
          zAnchor = box.max.z + 0.08;
        } else if (rawName === 'macbook_vertical') {
          // Center over the vertical laptop chassis on the left, not the USB-C cable behind the monitor
          xAnchor = box.min.x + 0.14;
          yAnchor = box.max.y + 0.03;
        } else if (rawName === 'homelab_rack') {
          yAnchor = box.max.y + 0.02;
          zAnchor = box.max.z + 0.06;
        }

        const vec = new THREE.Vector3(xAnchor, yAnchor, zAnchor);
        perNode.set(rawName, vec);
        if (rawName === item.anchorNode) {
          defaultAnchors.set(item.id, vec);
        }
      }
    }
    labelAnchors.current = defaultAnchors;
    nodeAnchors.current = perNode;

    // Static shadow maps: render once now, never waste GPU re-rendering shadows 60x/sec
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;

    setSceneReady(true);

    return () => {
      previewBank.dispose();
    };
  }, [gl, gltf.scene, outlineMeshesRef, previewBank, setSceneReady]);

  const displayedPreviewId: InteractionId | null =
    hoveredId ?? touchPreviewId ?? activeEggPreview ?? activeRouteId;

  useEffect(() => {
    const mat = screenMatRef.current;
    if (!mat) return;

    if (!displayedPreviewId) {
      mat.map = idleBabelMapRef.current;
      mat.emissiveMap = idleBabelEmissiveRef.current;
      mat.emissiveIntensity = 1.28;
      mat.needsUpdate = true;
      return;
    }

    const previewTex = previewBank.getTexture(displayedPreviewId, {
      coffeeRefills,
      pokemonClicks,
    });
    mat.map = previewTex;
    mat.emissiveMap = previewTex;
    mat.emissiveIntensity = 1.42;
    mat.needsUpdate = true;
  }, [displayedPreviewId, coffeeRefills, pokemonClicks, previewBank]);

  useEffect(() => {
    document.body.style.cursor = hoveredId && !isPanelOpen ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId, isPanelOpen]);

  // Zero-allocation per-frame camera parallax, label tracking & easter egg animations
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Responsive framing + smooth cursor-following parallax
    const aspect = size.width / Math.max(1, size.height);
    const responsiveZoom = aspect < 1.35 ? THREE.MathUtils.clamp(1.26 / aspect, 1.0, 2.95) : 1.0;

    const targetOffsetX = reducedMotionRef.current || isPanelOpen ? 0 : pointerTarget.current.x;
    const targetOffsetY = reducedMotionRef.current || isPanelOpen ? 0 : pointerTarget.current.y;
    const damp = 1 - Math.exp(-delta * 3.2);
    currentParallax.current.x += (targetOffsetX - currentParallax.current.x) * damp;
    currentParallax.current.y += (targetOffsetY - currentParallax.current.y) * damp;

    scratchOffset.copy(BASE_CAM_OFFSET).multiplyScalar(responsiveZoom);
    scratchSpherical.setFromVector3(scratchOffset);
    // Subtle craftz.dog-style ~3 deg orbit so small desk props never slide out from under the cursor
    scratchSpherical.theta += currentParallax.current.x * 0.055;
    scratchSpherical.phi = THREE.MathUtils.clamp(
      scratchSpherical.phi + currentParallax.current.y * 0.028,
      0.72,
      1.22,
    );
    scratchDesired.setFromSpherical(scratchSpherical).add(HERO_CAM_TARGET);

    camera.position.lerp(scratchDesired, 1 - Math.exp(-delta * 6.0));
    camera.lookAt(HERO_CAM_TARGET);

    // 2. Always keep all 8 floating label anchors projected (tracking the exact hovered prop!)
    if (!isPanelOpen) {
      for (const [id, fallbackAnchor] of labelAnchors.current.entries()) {
        const el = labelElementsRef.current.get(id);
        if (!el) continue;
        const activeNode = activeAnchorNodeRef.current.get(id);
        const anchor = (activeNode ? nodeAnchors.current.get(activeNode) : undefined) ?? fallbackAnchor;
        scratchProjected.copy(anchor).project(camera);
        const x = (scratchProjected.x + 1) * 0.5 * size.width;
        const y = (1 - scratchProjected.y) * 0.5 * size.height;
        el.style.transform = `translate(${x}px, ${y}px)`;
      }
    }

    // 3. Pokemon easter egg bounce (Porygon + Gengar celebrate together!)
    if (pokemonBounceTick !== lastPokemonTick.current) {
      lastPokemonTick.current = pokemonBounceTick;
      pokemonAnimRef.current = 1.0;
    }
    if (pokemonAnimRef.current > 0) {
      pokemonAnimRef.current = Math.max(0, pokemonAnimRef.current - delta * 1.15);
    }
    const pBounce = pokemonAnimRef.current;
    const pHover = hoveredId === 'pokemon' ? 1 : 0;

    if (pBounce > 0 || pHover > 0) {
      const porygon = porygonRef.current;
      if (porygon) {
        const basePos = basePositions.current.get(porygon);
        const baseRot = baseRotations.current.get(porygon);
        if (basePos && baseRot) {
          const hop = Math.abs(Math.sin(pBounce * Math.PI * 3)) * pBounce * 0.14 + pHover * 0.014;
          porygon.position.set(basePos.x, basePos.y + hop, basePos.z);
          porygon.rotation.set(
            baseRot.x,
            baseRot.y + Math.sin(pBounce * Math.PI * 4) * pBounce * 0.35,
            baseRot.z + Math.sin(t * 5) * pHover * 0.035,
          );
        }
      }

      const gengar = gengarRef.current;
      if (gengar) {
        const basePos = basePositions.current.get(gengar);
        const baseRot = baseRotations.current.get(gengar);
        if (basePos && baseRot) {
          const hop =
            Math.abs(Math.sin(pBounce * Math.PI * 3 + 0.4)) * pBounce * 0.12 + pHover * 0.012;
          gengar.position.set(basePos.x, basePos.y + hop, basePos.z);
          gengar.rotation.set(
            baseRot.x,
            baseRot.y + Math.sin(pBounce * Math.PI * 4) * pBounce * 0.4,
            baseRot.z,
          );
        }
      }
    }

    // 4. Coffee mug playful wiggle on click
    if (coffeeBurstTick !== lastCoffeeTick.current) {
      lastCoffeeTick.current = coffeeBurstTick;
      coffeeAnimRef.current = 1.0;
    }
    if (coffeeAnimRef.current > 0) {
      coffeeAnimRef.current = Math.max(0, coffeeAnimRef.current - delta * 1.6);
      const mug = mugRef.current;
      if (mug) {
        const basePos = basePositions.current.get(mug);
        const baseRot = baseRotations.current.get(mug);
        if (basePos && baseRot) {
          const c = coffeeAnimRef.current;
          mug.position.set(basePos.x, basePos.y + Math.sin(c * Math.PI) * 0.025, basePos.z);
          mug.rotation.set(baseRot.x, baseRot.y, baseRot.z + Math.sin(c * Math.PI * 4) * c * 0.12);
        }
      }
    }
  });

  const resolveAnchorNodeName = (object: THREE.Object3D | null, id: InteractionId): string | null => {
    // Keep Works label pinned above the 45" monitor so it never blocks the live preview
    if (id === 'works') return 'monitor_body';
    const validNodes = INTERACTIONS[id].nodes;
    let cursor: THREE.Object3D | null = object;
    while (cursor) {
      const normalized = cursor.name.replace(/_/g, ' ');
      for (const n of validNodes) {
        if (cursor.name === n || normalized === n) {
          return n === 'Steam hit area' || n === 'coffee_steam_anchor' ? 'coffee_mug' : n;
        }
      }
      cursor = cursor.parent;
    }
    return INTERACTIONS[id].anchorNode;
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch' || isPanelOpen) return;
    // Stop at the closest mesh: interactive props highlight; desk/chair occluders cleanly clear
    e.stopPropagation();
    const hit = resolveInteractionFromObject(e.object);
    if (hit) {
      const nodeName = resolveAnchorNodeName(e.object, hit);
      if (nodeName) activeAnchorNodeRef.current.set(hit, nodeName);
    }
    setHoveredId(hit);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return;
    // Only clear when the pointer truly left all raycasted meshes (prevents multi-primitive flicker!)
    if (e.intersections.length === 0) {
      setHoveredId(null);
      return;
    }
    const frontObj = e.intersections[0]?.object ?? null;
    const frontHit = resolveInteractionFromObject(frontObj);
    if (frontHit) {
      const nodeName = resolveAnchorNodeName(frontObj, frontHit);
      if (nodeName) activeAnchorNodeRef.current.set(frontHit, nodeName);
    }
    setHoveredId(frontHit);
  };

  const activateTarget = (id: InteractionId, origin?: { x: number; y: number }) => {
    const target = INTERACTIONS[id];
    if (target.kind === 'route' && target.href) {
      setTouchPreviewId(null);
      setHoveredId(null);
      if (origin) rememberPanelOrigin(target.href, origin);
      router.push(target.href as '/works' | '/about' | '/books' | '/uses');
    } else if (target.kind === 'external' && target.href) {
      setTouchPreviewId(null);
      window.open(target.href, '_blank', 'noopener,noreferrer');
    } else if (id === 'pokemon') {
      triggerPokemonEgg();
    } else if (id === 'coffee') {
      triggerCoffeeEgg();
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (isPanelOpen) return;
    e.stopPropagation();
    const hit = resolveInteractionFromObject(e.object);
    if (!hit) return;

    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer && INTERACTIONS[hit].kind !== 'easter-egg') {
      if (touchPreviewId !== hit) {
        setTouchPreviewId(hit);
        return;
      }
    }

    activateTarget(hit, { x: e.clientX, y: e.clientY });
  };

  return (
    <group>
      {/* Subtle midnight fill preserving deep Cozy Synth shadow contrast */}
      <hemisphereLight args={['#3b559c', '#0d0a1a', 0.28]} />
      <ambientLight color="#1e2544" intensity={0.14} />

      <primitive
        object={gltf.scene}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      />

      <MoonlightShafts />

      <CoffeeSteam
        origin={steamOriginRef.current}
        burstTick={coffeeBurstTick}
        hovered={hoveredId === 'coffee'}
      />
    </group>
  );
}
