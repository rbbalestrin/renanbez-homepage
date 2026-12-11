'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    // vUv.y = 1 at window pane origin, 0 at floor end
    float lengthFade = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    // Soft edge fade using view-angle fresnel so cone borders never look hard
    float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float edgeFade = pow(facing, 1.85);
    float alpha = lengthFade * edgeFade * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const NOOP_RAYCAST = () => {};

interface BeamSpec {
  origin: [number, number, number];
  target: [number, number, number];
  length: number;
  topRadius: number;
  bottomRadius: number;
  opacity: number;
}

// Exact window-pane light origins/targets from blender/build_office_diorama.py converted to glTF Y-up
const BEAMS: readonly BeamSpec[] = [
  {
    origin: [-1.505, 1.66, -0.251],
    target: [0.251, 0.14, 0.244],
    length: 2.15,
    topRadius: 0.055,
    bottomRadius: 0.44,
    opacity: 0.2,
  },
  {
    origin: [-1.505, 1.66, 0.178],
    target: [0.251, 0.14, 0.673],
    length: 1.95,
    topRadius: 0.05,
    bottomRadius: 0.38,
    opacity: 0.14,
  },
];

export function MoonlightShafts() {
  const beamConfigs = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return BEAMS.map((spec) => {
      const origin = new THREE.Vector3(...spec.origin);
      const target = new THREE.Vector3(...spec.target);
      const dir = target.clone().sub(origin).normalize();
      const center = origin.clone().addScaledVector(dir, spec.length * 0.5);
      // Cylinder runs along local +Y (top = origin, bottom = floor -> local -Y points along dir)
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().negate());

      const geometry = new THREE.CylinderGeometry(
        spec.topRadius,
        spec.bottomRadius,
        spec.length,
        24,
        1,
        true,
      );
      const material = new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX,
        fragmentShader: BEAM_FRAGMENT,
        uniforms: {
          uColor: { value: new THREE.Color('#4f8cff') },
          uOpacity: { value: spec.opacity },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

      return { center, quat, geometry, material };
    });
  }, []);

  useEffect(() => {
    return () => {
      for (const b of beamConfigs) {
        b.geometry.dispose();
        b.material.dispose();
      }
    };
  }, [beamConfigs]);

  return (
    <group name="moonlight_shafts">
      {beamConfigs.map((beam, idx) => (
        <mesh
          key={idx}
          position={beam.center}
          quaternion={beam.quat}
          geometry={beam.geometry}
          material={beam.material}
          raycast={NOOP_RAYCAST}
          renderOrder={3}
        />
      ))}
    </group>
  );
}
