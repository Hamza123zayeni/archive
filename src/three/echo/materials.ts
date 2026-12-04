// Matériaux d'Écho (F23 du cahier des charges).
//
// Des matériaux physiques de three.js (éclairage réaliste, reflets), auxquels
// on ajoute quelques lignes de shader :
// - l'apparition : Écho se matérialise de bas en haut sur sa plateforme, avec
//   un bord lumineux ;
// - le grésillement de F15 (ordre de dissolution) : de petits morceaux
//   disparaissent puis reviennent, et des tranches se décalent au plus 2 fois
//   par seconde ;
// - selon la pièce (`uPart`) : le dessin de la veste (chemise, cravate,
//   revers, liserés lumineux), la couture lumineuse des manches et du
//   pantalon, les mèches des cheveux ;
// - pour la tête : l'ouverture des yeux, la mâchoire qui s'ouvre, l'intérieur
//   sombre de la bouche.
//
// Tous les matériaux du corps partagent le même programme : une seule
// compilation de shader pour le costume, la chemise, les cheveux, les mains,
// les chaussures et la plateforme.
//
// Couleurs : les tokens du thème (app/globals.css), jamais de couleur en dur.

import {
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  type IUniform,
  type Texture,
} from "three";
import { dissolveOrder } from "../dissolve/shaders";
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
  uShirt: IUniform<Color>;
  uTie: IUniform<Color>;
};

/** Les pièces : chacune a son dessin dans le shader. */
export const PART = { plain: 0, jacket: 1, seam: 2, hair: 3, stage: 4 } as const;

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
uniform vec3 uShirt;
uniform vec3 uTie;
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
float echoGlow = 0.0;   // liserés lumineux
float echoMatte = 0.0;  // chemise : tissu mat, sans vernis
float echoSmooth = 0.0; // revers et cravate : satinés
if (echoIs(1.0)) {
  // La veste, dessinée sur le torse (mètres, devant vers +z).
  vec3 p = vRest;
  float ax = abs(p.x);
  float aa = fwidth(ax) + 1e-5;
  float front = smoothstep(0.0, 0.05, p.z);
  // Encolure en V, du bouton (1,12 m) jusqu'au col.
  float vHalf = 0.074 * clamp((p.y - 1.12) / 0.34, 0.0, 1.0);
  float inV = front * step(1.12, p.y) * (1.0 - smoothstep(vHalf - aa, vHalf + aa, ax));
  // Sous le bouton, les pans de la veste s'écartent en arrondi.
  float cut = 0.075 * pow(smoothstep(1.12, 0.84, p.y), 1.3);
  float inCut = front * step(p.y, 1.12) * (1.0 - smoothstep(cut - aa, cut + aa, ax));
  // Chemise au-dessus de la ceinture, pantalon en dessous.
  float shirt = max(inV, inCut * step(0.95, p.y));
  float trousers = inCut * step(p.y, 0.95);
  // Cravate : le nœud, puis la lame qui s'élargit, pointe vers 0,97 m.
  float tieHalf = p.y > 1.44 ? 0.02 - 0.25 * (p.y - 1.44) : 0.014 + 0.035 * (1.44 - p.y);
  float tie = shirt * (1.0 - smoothstep(tieHalf - aa, tieHalf + aa, ax))
    * smoothstep(0.965, 0.975, p.y - 0.5 * ax);
  // Revers : une bande de chaque côté du V, plus large en haut.
  float lapW = 0.045 * smoothstep(1.1, 1.42, p.y);
  float lapel = front * step(1.1, p.y) * (1.0 - inV)
    * (1.0 - smoothstep(vHalf + lapW - aa, vHalf + lapW + aa, ax));
  vec3 cloth = diffuseColor.rgb;
  diffuseColor.rgb = mix(cloth, cloth * 0.6, lapel);
  diffuseColor.rgb = mix(diffuseColor.rgb, cloth * 0.9, trousers);
  diffuseColor.rgb = mix(diffuseColor.rgb, uShirt, shirt);
  diffuseColor.rgb = mix(diffuseColor.rgb, uTie, tie);
  // Le nœud de cravate est un peu plus sombre en bas (il fait un pli).
  diffuseColor.rgb *= 1.0 - 0.3 * tie * smoothstep(1.47, 1.44, p.y) * step(1.43, p.y);
  // Bouton.
  float button = (1.0 - smoothstep(0.0065, 0.0065 + aa, length(vec2(p.x, p.y - 1.1)))) * front;
  diffuseColor.rgb = mix(diffuseColor.rgb, cloth * 0.25, button);
  echoMatte = shirt * (1.0 - tie);
  echoSmooth = max(lapel, tie);
  // Pochette blanche, pliée en deux pointes, au-dessus de la poche de poitrine.
  float peak = 1.3 + 0.016 - 0.6 * abs(abs(p.x - 0.115) - 0.01);
  float square = front * step(0.095, p.x) * step(p.x, 0.135)
    * step(1.3, p.y) * (1.0 - smoothstep(peak - aa, peak + aa, p.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, uShirt, square);
  echoMatte = max(echoMatte, square);
  // Liserés, discrets : bord des revers (le plus visible), puis des pans,
  // ourlet, poches.
  float edgeX = p.y >= 1.12 ? vHalf + lapW : cut;
  float edge = echoLine(ax - edgeX, 0.0013) * front * step(p.y, 1.47);
  float lapelEdge = edge * step(1.12, p.y);
  float lowerEdge = edge * step(p.y, 1.12);
  float hem = echoLine(p.y - 0.848, 0.0013);
  float pocket = echoLine(p.y - 0.95, 0.001) * step(0.065, ax) * step(ax, 0.15) * front;
  float breast = echoLine(p.y - 1.3, 0.001) * step(0.085, p.x) * step(p.x, 0.145) * front;
  echoGlow = max(max(lapelEdge, 0.55 * max(lowerEdge, hem)), 0.3 * max(pocket, breast));
  // Insigne lumineux sur le revers gauche : le signe d'Écho.
  float pin = length(vec2(p.x - 0.074, p.y - 1.37));
  echoGlow = max(echoGlow, 2.0 * (1.0 - smoothstep(0.0045, 0.0045 + aa, pin)) * front);
} else if (echoIs(2.0)) {
  // Couture lumineuse sur le côté extérieur des manches et du pantalon.
  echoGlow = 0.35 * echoLine(vRest.z, 0.0012) * step(0.0, vRest.x);
} else if (echoIs(3.0)) {
  // Mèches coiffées en arrière : des lignes qui partent du front vers la
  // nuque. Elles s'effacent quand elles deviennent trop fines pour l'écran.
  float a = atan(vRest.x, vRest.y + 0.4);
  float f = a * 70.0;
  float fine = 1.0 - smoothstep(0.5, 1.4, fwidth(f));
  float strands = 0.5 + 0.5 * sin(f + 2.0 * sin(a * 11.0));
  float clumps = 0.5 + 0.5 * sin(a * 16.0 + 1.7);
  diffuseColor.rgb *= 0.8 + 0.16 * fine * strands + 0.1 * clumps;
}
#ifdef ECHO_HEAD
// L'intérieur de la bouche, visible seulement bouche ouverte.
float echoInside = smoothstep(0.02, 0.25, uMouth) * smoothstep(0.1, 0.55, vMouthBand);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.01, 0.012, 0.02), echoInside);
// Ligne des cils au bord de la paupière du haut, plus légère en bas.
float echoLash = echoLid.x > -0.02
  ? max(1.0 - smoothstep(0.0, 0.008, echoLid.y), 0.5 * (1.0 - smoothstep(0.0, 0.005, -echoLid.x)))
  : 0.0;
diffuseColor.rgb *= 1.0 - 0.8 * echoLash;
#endif
`;

const fragmentRoughness = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.65, echoMatte);
roughnessFactor *= 1.0 - 0.45 * echoSmooth;
`;

const fragmentClearcoat = /* glsl */ `
#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= 1.0 - echoMatte;
#endif
`;

const fragmentEmissive = /* glsl */ `
#include <emissivemap_fragment>
#ifdef ECHO_HEAD
// Une lueur à peine visible au fond de la bouche quand il parle.
totalEmissiveRadiance += uAccent * 0.05 * uEnergy * echoInside;
#endif
// Les liserés s'allument quand il parle ; une onde lente les parcourt vers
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
 * de l'œil) : blanc de l'œil, iris du violet au cyan avec des fibres, pupille,
 * et une légère lueur de l'iris.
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
  const sclera = new Color(palette.muted).lerp(new Color(palette.surface), 0.25);
  const inner = new Color(palette.accent2);
  const outer = new Color(palette.accent);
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
      if (a < 0.06) {
        pixel.copy(pupil);
      } else if (a < 0.2) {
        const k = (a - 0.06) / (0.2 - 0.06);
        const fibers =
          0.7 + 0.3 * (0.5 + 0.5 * Math.sin(u * Math.PI * 96 + 2 * Math.sin(u * Math.PI * 14)));
        const limbus = 1 - 0.75 * smoothRange(0.15, 0.2, a);
        pixel.copy(inner).lerp(outer, k).multiplyScalar(fibers * limbus);
        lit = fibers * limbus;
      } else {
        // Blanc de l'œil, un peu ombré près de l'iris.
        pixel.copy(sclera).multiplyScalar(0.82 + 0.18 * smoothRange(0.2, 0.32, a));
      }
      const i = (y * width + x) * 4;
      pixel.getRGB(rgb, SRGBColorSpace);
      color.image.data.set([rgb.r * 255, rgb.g * 255, rgb.b * 255, 255], i);
      const g = a >= 0.06 && a < 0.2 ? lit : 0;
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
    uShirt: { value: text.clone().lerp(muted, 0.12) },
    uTie: { value: bg.clone().lerp(accent2, 0.16) },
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
        sheenColor: accent.clone(),
        envMap: environment,
        envMapIntensity: 0.35,
        ...settings,
      }),
      uniforms,
      part,
    );

  // Peau froide (une IA, un peu hologramme), nacrée de cyan au bord, plus
  // sombre que les cheveux argentés.
  const skinSettings = {
    color: muted.clone().lerp(text, 0.2),
    roughness: 0.55,
    clearcoat: 0.15,
    clearcoatRoughness: 0.35,
    sheen: 0.12,
    envMapIntensity: 0.25,
  };
  const head = patch(
    new MeshPhysicalMaterial({
      ...skinSettings,
      sheenRoughness: 0.5,
      sheenColor: accent.clone(),
      envMap: environment,
      vertexColors: true,
    }),
    uniforms,
    PART.plain,
    true,
  );
  const skin = physical(PART.plain, skinSettings);

  // Costume sombre et brillant : un tissu vernis qui reflète la pièce.
  const suitSettings = {
    color: bg.clone().lerp(surface, 0.45),
    roughness: 0.5,
    metalness: 0.1,
    clearcoat: 0.45,
    clearcoatRoughness: 0.3,
    sheen: 0.25,
    sheenRoughness: 0.4,
    sheenColor: accent2.clone(),
    envMapIntensity: 0.55,
  };
  const jacket = physical(PART.jacket, suitSettings);
  const suit = physical(PART.seam, suitSettings);
  const shirt = physical(PART.plain, {
    color: uniforms.uShirt.value.clone(),
    roughness: 0.65,
    envMapIntensity: 0.2,
  });
  // Cheveux argentés, brillants.
  const hair = physical(PART.hair, {
    color: text.clone(),
    roughness: 0.38,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
    sheen: 0.6,
    sheenRoughness: 0.3,
    sheenColor: text.clone(),
    envMapIntensity: 0.5,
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
      emissiveIntensity: 0.25,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMap: environment,
      envMapIntensity: 0.8,
    }),
    uniforms,
    PART.plain,
  );

  // Liserés de la plateforme.
  const glow = new MeshBasicMaterial({ color: accent.clone(), toneMapped: false });
  const glow2 = new MeshBasicMaterial({ color: accent2.clone(), toneMapped: false });
  // Fond d'orbite : ombre autour du globe.
  const socket = new MeshBasicMaterial({ color: bg.clone().multiplyScalar(0.5) });

  return {
    uniforms,
    head,
    skin,
    eye,
    jacket,
    suit,
    shirt,
    hair,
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
