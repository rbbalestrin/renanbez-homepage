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

// Exact Blender Camera_Hero framing in glTF Y-up space
const HERO_CAM_POS = new THREE.Vector3(3.9146, 6.2328, 9.3518);
const HERO_CAM_TARGET = new THREE.Vector3(0.0, 0.91, -0.1056);

const SHADOW_CASTING_LIGHTS = new Set([
  'Web Moon through upper pane',
  'Web Display bounce',
  'Web Silk fill',
]);

// Calibrate Blender KHR_lights_punctual (RAW) candela intensities for Three.js physical lights + AgX
const LIGHT_INTENSITY_SCALE = 1.15;

const PER_LIGHT_MULTIPLIER: Record<string, number> = {
  'Web Display bounce': 0.42,
  'Web Babel sky spill': 0.35,
  'Web Silk fill': 0.62,
  'Web Walnut rim': 0.72,
  'Web Shelf wash 1': 0.72,
  'Web Shelf wash 2': 0.72,
  'Web Shelf wash 3': 0.72,
  'Web Shelf wash 4': 0.72,
  'Web Moon through upper pane': 1.25,
  'Web Moon through near pane': 1.15,
};

useGLTF.preload(MODEL_URL, DRACO_PATH);

export function OfficeDiorama() {
  const gltf = useGLTF(MODEL_URL, DRACO_PATH);
  const router = useRouter();
  const { camera, size } = useThree();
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
  const highlightMeshes = useRef<Map<InteractionId, THREE.Mesh[]>>(new Map());
  const labelAnchors = useRef<Map<InteractionId, THREE.Vector3>>(new Map());
  const projectedVec = useMemo(() => new THREE.Vector3(), []);

  const pokemonAnimRef = useRef(0);
  const lastPokemonTick = useRef(pokemonBounceTick);
  const coffeeAnimRef = useRef(0);
  const lastCoffeeTick = useRef(coffeeBurstTick);

  // Camera parallax state
  const pointerTarget = useRef({ x: 0, y: 0 });
  const currentParallax = useRef({ x: 0, y: 0 });
  const reducedMotionRef = useRef(false);

    const activeRouteId = interactionFromPathname(router.path);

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

  // Configure loaded GLB scene once (lights, shadows, emissives, screen material, steam anchor, hit groups)
  useEffect(() => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);

    const grouped = new Map<InteractionId, THREE.Mesh[]>();

    root.traverse((obj) => {
      // Configure punctual lights exported from Blender Style 4 Cozy Synth
      if (obj instanceof THREE.SpotLight) {
        if (!obj.userData.__calibrated) {
          obj.userData.__calibrated = true;
          const normalizedName = (obj.name || obj.parent?.name || '').replace(/_/g, ' ').trim();
          const specific = PER_LIGHT_MULTIPLIER[normalizedName] ?? 1.0;
          obj.intensity = obj.intensity * LIGHT_INTENSITY_SCALE * specific;
          obj.decay = 2;
          obj.distance = 12;

          // Clamp HDR temperature color gently while preserving warm 2400K amber glow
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
          }
        }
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
      }
      if (obj.name === 'gengar_plush') {
        gengarRef.current = obj;
        if (!basePositions.current.has(obj)) {
          basePositions.current.set(obj, obj.position.clone());
          baseRotations.current.set(obj, obj.rotation.clone());
        }
      }
      if (obj.name === 'coffee_mug') {
        mugRef.current = obj;
        if (!basePositions.current.has(obj)) {
          basePositions.current.set(obj, obj.position.clone());
          baseRotations.current.set(obj, obj.rotation.clone());
        }
      }

      if (obj instanceof THREE.Mesh) {
        const interactionId = resolveInteractionFromObject(obj);
        if (interactionId) {
          const list = grouped.get(interactionId) ?? [];
          list.push(obj);
          grouped.set(interactionId, list);
        }

        const isSteamProxy = obj.name === 'Steam hit area';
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

          // Preserve crisp pixel-art / voxel texture filtering
          if (mat.map) {
            mat.map.anisotropy = 8;
          }

          // Keep monitor_screen material reference for dynamic hover texture swap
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

          // Boost selective-bloom emissives (Gengar crimson eyes, homelab LEDs, shelf strips, night window)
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

    highlightMeshes.current = grouped;

    // Compute world-space top-center anchor above each interaction's primary 3D object
    const anchors = new Map<InteractionId, THREE.Vector3>();
    const box = new THREE.Box3();
    for (const item of ALL_INTERACTIONS) {
      const anchorObj =
        root.getObjectByName(item.anchorNode) ??
        root.getObjectByName(item.anchorNode.replace(/\s+/g, '_'));
      if (anchorObj) {
        box.setFromObject(anchorObj);
        if (!box.isEmpty()) {
          // Keep the bookshelf label clear of Gengar perched on top
          const yAnchor = item.id === 'books' ? box.max.y - 0.22 : box.max.y + 0.04;
          const zAnchor =
            item.id === 'books' ? box.max.z + 0.08 : (box.min.z + box.max.z) * 0.5;
          anchors.set(
            item.id,
            new THREE.Vector3((box.min.x + box.max.x) * 0.5, yAnchor, zAnchor),
          );
        }
      }
    }
    labelAnchors.current = anchors;

    setSceneReady(true);

    return () => {
      previewBank.dispose();
    };
  }, [gltf.scene, previewBank, setSceneReady]);

  // Determine what should be shown on the 45" curved monitor right now
  const displayedPreviewId: InteractionId | null =
    hoveredId ?? touchPreviewId ?? activeEggPreview ?? activeRouteId;

  // Swap 45" monitor screen texture smoothly when hover / route / easter egg changes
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
    mat.emissiveIntensity = 1.45;
    mat.needsUpdate = true;
  }, [displayedPreviewId, coffeeRefills, pokemonClicks, previewBank]);

  // Update pointer cursor on hover
  useEffect(() => {
    document.body.style.cursor = hoveredId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId]);

  // Per-frame camera parallax, responsive framing & easter egg animations
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Responsive framing + smooth cursor-following parallax
    const aspect = size.width / Math.max(1, size.height);
    // Pull camera back on narrower/portrait screens so the entire cutaway (window to bookshelf) fits cleanly
    const responsiveZoom = aspect < 1.35 ? THREE.MathUtils.clamp(1.26 / aspect, 1.0, 2.95) : 1.0;

    const targetOffsetX = reducedMotionRef.current ? 0 : pointerTarget.current.x;
    const targetOffsetY = reducedMotionRef.current ? 0 : pointerTarget.current.y;
    const damp = 1 - Math.exp(-delta * 4.2);
    currentParallax.current.x += (targetOffsetX - currentParallax.current.x) * damp;
    currentParallax.current.y += (targetOffsetY - currentParallax.current.y) * damp;

    const lookTarget = HERO_CAM_TARGET;

    const offset = HERO_CAM_POS.clone().sub(HERO_CAM_TARGET).multiplyScalar(responsiveZoom);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += currentParallax.current.x * 0.095;
    spherical.phi = THREE.MathUtils.clamp(
      spherical.phi + currentParallax.current.y * 0.048,
      0.72,
      1.22,
    );
    const desiredPos = new THREE.Vector3().setFromSpherical(spherical).add(lookTarget);

    camera.position.lerp(desiredPos, 1 - Math.exp(-delta * 6.0));
    camera.lookAt(lookTarget);

    // Project 3D floating object labels into screen coordinates each frame
    for (const [id, anchor] of labelAnchors.current.entries()) {
      const el = labelElementsRef.current.get(id);
      if (!el) continue;
      projectedVec.copy(anchor).project(camera);
      const x = ((projectedVec.x + 1) * 0.5) * size.width;
      const y = ((1 - projectedVec.y) * 0.5) * size.height;
      el.style.transform = `translate(${x}px, ${y}px)`;
    }

    // 2. Pokemon easter egg bounce (Porygon + Gengar celebrate together!)
    if (pokemonBounceTick !== lastPokemonTick.current) {
      lastPokemonTick.current = pokemonBounceTick;
      pokemonAnimRef.current = 1.0;
    }
    if (pokemonAnimRef.current > 0) {
      pokemonAnimRef.current = Math.max(0, pokemonAnimRef.current - delta * 1.15);
    }
    const pBounce = pokemonAnimRef.current;
    const pHover = hoveredId === 'pokemon' ? 1 : 0;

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
        const hop = Math.abs(Math.sin(pBounce * Math.PI * 3 + 0.4)) * pBounce * 0.12 + pHover * 0.012;
        gengar.position.set(basePos.x, basePos.y + hop, basePos.z);
        gengar.rotation.set(
          baseRot.x,
          baseRot.y + Math.sin(pBounce * Math.PI * 4) * pBounce * 0.4,
          baseRot.z,
        );
      }
    }

    // 3. Coffee mug playful wiggle on click/hover
    if (coffeeBurstTick !== lastCoffeeTick.current) {
      lastCoffeeTick.current = coffeeBurstTick;
      coffeeAnimRef.current = 1.0;
    }
    if (coffeeAnimRef.current > 0) {
      coffeeAnimRef.current = Math.max(0, coffeeAnimRef.current - delta * 1.6);
    }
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
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return;
    const hit = resolveInteractionFromObject(e.object);
    if (!hit) return;
    e.stopPropagation();
    setHoveredId(hit);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return;
    const hit = resolveInteractionFromObject(e.object);
    if (!hit) return;
    e.stopPropagation();
    setHoveredId(null);
  };

  const activateTarget = (id: InteractionId, origin?: { x: number; y: number }) => {
    const target = INTERACTIONS[id];
    if (target.kind === 'route' && target.href) {
      setTouchPreviewId(null);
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
    const hit = resolveInteractionFromObject(e.object);
    if (!hit) return;
    e.stopPropagation();

    // Two-tap preview support on coarse touch pointers (except instant easter eggs)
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
      <hemisphereLight args={['#3b559c', '#0d0a1a', 0.24]} />
      <ambientLight color="#1e2544" intensity={0.12} />

      <primitive
        object={gltf.scene}
        onPointerOver={handlePointerOver}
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
