// Palette et matières « musée moderne réel » de la visite 3D :
// pierre claire au sol, murs blanc cassé, cadres noirs, accent bleu discret.
// Aucune donnée ici : uniquement l'apparence du bâtiment.

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const HALL_THEME = {
  sky: "#d7e0ea",
  floor: "#ffffff", // teinte portée par la texture de pierre
  floorInlay: "#a99f90",
  runner: "#c9c1b4",
  wall: "#f2f0eb",
  wallShadow: "#e4e1da",
  skirting: "#3a414b",
  stone: "#ebe7e0",
  stoneDark: "#cfc8bc",
  metal: "#8d96a0",
  bronze: "#3a3f46",
  frame: "#1d2128",
  mat: "#f8f6f1",
  glass: "#a9c2d6",
  accent: "#2563eb",
  text: "#1b2430",
  muted: "#5b6675",
} as const;

/** Dallage de pierre claire (dalles légèrement nuancées, joints fins). */
export function makeStoneTexture(repeatX: number, repeatY: number): CanvasTexture {
  const size = 512;
  const tiles = 4;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const step = size / tiles;
    // Pseudo-aléatoire déterministe : le même dallage à chaque rendu.
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j < tiles; j++) {
        const v = 214 + Math.floor(rand() * 14);
        ctx.fillStyle = `rgb(${v}, ${v - 5}, ${v - 13})`;
        ctx.fillRect(i * step, j * step, step, step);
        // Veinage très léger
        for (let k = 0; k < 40; k++) {
          const a = 0.03 + rand() * 0.04;
          ctx.fillStyle = `rgba(120, 110, 95, ${a})`;
          ctx.fillRect(i * step + rand() * step, j * step + rand() * step, 1 + rand() * 3, 1 + rand() * 3);
        }
      }
    }
    ctx.strokeStyle = "rgba(150, 140, 125, 0.55)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= tiles; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

/** Panneau de salle gravé au-dessus d'une porte : pastille de couleur + nom. */
export function makeDoorSignTexture(name: string, color: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = HALL_THEME.wall;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "600 64px sans-serif";
    ctx.textBaseline = "middle";
    const label = name.toUpperCase().split("").join(" ");
    const textWidth = ctx.measureText(label).width;
    const total = 44 + textWidth;
    const x0 = (canvas.width - total) / 2;
    ctx.fillStyle = color;
    ctx.fillRect(x0, canvas.height / 2 - 14, 28, 28);
    ctx.fillStyle = HALL_THEME.text;
    ctx.fillText(label, x0 + 44, canvas.height / 2 + 2);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
