// Palette et matières « musée du futur », version claire, de la visite 3D :
// blanc nacré laqué, aluminium satiné, lumières pastel (menthe, lilas, pêche).
// Les cadres des souvenirs gardent leur cadre noir et leur passe-partout.
// Aucune donnée ici : uniquement l'apparence du bâtiment.

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export const HALL_THEME = {
  sky: "#eef1f7",
  floor: "#ffffff", // teinte portée par la texture du dallage
  floorInlay: "#c4b5fd", // filet lumineux lilas
  runner: "#e6e9f1",
  wall: "#f8f9fb",
  wallShadow: "#e8ebf1",
  skirting: "#cfd5e0",
  stone: "#f3f5f9", // composite blanc laqué
  stoneDark: "#d6dbe5",
  metal: "#b9c1cd", // aluminium satiné
  bronze: "#9aa3b2", // profilés aluminium (nom gardé pour compatibilité)
  frame: "#1d2128", // cadres des souvenirs : inchangés
  mat: "#f8f6f1",
  glass: "#d2e6f7",
  accent: "#7c3aed", // violet
  glowMint: "#5eead4",
  glowLilac: "#c4b5fd",
  glowPeach: "#fdba8c",
  text: "#141824",
  muted: "#545b6b",
} as const;

/** Dallage de grandes dalles blanches laquées (nuances froides, joints fins). */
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
        const v = 236 + Math.floor(rand() * 10);
        ctx.fillStyle = `rgb(${v - 4}, ${v - 2}, ${Math.min(255, v + 2)})`;
        ctx.fillRect(i * step, j * step, step, step);
        // Veinage très léger
        for (let k = 0; k < 40; k++) {
          const a = 0.03 + rand() * 0.04;
          ctx.fillStyle = `rgba(140, 150, 175, ${a * 0.6})`;
          ctx.fillRect(i * step + rand() * step, j * step + rand() * step, 1 + rand() * 3, 1 + rand() * 3);
        }
      }
    }
    ctx.strokeStyle = "rgba(160, 170, 195, 0.55)";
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
