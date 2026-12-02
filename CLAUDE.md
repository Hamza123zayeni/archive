# HUMANITY 2046

Musée virtuel 3D réalisé pour la Nuit de l'Info.

@AGENTS.md

## Stack

- Next.js 16 (App Router), React 19, TypeScript (strict)
- Tailwind CSS v4 : pas de `tailwind.config`, les tokens sont dans `app/globals.css` (`@theme`)
- 3D : `three`, `@react-three/fiber`, `@react-three/drei`
- État global : `zustand`
- ESLint (`npm run lint`)

## Structure

```
app/              Routes (App Router), à la racine (pas de src/app)
  layout.tsx      Polices + layout racine
  globals.css     Tailwind + design tokens
  page.tsx        Accueil
  musee/page.tsx  Page du musée
src/
  three/          Composants 3D (scènes, objets, caméras)
  features/       Fonctionnalités (un dossier par feature)
  data/           Données statiques (œuvres, salles…)
  stores/         Stores zustand
  types/          Types TypeScript partagés
public/           Fichiers statiques (modèles, textures, images)
```

Alias : `@/*` pointe vers la racine. On importe donc `@/src/three/...`, `@/app/...`.

Variables d'environnement : voir `.env.example` et les copier dans `.env.local`, qui n'est jamais commité.

## Couleurs et polices

| Token     | Valeur    | Classes Tailwind            |
|-----------|-----------|-----------------------------|
| `bg`      | `#081421` | `bg-bg`                     |
| `surface` | `#102A43` | `bg-surface`                |
| `accent`  | `#00D9FF` | `text-accent`, `bg-accent`  |
| `accent2` | `#8B5CF6` | `text-accent2`, `bg-accent2`|
| `text`    | `#F2F6FA` | `text-text`                 |
| `muted`   | `#9FB3C8` | `text-muted`                |

- Space Grotesk pour les titres : appliquée automatiquement aux `h1`–`h6`, sinon `font-display`
- Inter pour le texte : police par défaut (`font-sans`)

Utiliser ces tokens plutôt que des couleurs en dur (`#...`, `zinc-*`, etc.).

## Règles

1. **Une tâche par prompt.** Faire uniquement ce qui est demandé, puis s'arrêter.
2. **Composants 3D :**
   - tout composant qui utilise three, R3F ou drei commence par `"use client"`
   - il est chargé depuis les pages avec `next/dynamic` et `{ ssr: false }` :
     ```tsx
     const Scene = dynamic(() => import("@/src/three/Scene"), { ssr: false });
     ```
     Avec l'App Router, `ssr: false` n'est permis que dans un composant client : faire ce `dynamic` dans un petit wrapper `"use client"`, pas directement dans un `page.tsx` serveur.
3. **Ne pas toucher aux fichiers d'un autre.** Chacun travaille sur sa branche et dans ses propres dossiers ou fichiers :

   | Qui | Possède | Périmètre |
   |-----|---------|-----------|
   | Cheikh | `app/page.tsx`, `src/features/` | Interface : accueil, fiches, passeport, quiz |
   | Oumar | `app/musee/`, `src/three/` | 3D : hall, salles, portails |
   | Partagé | `src/data/`, `src/types/` | Modification après accord |

   Les autres fichiers communs (`app/layout.tsx`, `app/globals.css`, `package.json`, `CLAUDE.md`, `tsconfig.json`, config ESLint ou Next) ne sont modifiés qu'après accord de l'équipe. Si une tâche semble l'exiger, le signaler au lieu de le faire.
4. Ne jamais commiter de secrets : les clés vont dans `.env.local`.
5. Avant de rendre la main : `npm run lint` et `npm run build` doivent passer.
