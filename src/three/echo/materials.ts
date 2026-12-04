// Matériaux d'Écho (F23 du cahier des charges).
//
// Des matériaux physiques de three.js (éclairage réaliste, reflets), auxquels
// on ajoute quelques lignes de shader :
// - l'apparition : Écho se matérialise de bas en haut sur sa plateforme, avec
//   un bord lumineux ;
// - le grésillement de F15 (ordre de dissolution) : de petits morceaux
//   disparaissent puis reviennent, et des tranches se décalent au plus 2 fois
//   par seconde ;
// - selon la pièce (`uPart`) : le dessin du manteau (pan croisé, ouverture du
//   col, insigne en laiton), le liseré d'or du col montant, la couture des
//   manches et du pantalon, les mèches des cheveux ramenées vers le chignon ;
// - pour la tête : l'ouverture des yeux, la mâchoire qui s'ouvre, l'intérieur
//   sombre de la bouche.
//
// Tous les matériaux du corps partagent le même programme : une seule
// compilation de shader pour le manteau, le col roulé, les cheveux, les
// mains, les chaussures et la plateforme.
//
// Couleurs : les tokens du thème (app/globals.css), jamais de couleur en dur.
// Avec le cyanotype d'Archive 2046 : peau et cheveux couleur papier, manteau
// à l'encre, or pour le liseré, l'insigne et l'étincelle du bandeau.

import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  type IUniform,
  type Texture,
} from "three";
import { dissolveOrder } from "../dissolve/shaders";
import { COLLAR } from "./body";
import { HEAD } from "./head";

export type Palette = {
  accent: string;
  accent2: string;
  text: string;
  muted: string;
  surface: string;
  bg: string;
};

export type EchoUniforms = {
  uTime: IUniform<number>;
  uAppear: IUniform<number>;
  uGlitch: IUniform<number>;
  uMouth: IUniform<number>;
  uEnergy: IUniform<number>;
  /** Niveau de la voix, mot par mot (0 à 1). */
  uVoice: IUniform<number>;
  uRadius: IUniform<number>;
  uNoiseScale: IUniform<number>;
  uAccent: IUniform<Color>;
  uAccent2: IUniform<Color>;
  /** Le col roulé, sous le manteau. */
  uInner: IUniform<Color>;
};

/** Les pièces : chacune a son dessin dans le shader. */
export const PART = { plain: 0, coat: 1, seam: 2, hair: 3, stage: 4, collar: 5 } as const;

const vertexHeader = /* glsl */ `
uniform float uTime;
uniform float uMouth;
uniform float uGlitch;
uniform float uPart;
varying vec3 vRest;
varying vec3 vWorld;
${dissolveOrder}
#ifdef ECHO_HEAD
attribute float aJaw;
attribute float aMouthBand;
attribute float aUpperLip;
varying float vMouthBand;
mat3 echoRotateX(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
}
#endif
`;

const vertexNormal = /* glsl */ `
#include <beginnormal_vertex>
#ifdef ECHO_HEAD
objectNormal = echoRotateX(uMouth * JAW_ANGLE * aJaw) * objectNormal;
#endif
`;

const vertexPosition = /* glsl */ `
#include <begin_vertex>
vRest = position;
#ifdef ECHO_HEAD
vMouthBand = aMouthBand;
// La mâchoire tourne autour de sa charnière ; la lèvre du haut se soulève ;
// la fente entre les lèvres s'enfonce.
transformed = JAW_HINGE + echoRotateX(uMouth * JAW_ANGLE * aJaw) * (transformed - JAW_HINGE);
transformed.y += uMouth * 0.014 * aUpperLip;
transformed.z -= uMouth * 0.12 * aMouthBand;
#endif
if (abs(uPart - 4.0) > 0.5) {
  // Grésillement : des tranches horizontales de 7 cm se décalent (2 fois par
  // seconde au plus), d'environ 1 cm quelle que soit la taille de la pièce.
  float echoY = (modelMatrix * vec4(transformed, 1.0)).y;
  float echoTick = floor(uTime * 2.0);
  float echoSlice = floor(echoY * 14.0);
  float echoJump = step(0.82, hash3(vec3(echoSlice, echoTick, 3.0)));
  float echoShift = (hash3(vec3(echoSlice, echoTick, 9.0)) - 0.5) * 0.024 * uGlitch * echoJump;
  transformed.x += echoShift / length(modelMatrix[0].xyz);
}
`;

const vertexWorld = /* glsl */ `
#include <project_vertex>
vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

const fragmentHeader = /* glsl */ `
uniform float uTime;
uniform float uAppear;
uniform float uGlitch;
uniform float uMouth;
uniform float uEnergy;
uniform float uPart;
uniform vec3 uAccent;
uniform vec3 uInner;
varying vec3 vRest;
varying vec3 vWorld;
${dissolveOrder}
bool echoIs(float part) {
  return abs(uPart - part) < 0.5;
}
// Ligne fine et nette à toutes les distances : 1 là où d est proche de 0.
float echoLine(float d, float width) {
  float aa = fwidth(d) * 1.2 + 1e-5;
  return 1.0 - smoothstep(width, width + aa, abs(d));
}
#ifdef ECHO_HEAD
varying float vMouthBand;
// Ouverture de l'œil, en amande, coin extérieur un peu plus haut.
// Renvoie la marge à l'intérieur de l'ouverture (> 0 : dans l'œil), et la
// distance au-dessus du bord du haut (pour la ligne des cils).
vec2 echoEye(vec3 p) {
  float u = (abs(p.x) - EYE_X) / 0.105;
  if (abs(u) >= 1.0 || p.z < 0.0) return vec2(-1.0, 1.0);
  float k = 1.0 - u * u;
  float tilt = 0.01 * u;
  float top = EYE_Y + 0.006 + tilt + 0.046 * pow(k, 0.7);
  float bottom = EYE_Y - 0.004 + tilt - 0.03 * pow(k, 0.9);
  return vec2(min(top - p.y, p.y - bottom), p.y - top);
}
#endif
`;

const fragmentCut = /* glsl */ `
#include <clipping_planes_fragment>
float echoEdge = 0.0;
if (!echoIs(4.0)) {
  // Apparition : Écho se matérialise de bas en haut (des pieds à 2 m).
  float echoLimit = mix(-0.1, 2.0, uAppear);
  if (vWorld.y > echoLimit) discard;
  echoEdge = (1.0 - smoothstep(0.0, 0.03, echoLimit - vWorld.y)) * step(uAppear, 0.999);
  // Grésillement : de petits morceaux épars disparaissent puis reviennent, en
  // douceur. Une bande étroite parcourt les valeurs de l'ordre de dissolution
  // (F15) ; elle s'élargit quand le souvenir est moins lisible (12 % de la
  // surface au plus).
  float echoPhase = fract(dissolveOrder(vWorld * 5.0) * 5.0 + uTime * 0.25);
  float echoWidth = 0.12 * uGlitch;
  if (echoPhase < echoWidth) discard;
  echoEdge = max(echoEdge, (1.0 - smoothstep(0.0, 0.03, echoPhase - echoWidth)) * step(0.001, uGlitch));
}
#ifdef ECHO_HEAD
// Les yeux : la peau est ouverte, on voit le globe derrière.
vec2 echoLid = echoEye(vRest);
if (echoLid.x > 0.0) discard;
#endif
`;

const fragmentColor = /* glsl */ `
#include <color_fragment>
float echoGlow = 0.0;   // liseré d'or, qui s'allume quand Écho parle
float echoMatte = 0.0;  // col roulé : tissu mat, sans vernis
float echoSmooth = 0.0; // insigne et liseré : polis
float echoMetal = 0.0;  // insigne en laiton
if (echoIs(1.0)) {
  // Le manteau, dessiné sur le torse (mètres, devant vers +z).
  vec3 p = vRest;
  float ax = abs(p.x);
  float aa = fwidth(p.x) + 1e-5;
  float front = smoothstep(0.0, 0.05, p.z);
  vec3 cloth = diffuseColor.rgb;
  // Ouverture du col : un petit V où l'on voit le col roulé.
  float vHalf = 0.03 * clamp((p.y - 1.47) / 0.07, 0.0, 1.0);
  float inV = front * step(1.47, p.y) * (1.0 - smoothstep(vHalf - aa, vHalf + aa, ax));
  diffuseColor.rgb = mix(cloth, uInner, inV);
  echoMatte = inV;
  // Pan croisé : son bord descend en biais du col (côté droit d'Écho, x < 0)
  // vers sa hanche gauche, puis tout droit jusqu'à l'ourlet. Il fait une
  // couture et une ombre sur le pan de dessous.
  float edgeX = mix(0.1, -0.02, clamp((p.y - 1.22) / 0.27, 0.0, 1.0));
  float dEdge = p.x - edgeX;
  float panel = front * step(p.y, 1.49) * (1.0 - inV);
  float seam = echoLine(dEdge, 0.0012) * panel;
  float shadow = panel * smoothstep(0.0, 0.004, dEdge) * (1.0 - smoothstep(0.004, 0.035, dEdge));
  diffuseColor.rgb *= 1.0 - 0.4 * shadow - 0.55 * seam;
  // Insigne rond en laiton sur la poitrine gauche, au pictogramme du musée :
  // fronton, trois colonnes, socle.
  vec2 b = vec2(p.x - 0.112, p.y - 1.345);
  float rb = length(b);
  float disc = (1.0 - smoothstep(0.019 - aa, 0.019 + aa, rb)) * front;
  float rim = echoLine(rb - 0.0163, 0.0009);
  float roof = step(0.003, b.y) * step(b.y, 0.0105) * step(abs(b.x), 0.0105 - (b.y - 0.003) * 1.3);
  float columns = step(-0.0075, b.y) * step(b.y, 0.0025)
    * max(step(abs(abs(b.x) - 0.0058), 0.0012), step(abs(b.x), 0.0012));
  float base = step(-0.0105, b.y) * step(b.y, -0.0075) * step(abs(b.x), 0.0105);
  float icon = clamp(roof + columns + base, 0.0, 1.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, uAccent * 0.85, disc);
  diffuseColor.rgb = mix(diffuseColor.rgb, uAccent * 0.4, max(rim, icon) * disc);
  echoSmooth = disc;
  echoMetal = disc;
  echoGlow = 0.12 * disc;
} else if (echoIs(5.0)) {
  // Col montant : liseré d'or le long du bord du haut et des deux bords de
  // l'ouverture, devant (le cylindre du col commence à l'avant, +z).
  vec3 p = vRest;
  float radius = length(p.xz);
  float sideDist = (abs(atan(p.x, p.z)) - COLLAR_GAP) * radius;
  float topDist = COLLAR_HALF - p.y;
  float piping = max(echoLine(sideDist - 0.0024, 0.0022), echoLine(topDist - 0.0024, 0.0022));
  diffuseColor.rgb = mix(diffuseColor.rgb, uAccent * 0.9, piping);
  echoSmooth = piping;
  echoGlow = 0.45 * piping;
} else if (echoIs(2.0)) {
  // Couture discrète sur le côté extérieur des manches et du pantalon.
  echoGlow = 0.12 * echoLine(vRest.z, 0.0012) * step(0.0, vRest.x);
} else if (echoIs(3.0)) {
  // Mèches ramenées vers le chignon : des lignes qui partent de la limite
  // des cheveux et convergent vers lui. Elles s'effacent quand elles
  // deviennent trop fines pour l'écran.
  vec3 axis = normalize(vec3(0.0, 0.8, -0.6));
  vec3 q = vRest - axis * dot(vRest, axis);
  float a = atan(q.x, dot(q, vec3(0.0, -0.6, -0.8)));
  float f = a * 45.0 + 3.0 * sin(vRest.y * 4.0 + a * 5.0);
  float fine = 1.0 - smoothstep(0.5, 1.4, fwidth(f));
  float strands = 0.5 + 0.5 * sin(f + 2.0 * sin(a * 9.0 + vRest.y * 3.0));
  float clumps = 0.5 + 0.5 * sin(a * 7.0 + vRest.y * 4.0 + 1.7);
  diffuseColor.rgb *= 0.6 + 0.2 * fine * strands + 0.28 * clumps;
}
#ifdef ECHO_HEAD
// L'intérieur de la bouche, visible seulement bouche ouverte.
float echoInside = smoothstep(0.02, 0.25, uMouth) * smoothstep(0.1, 0.55, vMouthBand);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01, 0.012, 0.02), echoInside);
// Ligne des cils au bord de la paupière du haut, plus légère en bas.
float echoLash = echoLid.x > -0.02
  ? max(1.0 - smoothstep(0.0, 0.016, echoLid.y), 0.55 * (1.0 - smoothstep(0.0, 0.006, -echoLid.x)))
  : 0.0;
diffuseColor.rgb *= 1.0 - 0.85 * echoLash;
#endif
`;

const fragmentRoughness = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.85, echoMatte);
roughnessFactor *= 1.0 - 0.55 * echoSmooth;
`;

const fragmentMetalness = /* glsl */ `
#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.85, echoMetal);
`;

const fragmentClearcoat = /* glsl */ `
#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= 1.0 - echoMatte;
#endif
`;

const fragmentEmissive = /* glsl */ `
#include <emissivemap_fragment>
// Le liseré d'or s'allume quand elle parle ; une onde lente le parcourt vers
// le haut (moins d'une fois par seconde).
float echoPulse = 0.75 + 0.25 * sin(vWorld.y * 14.0 - uTime * 3.0);
totalEmissiveRadiance += uAccent * echoGlow * (0.55 + 1.0 * uEnergy * echoPulse);
totalEmissiveRadiance += uAccent * echoEdge * 2.5;
`;

function inject(source: string, chunk: string, replacement: string): string {
  if (!source.includes(chunk)) throw new Error(`Écho : ${chunk} introuvable dans le shader`);
  return source.replace(chunk, replacement);
}

/** Ajoute l'apparition, le grésillement et le dessin de la pièce. */
function patch(
  material: MeshPhysicalMaterial,
  uniforms: EchoUniforms,
  part: number,
  head = false,
): MeshPhysicalMaterial {
  material.defines = {
    ...material.defines,
    COLLAR_GAP: COLLAR.gap.toFixed(4),
    COLLAR_HALF: (COLLAR.height / 2).toFixed(4),
  };
  if (head) {
    material.defines = {
      ...material.defines,
      ECHO_HEAD: "",
      JAW_ANGLE: HEAD.jawAngle.toFixed(3),
      JAW_HINGE: `vec3(${HEAD.jawHinge.map((v) => v.toFixed(3)).join(", ")})`,
      EYE_X: HEAD.eyeX.toFixed(3),
      EYE_Y: HEAD.eyeY.toFixed(3),
    };
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uPart: { value: part } });
    let vertex = inject(shader.vertexShader, "#include <common>", `#include <common>\n${vertexHeader}`);
    vertex = inject(vertex, "#include <beginnormal_vertex>", vertexNormal);
    vertex = inject(vertex, "#include <begin_vertex>", vertexPosition);
    vertex = inject(vertex, "#include <project_vertex>", vertexWorld);
    let fragment = inject(shader.fragmentShader, "#include <common>", `#include <common>\n${fragmentHeader}`);
    fragment = inject(fragment, "#include <clipping_planes_fragment>", fragmentCut);
    fragment = inject(fragment, "#include <color_fragment>", fragmentColor);
    fragment = inject(fragment, "#include <roughnessmap_fragment>", fragmentRoughness);
    fragment = inject(fragment, "#include <metalnessmap_fragment>", fragmentMetalness);
    fragment = inject(fragment, "#include <lights_physical_fragment>", fragmentClearcoat);
    fragment = inject(fragment, "#include <emissivemap_fragment>", fragmentEmissive);
    shader.vertexShader = vertex;
    shader.fragmentShader = fragment;
  };
  material.customProgramCacheKey = () => (head ? "echo-head" : "echo-body");
  return material;
}

/**
 * Textures de l'œil, enroulées sur le globe (le haut de l'image est l'avant
 * de l'œil) : blanc de l'œil, iris bleu clair cerclé de lavis, avec des
 * fibres, pupille, et une légère lueur de l'iris.
 */
function eyeTextures(palette: Palette) {
  const width = 256;
  const height = 128;
  const make = () => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    return { canvas, context, image: context.createImageData(width, height) };
  };
  const color = make();
  const glow = make();

  // Blanc de l'œil un peu voilé : de loin, des yeux trop blancs font androïde.
  const sclera = new Color(palette.muted).lerp(new Color(palette.surface), 0.55);
  const inner = new Color(palette.muted);
  const outer = new Color(palette.accent2);
  const pupil = new Color(palette.bg).multiplyScalar(0.4);
  const pixel = new Color();
  // Couleurs calculées en linéaire, écrites en sRGB (l'espace de la texture).
  const rgb = { r: 0, g: 0, b: 0 };
  const glowRgb = outer.getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);

  for (let y = 0; y < height; y++) {
    const a = (y + 0.5) / height; // 0 à l'avant de l'œil, 1 à l'arrière
    for (let x = 0; x < width; x++) {
      const u = x / width;
      let lit = 0;
      if (a < 0.07) {
        pixel.copy(pupil);
      } else if (a < 0.24) {
        const k = (a - 0.07) / (0.24 - 0.07);
        const fibers =
          0.7 + 0.3 * (0.5 + 0.5 * Math.sin(u * Math.PI * 96 + 2 * Math.sin(u * Math.PI * 14)));
        const limbus = 1 - 0.8 * smoothRange(0.18, 0.24, a);
        pixel.copy(inner).lerp(outer, k).multiplyScalar(fibers * limbus);
        lit = fibers * limbus;
      } else {
        // Blanc de l'œil, un peu ombré près de l'iris.
        pixel.copy(sclera).multiplyScalar(0.8 + 0.2 * smoothRange(0.24, 0.36, a));
      }
      const i = (y * width + x) * 4;
      pixel.getRGB(rgb, SRGBColorSpace);
      color.image.data.set([rgb.r * 255, rgb.g * 255, rgb.b * 255, 255], i);
      const g = a >= 0.07 && a < 0.24 ? lit : 0;
      glow.image.data.set([glowRgb.r * 255 * g, glowRgb.g * 255 * g, glowRgb.b * 255 * g, 255], i);
    }
  }

  const finish = ({ canvas, context, image }: ReturnType<typeof make>) => {
    context.putImageData(image, 0, 0);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  return { map: finish(color), emissiveMap: finish(glow) };
}

function smoothRange(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export type EchoMaterials = ReturnType<typeof createMaterials>;

/**
 * `environment` : les reflets (une pièce virtuelle). On le donne à chaque
 * matériau, pour que son intensité (envMapIntensity) soit respectée.
 */
export function createMaterials(palette: Palette, environment: Texture) {
  const accent = new Color(palette.accent);
  const accent2 = new Color(palette.accent2);
  const text = new Color(palette.text);
  const muted = new Color(palette.muted);
  const surface = new Color(palette.surface);
  const bg = new Color(palette.bg);

  const uniforms: EchoUniforms = {
    uTime: { value: 0 },
    uAppear: { value: 0 },
    uGlitch: { value: 0 },
    uMouth: { value: 0 },
    uEnergy: { value: 0 },
    uVoice: { value: 0 },
    uRadius: { value: 1.1 },
    uNoiseScale: { value: 1.8 },
    uAccent: { value: accent.clone() },
    uAccent2: { value: accent2.clone() },
    uInner: { value: bg.clone().lerp(surface, 0.2).multiplyScalar(0.7) },
  };

  // Tous les matériaux du corps ont les mêmes options (vernis, reflet
  // velouté, reflets de la pièce) : three.js les compile une seule fois.
  const physical = (
    part: number,
    settings: ConstructorParameters<typeof MeshPhysicalMaterial>[0],
  ) =>
    patch(
      new MeshPhysicalMaterial({
        clearcoat: 0.05,
        clearcoatRoughness: 0.4,
        sheen: 0.05,
        sheenRoughness: 0.5,
        sheenColor: accent2.clone(),
        envMap: environment,
        envMapIntensity: 0.35,
        ...settings,
      }),
      uniforms,
      part,
    );

  // Peau couleur papier d'archive, comme le portrait au cyanotype, un peu
  // plus sombre que les cheveux.
  const skinSettings = {
    color: muted.clone().lerp(surface, 0.12),
    roughness: 0.55,
    clearcoat: 0.12,
    clearcoatRoughness: 0.35,
    sheen: 0.15,
    envMapIntensity: 0.25,
  };
  const head = patch(
    new MeshPhysicalMaterial({
      ...skinSettings,
      sheenRoughness: 0.5,
      sheenColor: text.clone(),
      envMap: environment,
      vertexColors: true,
    }),
    uniforms,
    PART.plain,
    true,
  );
  const skin = physical(PART.plain, { ...skinSettings, sheenColor: text.clone() });

  // Manteau d'archiviste : un drap épais, mat, à peine velouté.
  const coatSettings = {
    color: bg.clone().lerp(surface, 0.5),
    roughness: 0.78,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    sheen: 0.4,
    sheenRoughness: 0.45,
    sheenColor: accent2.clone(),
    envMapIntensity: 0.4,
  };
  const coat = physical(PART.coat, coatSettings);
  const suit = physical(PART.seam, coatSettings);
  const collar = physical(PART.collar, { ...coatSettings, side: DoubleSide });
  const inner = physical(PART.plain, {
    color: uniforms.uInner.value.clone(),
    roughness: 0.85,
    envMapIntensity: 0.15,
  });
  // Cheveux blonds, couleur papier comme dans le portrait, un rien dorés.
  const hair = physical(PART.hair, {
    color: text.clone().lerp(accent, 0.08),
    roughness: 0.45,
    clearcoat: 0.3,
    clearcoatRoughness: 0.35,
    sheen: 0.6,
    sheenRoughness: 0.3,
    sheenColor: text.clone(),
    envMapIntensity: 0.45,
  });
  // Bandeau de données : métal clair et poli.
  const band = physical(PART.plain, {
    color: muted.clone(),
    roughness: 0.25,
    metalness: 0.8,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    envMapIntensity: 0.9,
  });
  const shoes = physical(PART.plain, {
    color: bg.clone().multiplyScalar(0.6),
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.8,
  });
  // Plateforme : métal sombre et poli.
  const platform = physical(PART.stage, {
    color: bg.clone().lerp(surface, 0.25),
    roughness: 0.28,
    metalness: 0.6,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.6,
  });

  const textures = eyeTextures(palette);
  const eye = patch(
    new MeshPhysicalMaterial({
      map: textures.map,
      emissiveMap: textures.emissiveMap,
      emissive: new Color(1, 1, 1),
      emissiveIntensity: 0.15,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMap: environment,
      envMapIntensity: 0.8,
    }),
    uniforms,
    PART.plain,
  );

  // Liserés de la plateforme, et l'étincelle dorée du bandeau.
  const glow = new MeshBasicMaterial({ color: accent.clone(), toneMapped: false });
  const glow2 = new MeshBasicMaterial({ color: accent2.clone(), toneMapped: false });
  // Fond d'orbite : ombre autour du globe.
  const socket = new MeshBasicMaterial({ color: bg.clone().multiplyScalar(0.5) });

  return {
    uniforms,
    head,
    skin,
    eye,
    coat,
    suit,
    collar,
    inner,
    hair,
    band,
    shoes,
    platform,
    glow,
    glow2,
    socket,
    textures: [textures.map, textures.emissiveMap],
  };
}

export function disposeMaterials(kit: EchoMaterials) {
  for (const value of Object.values(kit)) {
    if (value instanceof MeshPhysicalMaterial || value instanceof MeshBasicMaterial) {
      value.dispose();
    }
  }
  kit.textures.forEach((texture) => texture.dispose());
}
