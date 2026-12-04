"use client";

import { Billboard } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  type Group,
  type Texture,
} from "three";

/**
 * Hologramme de la rotonde : un projecteur au centre du hall montre, à tour de
 * rôle, des aperçus du futur (villes et voitures volantes, santé, espace,
 * planète restaurée). Images générées par IA, purement décoratives.
 */
const IMAGES = [
  "/images/hologram/futur-ville.webp",
  "/images/hologram/futur-sante.webp",
  "/images/hologram/futur-espace.webp",
  "/images/hologram/futur-planete.webp",
];

/** Durée d'affichage de chaque image, puis durée du fondu (secondes). */
const HOLD = 5;
const FADE = 0.9;

const WIDTH = 3.4;
const HEIGHT = WIDTH * (9 / 16);
const HOLO_COLOR = "#38bdf8";

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uMix;
uniform float uTime;
uniform float uMotion;
uniform vec3 uTint;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  // Petit décalage horizontal pendant le changement d'image (grésillement).
  float glitch = uMotion * sin(uMix * 3.14159) * 0.025;
  float band = step(0.5, fract(uv.y * 14.0 + uTime * 3.0));
  uv.x += glitch * (band - 0.5);

  vec3 a = texture2D(uTexA, uv).rgb;
  vec3 b = texture2D(uTexB, uv).rgb;
  vec3 color = mix(a, b, uMix);

  // Teinte holographique : on garde l'image, légèrement bleutée.
  float lum = dot(color, vec3(0.299, 0.587, 0.114));
  color = mix(color, uTint * (0.35 + lum * 1.1), 0.35);

  // Lignes de balayage et léger scintillement.
  float scan = 0.86 + 0.14 * sin(vUv.y * 520.0 - uTime * 6.0 * uMotion);
  float flicker = 1.0 - uMotion * 0.04 * step(0.97, fract(sin(floor(uTime * 12.0)) * 43758.5453));
  color *= scan * flicker;

  // Bords fondus et liseré lumineux.
  float edge = smoothstep(0.0, 0.05, vUv.x) * smoothstep(0.0, 0.05, 1.0 - vUv.x)
             * smoothstep(0.0, 0.06, vUv.y) * smoothstep(0.0, 0.06, 1.0 - vUv.y);
  float frame = 1.0 - smoothstep(0.0, 0.012, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  color += uTint * frame * 0.8;

  gl_FragColor = vec4(color, 0.9 * edge + frame * 0.6);
}
`;

function useHologramTextures(): Texture[] {
  const [textures, setTextures] = useState<Texture[]>([]);
  useEffect(() => {
    let active = true;
    const loader = new TextureLoader();
    const loaded: Texture[] = [];
    Promise.all(
      IMAGES.map(
        (src) =>
          new Promise<Texture | null>((resolve) => {
            loader.load(
              src,
              (tex) => {
                tex.colorSpace = SRGBColorSpace;
                resolve(tex);
              },
              undefined,
              () => resolve(null),
            );
          }),
      ),
    ).then((list) => {
      const ok = list.filter((t): t is Texture => t !== null);
      loaded.push(...ok);
      if (active) setTextures(ok);
      else ok.forEach((t) => t.dispose());
    });
    return () => {
      active = false;
      loaded.forEach((t) => t.dispose());
    };
  }, []);
  return textures;
}

export default function HologramDisplay({ reduceMotion }: { reduceMotion: boolean }) {
  const textures = useHologramTextures();
  const floatRef = useRef<Group>(null);
  const state = useRef({ index: 0, elapsed: 0 });

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uTexA: { value: null },
          uTexB: { value: null },
          uMix: { value: 0 },
          uTime: { value: 0 },
          uMotion: { value: 1 },
          uTint: { value: new Color(HOLO_COLOR) },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  // Les uniforms changent à chaque image : on passe par une ref
  // (règle react-hooks/immutability), jamais par la valeur mémorisée.
  const live = useRef(material);
  useEffect(() => {
    live.current = material;
  }, [material]);

  useFrame((frameState, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const u = live.current.uniforms;
    u.uTime.value = frameState.clock.elapsedTime;
    u.uMotion.value = reduceMotion ? 0 : 1;

    if (textures.length > 0) {
      const s = state.current;
      s.elapsed += delta;
      const current = textures[s.index % textures.length];
      const next = textures[(s.index + 1) % textures.length];
      u.uTexA.value = current;
      u.uTexB.value = next;
      if (s.elapsed > HOLD) {
        const t = Math.min(1, (s.elapsed - HOLD) / FADE);
        u.uMix.value = reduceMotion ? (t >= 1 ? 1 : 0) : t;
        if (t >= 1) {
          s.index = (s.index + 1) % textures.length;
          s.elapsed = 0;
          u.uMix.value = 0;
          u.uTexA.value = next;
        }
      } else {
        u.uMix.value = 0;
      }
    }

    if (floatRef.current && !reduceMotion) {
      floatRef.current.position.y = 3.0 + Math.sin(frameState.clock.elapsedTime * 0.8) * 0.06;
    }
  });

  return (
    <group>
      {/* Projecteur : disque lumineux sur le socle */}
      <mesh position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.62, 48]} />
        <meshBasicMaterial color={HOLO_COLOR} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.805, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.35, 48]} />
        <meshBasicMaterial color="#0b1220" />
      </mesh>

      {/* Faisceau de projection : cône ouvert, très léger */}
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[1.5, 0.55, 1.8, 48, 1, true]} />
        <meshBasicMaterial
          color={HOLO_COLOR}
          transparent
          opacity={0.12}
          side={DoubleSide}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Écran holographique, toujours tourné vers le visiteur */}
      <group ref={floatRef} position={[0, 3.0, 0]}>
        <Billboard lockX lockZ>
          {textures.length > 0 && (
            <mesh material={material} renderOrder={5}>
              <planeGeometry args={[WIDTH, HEIGHT]} />
            </mesh>
          )}
        </Billboard>
      </group>
    </group>
  );
}
