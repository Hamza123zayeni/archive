// Géométries des objets 3D, construites en code (pas de fichier à télécharger).
// Chargé seulement à l'ouverture de la vue 3D (voir ../ExhibitCanvas.tsx).
//
// Chaque objet est une liste de pièces. Les transformations de chaque pièce
// sont appliquées directement à ses sommets (« géométrie cuite ») : la
// dissolution et la poussière travaillent ainsi dans un seul repère, celui de
// l'objet, centré sur l'origine.

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Mesh,
  Quaternion,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

/** Couleur d'une pièce : un token du thème, ou la couleur du domaine (salle). */
export type ColorRole = "domain" | "accent" | "accent2" | "text" | "muted";

export type ObjectPart = {
  geometry: BufferGeometry;
  color: ColorRole;
  /** Nombre de grains de poussière tirés sur cette pièce. */
  dust: number;
};

export type BuiltObject = {
  parts: ObjectPart[];
  dust: BufferGeometry;
  /** Rayon de la sphère qui contient l'objet (cadrage et dissolution). */
  radius: number;
};

const ONE = new Vector3(1, 1, 1);

function bake(
  geometry: BufferGeometry,
  position: Vector3,
  rotation = new Euler(),
): BufferGeometry {
  const quaternion = new Quaternion().setFromEuler(rotation);
  return geometry.applyMatrix4(new Matrix4().compose(position, quaternion, ONE));
}

/** Poutre cylindrique entre deux points. */
function beam(from: Vector3, to: Vector3, radius: number): BufferGeometry {
  const direction = new Vector3().subVectors(to, from);
  const geometry = new CylinderGeometry(radius, radius, direction.length(), 6);
  const quaternion = new Quaternion().setFromUnitVectors(
    new Vector3(0, 1, 0),
    direction.normalize(),
  );
  const middle = new Vector3().addVectors(from, to).multiplyScalar(0.5);
  return geometry.applyMatrix4(new Matrix4().compose(middle, quaternion, ONE));
}

/**
 * Télescope James Webb, simplifié : 18 miroirs hexagonaux (anneaux 1 et 2
 * d'une grille hexagonale, centre vide), miroir secondaire tenu par trois
 * bras, tour, pare-soleil à cinq couches et module de service.
 */
function jamesWebb(): ObjectPart[] {
  const parts: ObjectPart[] = [];
  const size = 0.62; // pas de la grille hexagonale

  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      if (ring === 0 || ring > 2) continue;
      const x = size * Math.sqrt(3) * (q + r / 2);
      const y = size * 1.5 * r;
      const z = 0.035 * (x * x + y * y); // miroir légèrement concave
      const segment = new CylinderGeometry(size * 0.95, size * 0.95, 0.08, 6);
      parts.push({
        geometry: bake(segment, new Vector3(x, y, z), new Euler(Math.PI / 2, 0, 0)),
        color: "domain",
        dust: 150,
      });
    }
  }

  const secondary = new Vector3(0, 0, 2.6);
  parts.push({
    geometry: bake(
      new CylinderGeometry(0.3, 0.3, 0.06, 20),
      secondary,
      new Euler(Math.PI / 2, 0, 0),
    ),
    color: "domain",
    dust: 60,
  });

  for (const foot of [
    new Vector3(0, 2.5, 0.2),
    new Vector3(-2.2, -1.25, 0.2),
    new Vector3(2.2, -1.25, 0.2),
  ]) {
    parts.push({ geometry: beam(foot, secondary, 0.035), color: "muted", dust: 40 });
  }

  parts.push({
    geometry: bake(new BoxGeometry(0.35, 1.25, 0.35), new Vector3(0, -3.05, -0.4)),
    color: "muted",
    dust: 40,
  });

  // Pare-soleil : hexagone allongé, couché à plat sous le miroir.
  const outline = new Shape();
  outline.moveTo(-4.6, 0);
  outline.lineTo(-2.2, 2.9);
  outline.lineTo(2.2, 2.9);
  outline.lineTo(4.6, 0);
  outline.lineTo(2.2, -2.9);
  outline.lineTo(-2.2, -2.9);
  outline.closePath();
  for (let layer = 0; layer < 5; layer++) {
    const sheet = new ShapeGeometry(outline);
    const scale = 1 - layer * 0.04;
    sheet.scale(scale, scale, 1);
    parts.push({
      geometry: bake(
        sheet,
        new Vector3(0, -3.7 - layer * 0.16, -0.3),
        new Euler(-Math.PI / 2, 0, 0),
      ),
      color: "accent2",
      dust: 220,
    });
  }

  parts.push({
    geometry: bake(new BoxGeometry(1.5, 0.6, 1.5), new Vector3(0, -4.75, -0.3)),
    color: "muted",
    dust: 80,
  });

  return parts;
}

const builders: Record<string, () => ObjectPart[]> = {
  "james-webb": jamesWebb,
};

/** Générateur pseudo-aléatoire à graine : la poussière est la même à chaque visite. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type SeedableSampler = MeshSurfaceSampler & {
  setRandomGenerator: (random: () => number) => MeshSurfaceSampler;
};

/** Grains tirés sur la surface des pièces, avec une direction de fuite. */
function buildDust(parts: ObjectPart[]): BufferGeometry {
  const random = seeded(2046);
  const total = parts.reduce((sum, part) => sum + part.dust, 0);
  const positions = new Float32Array(total * 3);
  const directions = new Float32Array(total * 3);
  const seeds = new Float32Array(total);
  const point = new Vector3();
  const direction = new Vector3();

  let index = 0;
  for (const part of parts) {
    // setRandomGenerator existe dans three 0.187, mais pas dans @types/three.
    const sampler = new MeshSurfaceSampler(new Mesh(part.geometry)) as SeedableSampler;
    sampler.setRandomGenerator(random);
    sampler.build();
    for (let i = 0; i < part.dust; i++) {
      sampler.sample(point);
      // Vers l'extérieur, avec un peu de désordre.
      direction
        .copy(point)
        .normalize()
        .add(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5))
        .normalize();
      point.toArray(positions, index * 3);
      direction.toArray(directions, index * 3);
      seeds[index] = random();
      index++;
    }
  }

  const dust = new BufferGeometry();
  dust.setAttribute("position", new BufferAttribute(positions, 3));
  dust.setAttribute("aDirection", new BufferAttribute(directions, 3));
  dust.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  return dust;
}

/** Construit l'objet d'une exposition, centré sur l'origine. */
export function buildObject(exhibitionId: string): BuiltObject | null {
  const build = builders[exhibitionId];
  if (!build) return null;
  const parts = build();

  // Centre l'objet sur l'origine, puis mesure son rayon.
  const min = new Vector3(Infinity, Infinity, Infinity);
  const max = new Vector3(-Infinity, -Infinity, -Infinity);
  for (const { geometry } of parts) {
    geometry.computeBoundingBox();
    min.min(geometry.boundingBox!.min);
    max.max(geometry.boundingBox!.max);
  }
  const center = new Vector3().addVectors(min, max).multiplyScalar(0.5);
  let radius = 0;
  for (const { geometry } of parts) {
    geometry.translate(-center.x, -center.y, -center.z);
    geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere!;
    radius = Math.max(radius, sphere.center.length() + sphere.radius);
  }

  return { parts, dust: buildDust(parts), radius };
}
