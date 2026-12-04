// Décor d'Écho (F23 du cahier des charges) : la plateforme holographique sur
// laquelle elle se tient, le faisceau de lumière, les particules qui montent,
// les écrans flottants autour d'elle et la pièce.
//
// Tout est dessiné par de petits shaders (aucune image à charger) ; le
// contenu des écrans est dessiné une fois dans un canvas. Les anneaux et les
// écrans réagissent à la voix : ils s'avivent quand Écho parle, des ondes
// partent du centre de la plateforme. Rien ne clignote plus de 3 fois par
// seconde.
//
// Couleurs : les tokens du thème, jamais de couleur en dur.

import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  TorusGeometry,
  type IUniform,
} from "three";
import type { EchoUniforms, Palette } from "./materials";

export const PLATFORM = { radius: 0.95, height: 0.06 };
export const BEAM = { height: 2.3 };
const PARTICLES = 140;

/** Fin commune des shaders du décor : couleurs de sortie de three.js. */
const output = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

const hash = /* glsl */ `
float echoHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
`;

// Anneaux concentriques sur le dessus de la plateforme.
const ringsVertex = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const ringsFragment = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uVoice;
uniform float uAppear;
uniform float uGlitch;
uniform vec3 uAccent;
uniform vec3 uAccent2;
varying vec2 vP;
${hash}
float ring(float r, float radius, float width) {
  float aa = fwidth(r) * 1.2 + 1e-5;
  return 1.0 - smoothstep(width, width + aa, abs(r - radius));
}
void main() {
  float r = length(vP);
  float a = atan(vP.y, vP.x) / 6.28318 + 0.5;
  float g = 0.0;
  g += ring(r, 0.885, 0.006);
  g += 0.55 * ring(r, 0.83, 0.0018);
  g += 0.8 * ring(r, 0.64, 0.003);
  g += 0.45 * ring(r, 0.42, 0.002);
  g += 0.35 * ring(r, 0.25, 0.0015);
  // Arcs qui tournent lentement, en sens contraires.
  g += 0.9 * ring(r, 0.74, 0.012) * step(0.45, fract(a * 3.0 + uTime * 0.03));
  g += 0.7 * ring(r, 0.53, 0.007) * step(0.6, fract(a * 8.0 - uTime * 0.05));
  g += 0.5 * ring(r, 0.33, 0.01) * step(0.7, fract(a * 2.0 + uTime * 0.07));
  // Graduations sur le bord, effacées quand elles sont trop serrées.
  float ticks = a * 144.0;
  g += 0.5 * step(0.8, fract(ticks)) * step(0.845, r) * step(r, 0.872)
    * (1.0 - smoothstep(0.3, 0.7, fwidth(ticks)));
  // Halo sous les pieds.
  g += 0.22 * (1.0 - smoothstep(0.0, 0.9, r));
  // Quand elle parle : des ondes partent du centre, les anneaux s'avivent.
  float wave = smoothstep(0.8, 1.0, fract(r * 2.5 - uTime * 0.7)) * (1.0 - smoothstep(0.2, 0.88, r));
  g += 0.6 * uEnergy * wave;
  g *= 0.75 + 0.45 * uEnergy + 0.2 * uVoice;
  // Souvenir peu lisible : des secteurs s'éteignent (2 fois par seconde au plus).
  g *= 1.0 - 0.6 * uGlitch * step(0.7, echoHash(vec2(floor(a * 24.0), floor(uTime * 2.0))));
  // À l'apparition, les anneaux se déploient du centre vers le bord.
  float reach = 0.95 * smoothstep(0.0, 0.45, uAppear);
  g *= 1.0 - smoothstep(reach - 0.04, reach, r);
  vec3 color = mix(uAccent, uAccent2, 0.4 * smoothstep(0.5, 0.9, r) + 0.5 * uGlitch);
  gl_FragColor = vec4(color * g, 1.0);
  ${output}
}
`;

// Faisceau : un cylindre de lumière, plus vif sur ses bords, qui s'efface en
// montant.
const beamVertex = /* glsl */ `
varying vec3 vP;
varying float vFacing;
void main() {
  vP = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal);
  vFacing = abs(dot(n, normalize(cameraPosition - world.xyz)));
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;
const beamFragment = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uAppear;
uniform float uHeight;
uniform vec3 uAccent;
varying vec3 vP;
varying float vFacing;
void main() {
  float h = vP.y / uHeight + 0.5;
  float fade = pow(1.0 - h, 1.6);
  float rim = pow(1.0 - vFacing, 2.0);
  float a = atan(vP.z, vP.x);
  float streaks = 0.6 + 0.4 * sin(a * 36.0 + 2.0 * sin(a * 5.0 + uTime * 0.2));
  float rise = 0.85 + 0.15 * sin(h * 30.0 - uTime * 1.5);
  float g = fade * (0.04 + 0.45 * rim) * streaks * rise;
  g *= (0.7 + 0.5 * uEnergy) * smoothstep(0.1, 0.5, uAppear);
  gl_FragColor = vec4(uAccent * g * 0.55, 1.0);
  ${output}
}
`;

// Particules de lumière qui montent dans le faisceau.
const particlesVertex = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform float uAppear;
varying float vAlpha;
void main() {
  float t = fract(position.y + uTime * (0.04 + 0.05 * aSeed));
  float squeeze = 1.0 - 0.2 * t;
  vec3 p = vec3(position.x * squeeze, t * 2.1, position.z * squeeze);
  vec4 view = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = uSize * (0.6 + 0.8 * aSeed) / -view.z;
  vAlpha = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.55, 1.0, t)) * smoothstep(0.2, 0.6, uAppear);
}
`;
const particlesFragment = /* glsl */ `
uniform float uEnergy;
uniform vec3 uAccent;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float g = (1.0 - smoothstep(0.05, 0.5, d)) * vAlpha * (0.45 + 0.4 * uEnergy);
  gl_FragColor = vec4(uAccent * g, 1.0);
  ${output}
}
`;

// Écrans holographiques : le canvas, des lignes de balayage, une barre de
// lumière qui descend lentement ; ils se déchirent quand le souvenir grésille.
const panelVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const panelFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uEnergy;
uniform float uAppear;
uniform float uGlitch;
uniform float uSeed;
varying vec2 vUv;
${hash}
void main() {
  vec2 uv = vUv;
  float tick = floor(uTime * 2.0);
  float slice = floor(uv.y * 14.0);
  float jump = step(0.75, echoHash(vec2(slice, tick + uSeed)));
  uv.x += (echoHash(vec2(slice + 7.0, tick + uSeed)) - 0.5) * 0.06 * uGlitch * jump;
  vec4 texel = texture2D(uMap, uv);
  vec3 color = texel.rgb * texel.a;
  float scan = 0.86 + 0.14 * sin(vUv.y * 300.0);
  float sweep = exp(-pow((fract(uTime * 0.12 + uSeed * 0.27) - (1.0 - vUv.y)) * 10.0, 2.0));
  color *= scan * (0.75 + 0.3 * uEnergy + 0.3 * sweep);
  // À l'apparition, chaque écran s'allume à son tour, de haut en bas.
  float shown = smoothstep(0.35 + 0.06 * uSeed, 0.75 + 0.06 * uSeed, uAppear) * 1.02;
  color *= step(1.0 - vUv.y, shown);
  gl_FragColor = vec4(color, 1.0);
  ${output}
}
`;

// Sol : sombre, une grille légère, un halo autour de la plateforme.
const floorVertex = /* glsl */ `
varying vec2 vP;
void main() {
  vP = (modelMatrix * vec4(position, 1.0)).xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const floorFragment = /* glsl */ `
uniform float uEnergy;
uniform float uAppear;
uniform vec3 uAccent;
uniform vec3 uBg;
uniform vec3 uSurface;
varying vec2 vP;
void main() {
  float r = length(vP);
  vec3 color = mix(uSurface * 0.5, uBg * 0.55, smoothstep(0.8, 5.5, r));
  vec2 cell = vP * 2.0;
  vec2 grid = abs(fract(cell) - 0.5) / (fwidth(cell) + 1e-5);
  float line = 1.0 - min(min(grid.x, grid.y), 1.0);
  color += uAccent * line * 0.045 * (1.0 - smoothstep(1.0, 5.0, r));
  float halo = exp(-pow((r - 1.0) / 0.35, 2.0)) * (0.7 + 0.5 * uEnergy);
  color += uAccent * 0.3 * halo * smoothstep(0.0, 0.4, uAppear);
  gl_FragColor = vec4(color, 1.0);
  ${output}
}
`;

// Murs courbes : panneaux verticaux, bandes lumineuses horizontales.
const wallVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;
const wallFragment = /* glsl */ `
uniform vec3 uAccent;
uniform vec3 uAccent2;
uniform vec3 uBg;
uniform vec3 uSurface;
varying vec3 vWorld;
float band(float y, float center, float width) {
  return exp(-pow((y - center) / width, 2.0));
}
void main() {
  float y = vWorld.y;
  float a = atan(vWorld.z, vWorld.x) / 6.28318;
  vec3 color = mix(uSurface * 0.42, uBg * 0.5, smoothstep(0.0, 3.4, y));
  // Joints des panneaux.
  float bays = a * 28.0;
  float seam = 1.0 - smoothstep(0.0, fwidth(bays) * 1.5 + 1e-5, abs(fract(bays) - 0.5) - 0.48);
  color *= 1.0 - 0.3 * (1.0 - seam);
  // Bandes lumineuses et leur halo.
  color += uAccent * (0.5 * band(y, 0.42, 0.018) + 0.1 * band(y, 0.42, 0.25));
  color += uAccent2 * (0.35 * band(y, 2.85, 0.02) + 0.07 * band(y, 2.85, 0.35));
  // Fines colonnes de lumière, espacées.
  float columns = fract(a * 7.0 + 0.5);
  color += uAccent * 0.16 * exp(-pow((columns - 0.5) / 0.004, 2.0))
    * smoothstep(0.45, 0.8, y) * (1.0 - smoothstep(2.3, 2.8, y));
  gl_FragColor = vec4(color, 1.0);
  ${output}
}
`;

type PanelDraw = (context: CanvasRenderingContext2D, palette: Palette) => void;

const W = 512;
const H = 320;

function frame(context: CanvasRenderingContext2D, palette: Palette, title: string) {
  context.save();
  // Vitre : un voile léger, un cadre, des coins plus vifs.
  context.fillStyle = palette.accent;
  context.globalAlpha = 0.07;
  context.beginPath();
  context.roundRect(6, 6, W - 12, H - 12, 18);
  context.fill();
  context.globalAlpha = 0.55;
  context.strokeStyle = palette.accent;
  context.lineWidth = 3;
  context.stroke();
  context.globalAlpha = 1;
  context.lineWidth = 6;
  for (const [x, y, dx, dy] of [
    [6, 6, 1, 1],
    [W - 6, 6, -1, 1],
    [6, H - 6, 1, -1],
    [W - 6, H - 6, -1, -1],
  ]) {
    context.beginPath();
    context.moveTo(x + dx * 44, y);
    context.lineTo(x, y);
    context.lineTo(x, y + dy * 44);
    context.stroke();
  }
  context.fillStyle = palette.text;
  context.globalAlpha = 0.92;
  context.font = "600 30px system-ui, sans-serif";
  context.fillText(title, 32, 56);
  context.restore();
}

const panels: { title: string; draw: PanelDraw }[] = [
  {
    title: "SOUVENIRS RESTAURÉS",
    draw(context, palette) {
      const points = [0.12, 0.18, 0.15, 0.3, 0.34, 0.42, 0.4, 0.55, 0.62, 0.68];
      const x0 = 32;
      const y0 = 280;
      const w = 448;
      const h = 150;
      context.strokeStyle = palette.muted;
      context.globalAlpha = 0.3;
      context.lineWidth = 2;
      for (let i = 0; i <= 3; i++) {
        context.beginPath();
        context.moveTo(x0, y0 - (h * i) / 3);
        context.lineTo(x0 + w, y0 - (h * i) / 3);
        context.stroke();
      }
      const path = new Path2D();
      points.forEach((v, i) => {
        const x = x0 + (w * i) / (points.length - 1);
        const y = y0 - v * h;
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      });
      const area = new Path2D(path);
      area.lineTo(x0 + w, y0);
      area.lineTo(x0, y0);
      area.closePath();
      context.fillStyle = palette.accent;
      context.globalAlpha = 0.16;
      context.fill(area);
      context.globalAlpha = 1;
      context.strokeStyle = palette.accent;
      context.lineWidth = 5;
      context.lineJoin = "round";
      context.stroke(path);
      context.fillStyle = palette.accent;
      context.font = "700 64px system-ui, sans-serif";
      context.textAlign = "right";
      context.fillText("68 %", W - 32, 118);
    },
  },
  {
    title: "MÉMOIRE",
    draw(context, palette) {
      const cx = 170;
      const cy = 190;
      const r = 92;
      const start = Math.PI * 0.75;
      const span = Math.PI * 1.5;
      context.lineCap = "round";
      context.lineWidth = 20;
      context.strokeStyle = palette.muted;
      context.globalAlpha = 0.25;
      context.beginPath();
      context.arc(cx, cy, r, start, start + span);
      context.stroke();
      const gradient = context.createLinearGradient(cx - r, 0, cx + r, 0);
      gradient.addColorStop(0, palette.accent2);
      gradient.addColorStop(1, palette.accent);
      context.globalAlpha = 1;
      context.strokeStyle = gradient;
      context.beginPath();
      context.arc(cx, cy, r, start, start + span * 0.72);
      context.stroke();
      context.fillStyle = palette.text;
      context.textAlign = "center";
      context.font = "700 54px system-ui, sans-serif";
      context.fillText("72 %", cx, cy + 18);
      context.textAlign = "left";
      context.font = "500 26px system-ui, sans-serif";
      context.fillStyle = palette.muted;
      ["Lisible", "Fragile", "Effacé"].forEach((label, i) => {
        const y = 150 + i * 50;
        context.globalAlpha = 1;
        context.fillStyle = [palette.accent, palette.accent2, palette.muted][i];
        context.fillRect(310, y - 16, 16, 16);
        context.fillStyle = palette.text;
        context.globalAlpha = 0.85;
        context.fillText(label, 338, y);
      });
    },
  },
  {
    title: "ÉPOQUES",
    draw(context, palette) {
      const years = ["1969", "1990", "2006", "2012", "2021", "2046"];
      const values = [0.45, 0.6, 0.38, 0.72, 0.85, 0.55];
      const gradient = context.createLinearGradient(0, 280, 0, 110);
      gradient.addColorStop(0, palette.accent2);
      gradient.addColorStop(1, palette.accent);
      context.font = "500 22px system-ui, sans-serif";
      context.textAlign = "center";
      years.forEach((year, i) => {
        const x = 62 + i * 78;
        const h = values[i] * 160;
        context.globalAlpha = 0.9;
        context.fillStyle = gradient;
        context.fillRect(x - 20, 262 - h, 40, h);
        context.globalAlpha = 0.8;
        context.fillStyle = palette.text;
        context.fillText(year, x, 296);
      });
    },
  },
  {
    title: "SIGNAL D'ÉCHO",
    draw(context, palette) {
      context.strokeStyle = palette.accent;
      context.lineWidth = 4;
      context.beginPath();
      for (let x = 0; x <= 448; x += 4) {
        const t = x / 448;
        const envelope = Math.sin(Math.PI * t);
        const y =
          150 +
          envelope *
            (34 * Math.sin(t * 38) + 18 * Math.sin(t * 91 + 1) + 8 * Math.sin(t * 173));
        if (x === 0) context.moveTo(32 + x, y);
        else context.lineTo(32 + x, y);
      }
      context.stroke();
      context.font = "500 26px system-ui, sans-serif";
      [
        ["Voix", "active"],
        ["Liaison", "2046"],
      ].forEach(([label, value], i) => {
        const y = 250 + i * 40;
        context.fillStyle = palette.accent;
        context.beginPath();
        context.arc(42, y - 9, 7, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = palette.text;
        context.globalAlpha = 0.85;
        context.fillText(label, 62, y);
        context.textAlign = "right";
        context.fillText(value, W - 32, y);
        context.textAlign = "left";
        context.globalAlpha = 1;
      });
    },
  },
];

function panelTexture(index: number, palette: Palette) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d")!;
  const { title, draw } = panels[index];
  frame(context, palette, title);
  context.save();
  draw(context, palette);
  context.restore();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Position, taille et orientation des écrans, autour du personnage (mètres). */
export const PANEL_LAYOUT = [
  { position: [-1.28, 1.52, 0.05], width: 0.74, turn: 0.38 },
  { position: [-1.12, 0.78, 0.4], width: 0.6, turn: 0.45 },
  { position: [1.28, 1.58, 0.0], width: 0.74, turn: -0.38 },
  { position: [1.12, 0.84, 0.4], width: 0.6, turn: -0.45 },
] as const;

export type Stage = ReturnType<typeof createStage>;

export function createStage(palette: Palette, uniforms: EchoUniforms, pixelRatio: number) {
  const colors = {
    uBg: { value: new Color(palette.bg) },
    uSurface: { value: new Color(palette.surface) },
  } satisfies Record<string, IUniform<Color>>;
  const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false };

  const rings = new ShaderMaterial({
    vertexShader: ringsVertex,
    fragmentShader: ringsFragment,
    uniforms,
    ...glowing,
  });
  const beam = new ShaderMaterial({
    vertexShader: beamVertex,
    fragmentShader: beamFragment,
    uniforms: { ...uniforms, uHeight: { value: BEAM.height } },
    side: DoubleSide,
    ...glowing,
  });
  const particles = new ShaderMaterial({
    vertexShader: particlesVertex,
    fragmentShader: particlesFragment,
    uniforms: { ...uniforms, uSize: { value: 16 * pixelRatio } },
    ...glowing,
  });
  const textures = PANEL_LAYOUT.map((_, i) => panelTexture(i, palette));
  const panelMaterials = textures.map(
    (texture, i) =>
      new ShaderMaterial({
        vertexShader: panelVertex,
        fragmentShader: panelFragment,
        uniforms: { ...uniforms, uMap: { value: texture }, uSeed: { value: i } },
        side: DoubleSide,
        ...glowing,
      }),
  );
  const floor = new ShaderMaterial({
    vertexShader: floorVertex,
    fragmentShader: floorFragment,
    uniforms: { ...uniforms, ...colors },
    toneMapped: false,
  });
  const wall = new ShaderMaterial({
    vertexShader: wallVertex,
    fragmentShader: wallFragment,
    uniforms: { ...uniforms, ...colors },
    side: BackSide,
    toneMapped: false,
  });

  // Particules : position au sol dans le faisceau, et départ (y) au hasard.
  const points = new Float32Array(PARTICLES * 3);
  const seeds = new Float32Array(PARTICLES);
  for (let i = 0; i < PARTICLES; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.25 + Math.sqrt(Math.random()) * 0.6;
    points.set([Math.cos(angle) * radius, Math.random(), Math.sin(angle) * radius], i * 3);
    seeds[i] = Math.random();
  }
  const dust = new BufferGeometry();
  dust.setAttribute("position", new Float32BufferAttribute(points, 3));
  dust.setAttribute("aSeed", new Float32BufferAttribute(seeds, 1));
  // Les points bougent dans le shader : la boîte englobante est fixe.
  dust.computeBoundingSphere();
  dust.boundingSphere!.radius = 3;

  const geometries = {
    platform: new CylinderGeometry(PLATFORM.radius, PLATFORM.radius + 0.04, PLATFORM.height, 96),
    rim: new TorusGeometry(PLATFORM.radius + 0.004, 0.006, 8, 160),
    baseRim: new TorusGeometry(PLATFORM.radius + 0.04, 0.004, 8, 160),
    rings: new CircleGeometry(0.93, 96),
    beam: new CylinderGeometry(0.8, 0.9, BEAM.height, 64, 1, true),
    dust,
    panels: PANEL_LAYOUT.map(({ width }) => new PlaneGeometry(width, width * (H / W))),
    floor: new CircleGeometry(7, 64),
    wall: new CylinderGeometry(6, 6, 4.6, 72, 1, true),
  };

  return {
    geometries,
    materials: { rings, beam, particles, panels: panelMaterials, floor, wall },
    textures,
  };
}

export function disposeStage(stage: Stage) {
  const { geometries, materials, textures } = stage;
  for (const value of Object.values(geometries)) {
    for (const geometry of Array.isArray(value) ? value : [value]) geometry.dispose();
  }
  for (const value of Object.values(materials)) {
    for (const material of Array.isArray(value) ? value : [value]) material.dispose();
  }
  textures.forEach((texture) => texture.dispose());
}
