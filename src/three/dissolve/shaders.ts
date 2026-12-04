// Shaders de la dissolution (F15 du cahier des charges).
//
// Un seul nombre pilote tout : `uDissolve`, calculé à partir de la lisibilité.
// Chaque point de l'objet a un « ordre de dissolution » entre 0 et 1 (bruit +
// distance au centre) : il disparaît quand cet ordre passe sous `uDissolve`.
// Les bords partent en premier, le cœur en dernier. La poussière utilise le
// même calcul : elle n'apparaît que là où la surface a disparu, et revient se
// poser au bon endroit quand l'objet est restauré.
//
// Positions dans l'espace de l'objet : les géométries sont « cuites » (leurs
// transformations sont appliquées aux sommets), donc `position` suffit.

/**
 * Bruit de valeur 3D + ordre de dissolution, partagé par les deux matériaux.
 * Réutilisé par le personnage d'Écho (F23) pour son grésillement.
 */
export const dissolveOrder = /* glsl */ `
uniform float uRadius;
uniform float uNoiseScale;

float hash3(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float valueNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amplitude * valueNoise(p);
    p *= 2.03;
    amplitude *= 0.5;
  }
  return value / 0.875;
}

// 0 : se dissout en premier (bords), 1 : en dernier (cœur).
float dissolveOrder(vec3 p) {
  float core = 1.0 - clamp(length(p) / uRadius, 0.0, 1.0);
  return clamp(mix(fbm(p * uNoiseScale), core, 0.45), 0.0, 1.0);
}
`;

export const surfaceVertexShader = /* glsl */ `
varying vec3 vObjectPosition;
varying vec3 vViewNormal;
varying vec3 vViewDirection;

void main() {
  vObjectPosition = position;
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  vViewNormal = normalize(normalMatrix * normal);
  vViewDirection = normalize(-viewPosition.xyz);
  gl_Position = projectionMatrix * viewPosition;
}
`;

/**
 * Ombrage en paliers, sans lumière réaliste, liseré sur les contours et
 * bordure lumineuse là où la matière se défait.
 */
export const surfaceFragmentShader = /* glsl */ `
${dissolveOrder}
uniform vec3 uColor;
uniform vec3 uRimColor;
uniform vec3 uEdgeColor;
uniform float uDissolve;
uniform float uEdgeWidth;

varying vec3 vObjectPosition;
varying vec3 vViewNormal;
varying vec3 vViewDirection;

void main() {
  float remaining = dissolveOrder(vObjectPosition) - uDissolve;
  if (remaining < 0.0) discard;

  vec3 normal = normalize(vViewNormal);
  if (!gl_FrontFacing) normal = -normal;

  float light = max(dot(normal, normalize(vec3(0.4, 0.7, 0.6))), 0.0);
  float shade = light > 0.66 ? 1.0 : (light > 0.25 ? 0.72 : 0.45);
  vec3 color = uColor * shade;

  float rim = pow(1.0 - max(dot(normal, normalize(vViewDirection)), 0.0), 3.0);
  color = mix(color, uRimColor, rim * 0.55);

  float edge = 1.0 - smoothstep(0.0, uEdgeWidth, remaining);
  color = mix(color, uEdgeColor, edge);

  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

/** Poussière : visible seulement là où la surface a disparu. */
export const dustVertexShader = /* glsl */ `
${dissolveOrder}
attribute vec3 aDirection;
attribute float aSeed;
uniform float uDissolve;
uniform float uSpread;
uniform float uSize;
uniform float uPixelRatio;
varying float vAlpha;

void main() {
  float gone = uDissolve - dissolveOrder(position);
  float drift = clamp(gone / 0.35, 0.0, 1.0);
  vec3 p = position + aDirection * drift * uSpread * (0.6 + aSeed);
  p.y += drift * drift * uSpread * 0.3 * aSeed;

  vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * viewPosition;
  gl_PointSize = uSize * uPixelRatio * (0.6 + aSeed) / -viewPosition.z;
  vAlpha = step(0.0, gone) * (1.0 - drift * 0.6);
}
`;

export const dustFragmentShader = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.0) discard;
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(uColor, vAlpha * smoothstep(0.5, 0.0, d));
  #include <colorspace_fragment>
}
`;

/**
 * Lisibilité (0–100) → seuil de dissolution. À 100 % rien n'est dissous, à 0 %
 * tout l'est (il ne reste que la poussière, qui garde la silhouette).
 */
export function dissolveFromLegibility(legibility: number): number {
  const l = Math.min(100, Math.max(0, legibility)) / 100;
  return (1 - l) * 1.1 - 0.05;
}
