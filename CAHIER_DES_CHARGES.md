# Cahier des charges : HUMANITY 2046
### Musée virtuel des réussites de l'humanité, 2006–2046 (La Nuit de l'Info 2026)

> Document pour l'équipe et pour les agents de code. Il décrit ce qui existe déjà dans `main` et les fonctionnalités à ajouter. Ces fonctionnalités viennent du cahier des charges « Archive 2046 » et sont adaptées à ce projet : sa stack, ses couleurs et la répartition des fichiers entre les membres de l'équipe.
>
> En cas de conflit, [CLAUDE.md](CLAUDE.md) l'emporte : stack, tokens, propriété des fichiers, une tâche par prompt, `npm run lint` et `npm run build` avant de rendre la main.
>
> Date limite de rendu : vendredi 4 décembre 2026 à 08:01, heure de Paris.

---

## 0. Comment lire ce document

| Marque | Sens |
|---|---|
| **Fait** | Existe dans `main` |
| **À étendre** | Existe, à compléter |
| **Nouveau** | À créer |
| **P1** | Indispensable pour la démo |
| **P2** | Fort impact, à faire après les P1 |
| **P3** | Bonus, coupé en premier en cas de retard |

Propriétaires : **Cheikh** (interface, données, logique), **Oumar** (3D), **Commun** (modifié après accord de l'équipe), **À attribuer** (dossier nouveau, absent du tableau de CLAUDE.md). Un astérisque (Cheikh\*) signale un dossier nouveau proposé pour ce membre. Avant de commencer, l'équipe complète le tableau de propriété de CLAUDE.md avec ces nouveaux dossiers.

---

## 1. Concept

### 1.1 Le pitch
Nous sommes en 2046. Le musée garde la mémoire des réussites de l'humanité, de 2006 à 2046, mais ces souvenirs s'effacent.

Aujourd'hui, une exposition reste « effacée » jusqu'à ce que le visiteur ouvre sa fiche. Avec ce cahier des charges, chaque exposition reçoit une **lisibilité** de 0 à 100 % qui baisse en temps réel, pour tous les visiteurs en même temps. On la restaure en regardant l'exposition, en écoutant sa narration, en répondant à sa question et en la partageant. Si personne ne s'en occupe, le souvenir pâlit jusqu'à l'état « effacé ».

Le musée ne reste vivant que si on le visite. Le message du sujet, « transmettre, inspirer », devient la mécanique du jeu.

### 1.2 Réponse au sujet

| Demande du sujet | Réponse de HUMANITY 2046 |
|---|---|
| Musée des réussites de l'humanité 2006–2046 | 7 salles, environ 39 expositions, un couloir du temps sur 40 ans |
| Visites guidées | 3 visites narrées en synthèse vocale, utilisables au clavier et au lecteur d'écran, plus une visite sur mesure composée par Écho |
| Salles thématiques, collections insolites | Salles « Hasards heureux » et « Inventeurs et bricoleurs » (dans l'esprit du Concours Lépine) |
| Expositions permanentes ou temporaires | Collection permanente et **exposition éphémère** : des inventions du futur proposées par les visiteurs, visibles 24 h |
| « Vos souvenirs commencent à s'effacer » | Lisibilité partagée qui baisse en temps réel (déjà amorcée par l'« image mémoire ») |
| « Accessible au plus grand nombre » | Visée RGAA 4.1 / WCAG 2.1 AA, lecture facile (FALC), audio, FR/EN/AR avec vrai RTL, police pour la dyslexie, version sans 3D |
| « Une obscure IA » | L'accueil **est** l'invite de l'IA obscure qui vous envoie en 2046. Elle devient ensuite Écho, le guide du musée, un personnage 3D qui accueille, parle et répond aux questions |

### 1.3 Règle d'honnêteté
- Les expositions de **2006 à 2026 sont réelles** et sourcées (`kind: "real"`).
- Les expositions de **2027 à 2046 sont de la fiction** (`kind: "future"`). Elles portent toujours un tampon « Souvenir du futur », visible et présent dans le nom accessible.
- On ne mélange jamais les deux. Une exposition réelle n'utilise que des faits vérifiés et cités, sans citation inventée.
- Aucune photo d'une personne réelle identifiable : les noms n'apparaissent que dans le texte.

### 1.4 Publics
- Le jury, sur un ordinateur portable, avec 3 minutes par projet : l'accueil doit convaincre en 10 secondes.
- Le grand public, dont les enfants (dès 10 ans environ), les personnes âgées, et les personnes aveugles, malvoyantes, dyslexiques ou qui n'utilisent que le clavier.

---

## 2. Existant (`main` au 3 décembre 2026)

| Élément | Fichiers | État |
|---|---|---|
| Accueil : titre, phrase d'appel, contexte 2046, liste des salles, bouton d'entrée | `app/page.tsx`, `src/data/home.ts` | Fait |
| Version sans 3D, hall : rotonde (sphère et portes des salles), constellation des expositions, progression | `app/liste/page.tsx`, `src/features/rooms/` | Fait |
| Pages de salle | `app/liste/[salle]/page.tsx`, `RoomView`, `ExhibitionCard` | Fait |
| Fiche d'exposition (panneau : image, résumé, impact, source, crédit, fermeture par Échap) | `src/features/exhibitions/ExhibitionPanel.tsx` | Fait |
| Passeport : expositions découvertes, gardé dans localStorage, badge en haut à droite | `src/stores/passport.ts`, `PassportBadge` | Fait |
| « Image mémoire » : duotone flou tant que l'exposition n'est pas découverte, vraies couleurs et éclat de « reprise de vie » ensuite | `MemoryImage`, `useDiscovery`, `effects.css` | Fait. Binaire, sera piloté par la lisibilité (F1) |
| Quiz par salle (3 questions, explications, score) | `RoomQuiz`, `src/data/quiz.ts` | Fait |
| Bilan de visite | `app/liste/bilan/` | Fait |
| Aide (tutoriel en 4 étapes) | `HelpButton`, `src/data/help.ts` | Fait |
| Contenu : 4 salles, 20 expositions réelles de 2006 à 2026, sources, images Wikimedia créditées | `src/data/` | Fait |
| Visite 3D | `app/musee/`, `src/three/` | En cours (Oumar). `site.museum3DReady = false` |
| Accessibilité de base : focus visible, `motion-safe`, cibles de 44 px, barres de progression, textes alternatifs | partout | Fait, à compléter (§8) |

Manque encore : les autres langues, le lien d'évitement, les annonces `aria-live`, le réglage des préférences d'affichage, la page « À propos » et la déclaration d'accessibilité.

---

## 3. Fonctionnalités à ajouter : vue d'ensemble

| # | Fonctionnalité | Priorité | Propriétaire | Dépend de |
|---|---|---|---|---|
| F1 | Lisibilité et restauration (mode local) | P1 | Cheikh | — |
| F2 | Jauge « Mémoire de l'humanité » et souvenir le plus menacé | P1 | Cheikh | F1 |
| F3 | Accueil « IA obscure » et voyage temporel | P1 | Cheikh | — |
| F4 | Page d'exposition `/expositions/[id]` | P1 | Cheikh\* | F1 |
| F5 | Souvenirs du futur (12 expositions de fiction) | P1 | Cheikh | — |
| F6 | Visites guidées narrées | P1 | Cheikh\* | F1, F5 |
| F7 | Panneau d'accessibilité | P1 | Cheikh + Commun | Lot 0 |
| F8 | Lecture facile (FALC) | P1 | Cheikh | F7 |
| F9 | Trois langues FR / EN / AR avec RTL | P1 | Commun + Cheikh | Lot 0 |
| F10 | Temps réel partagé (Supabase) | P1 | À attribuer | F1 |
| F11 | Page « À propos » : sources, crédits, déclaration d'accessibilité, confidentialité | P1 | Cheikh\* | — |
| F12 | Couloir du temps | P2 | Cheikh | F5 |
| F13 | Nouvelles salles et expositions réelles | P2 | Cheikh | — |
| F14 | Écho, le guide narrateur (IA) | P2 | À attribuer + Cheikh | F4 |
| F15 | Objets 3D qui se dissolvent | P2 | Oumar | F1 |
| F16 | Ticket de conservateur (la requête d'accueil s'en souvient) | P2 | Cheikh | F1, F3 |
| F17 | Cartels imprimables avec QR code | P2 | Cheikh\* | F4 |
| F18 | Salle secrète « La salle des 20 ans » | P3 | Cheikh\* | F3 |
| F19 | Présence en direct | P3 | À attribuer | F10 |
| F20 | Exposition éphémère | P3 | À attribuer | F10 |
| F21 | Lettres à 2046 | P3 | À attribuer | F10 |
| F22 | Image de partage par exposition (Open Graph) | P3 | Cheikh\* | F4 |
| F23 | Écho en personnage 3D : accueil, voix, dialogue | P2 | Oumar + Cheikh\* + À attribuer | F3, F14, F15 |

**Ordre de coupe en cas de retard :** F19 présence → F21 lettres → F20 éphémère → F22 image de partage → personnage 3D d'Écho (garder sa version 2D et le dialogue de F23) → modèles 3D générés par IA (garder les objets procéduraux et ceux de la NASA) → visite sur mesure d'Écho → questions à Écho et dialogue de F23 → F12 couloir → F13 nouvelles salles.

**Ne jamais couper :** l'accessibilité (F7, F8, F9, F11, §8), l'accueil (F3), la lisibilité (F1), « Raconte-moi » d'Écho (avec son repli sans IA) et la dissolution d'au moins l'objet 3D du télescope James Webb.

---

## 4. Architecture

### 4.1 Principes
1. **La stack ne change pas** (CLAUDE.md) : une seule application Next.js 16, Tailwind v4, three.js / R3F, zustand. Pas de monorepo, pas de serveur Express.
2. **Le local d'abord.** Le site fonctionne entièrement sans backend : contenu statique, lisibilité calculée dans le navigateur et gardée dans localStorage. Le backend ne fait qu'ajouter le partage entre visiteurs. Si le backend tombe à 6 h du matin, la démo continue.
3. **Le backend partagé est Supabase** (Postgres + Realtime), déjà prévu dans `.env.example`. Il remplace le trio Postgres + Redis + SSE d'Archive 2046.
4. **L'IA ne s'appelle que côté serveur**, dans des Route Handlers `app/api/*`. La clé ne part jamais dans le navigateur. Chaque fonction d'IA a un repli scripté.
5. **Aucune clé payante n'est nécessaire au cœur du site.** Écho est optionnel et désactivable par une variable d'environnement.

### 4.2 Adaptations par rapport à Archive 2046

| Archive 2046 | HUMANITY 2046 | Pourquoi |
|---|---|---|
| Monorepo pnpm : Next.js + API Express | Une app Next.js. Le code serveur va dans `app/api/*` | Stack de CLAUDE.md, un seul déploiement (Vercel) |
| Postgres + Redis + SSE sur un VPS | Supabase : tables, fonctions RPC, Realtime, Presence | Clés déjà prévues, pas de serveur à maintenir la nuit |
| next-intl avec segment `[locale]` | next-intl avec segment `[locale]` et `localePrefix: "as-needed"` : le français garde les URL actuelles (`/liste`), l'anglais et l'arabe passent par `/en/...` et `/ar/...` | `cacheComponents` est actif : une langue lue dans un cookie rendrait toutes les pages dynamiques. Le segment garde des pages statiques avec le bon `<html lang dir>` |
| Design « Cyanotype » (Gloock, Atkinson, papier bleu) | Les tokens de CLAUDE.md restent. Ajouts : un mode contraste élevé, une police arabe et OpenDyslexic | Identité visuelle déjà construite |
| Plaques SVG procédurales (`PlateSpec`) | Images Wikimedia existantes pour le réel. Visuel en code (dégradé et pictogramme de `MemoryImage`) pour le futur | Les images réelles sont déjà sourcées et créditées |
| Plan SVG du musée | La rotonde du hall et la constellation, qui existent déjà, affichent la lisibilité | Pas de doublon |
| Page d'exposition `/oeuvres/[slug]` | La fiche reste un panneau. On ajoute une page `/expositions/[id]` | Le QR code, le partage et les visites ont besoin d'une URL par exposition |
| 3D limitée à une visionneuse d'objet | La visite 3D `/musee` reste. On y ajoute la dissolution liée à la lisibilité, plus une visionneuse « Voir en 3D » | La 3D est le cœur du projet d'Oumar |
| `motion` (Framer Motion) pour la transition | CSS et Web Animations API, sans nouvelle dépendance | Poids de l'accueil, éco-conception |
| Jeton d'administration pour la modération | Modération dans le tableau de bord Supabase | Pas d'interface d'administration |

### 4.3 Fichiers à créer
Ce plan suppose le déplacement des routes sous `app/[locale]/`, fait une seule fois au lot 0 avec l'accord de toute l'équipe.

```
app/
  [locale]/
    layout.tsx                  Commun : <html lang dir>, polices, attributs data-*, lien d'évitement, zone d'annonce
    page.tsx                    Cheikh : accueil et IA obscure (F3)
    liste/                      Cheikh : hall, salles, bilan (+ ticket F16), couloir/ (F12)
    musee/                      Oumar : visite 3D (F15)
    expositions/[id]/           Cheikh* : page d'exposition (F4), cartel imprimable (F17), opengraph-image (F22)
    visites/, visites/[visite]/ Cheikh* : visites guidées (F6), visite sur mesure (F14)
    a-propos/                   Cheikh* : F11
    salle-des-20-ans/           Cheikh* : F18
    ephemere/, lettres/         À attribuer : F20, F21
  api/echo/{story,ask,tour,landing,chat}/route.ts    À attribuer : F14, F23
proxy.ts                        Commun : détection de la langue (next-intl)
messages/{fr,en,ar}.json        Cheikh : textes de l'interface
src/
  i18n/                         Commun : routing.ts, request.ts
  data/                         Cheikh : + tours.ts, legibility.ts, locales/{en,ar}/, salles et expositions F5/F13
  features/                     Cheikh : + a11y/, landing/, legibility/, tours/, echo/, ticket/, corridor/
  stores/                       Cheikh : + legibility.ts, a11y.ts, session.ts
  three/                        Oumar : + ExhibitViewer.tsx, dissolve/ (shader), objects/, echo/ (personnage F23)
  lib/                          À attribuer : supabase.ts, realtime.ts, tts.ts
  server/echo/                  À attribuer : system.ts, grounding.ts, cache.ts, fallback.ts
supabase/migrations/*.sql       À attribuer
scripts/seed.ts, scripts/echo-prewarm.ts        À attribuer
public/models/*.glb + CREDITS.md                Oumar
public/fonts/OpenDyslexic-*                     Commun
public/echo/histoires-{fr,en,ar}.json           généré par le script de pré-génération
tests/a11y.spec.ts                              À attribuer
```

> Next.js 16 diffère des versions connues des agents (voir [AGENTS.md](AGENTS.md)). Avant d'écrire `proxy.ts`, `opengraph-image` ou un Route Handler, lire le guide concerné dans `node_modules/next/dist/docs/`. Vérifier aussi que la version de next-intl installée prend en charge Next 16.

### 4.4 Dépendances à ajouter (`package.json`, Commun)
- Production : `next-intl`, `@supabase/supabase-js`, `@anthropic-ai/sdk`, `zod`, `qrcode`
- Développement : `@types/qrcode`, `@playwright/test`, `@axe-core/playwright`, `tsx` (pour les scripts)
- Scripts : `seed` (`tsx scripts/seed.ts`), `echo:prewarm` (`tsx scripts/echo-prewarm.ts`), `test:a11y` (`playwright test`)
- Pas de bibliothèque d'animation, pas de bibliothèque d'interface.

### 4.5 Variables d'environnement
À reporter dans `.env.example`. Les vraies valeurs vont dans `.env.local`, jamais commité.

| Variable | État | Portée | Rôle |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | existe | public | Absente ou injoignable : mode local |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | existe | public | Protégée par les règles RLS (§5.7) |
| `SUPABASE_SERVICE_ROLE_KEY` | nouvelle | serveur seulement | Cache d'Écho, script de remplissage. Jamais en `NEXT_PUBLIC_` |
| `AI_API_KEY` | existe | serveur seulement | Clé API Anthropic pour Écho |
| `AI_MODEL` | nouvelle | serveur | Par défaut `claude-haiku-5-5` |
| `ECHO_ENABLED` | nouvelle | serveur | `false` : toutes les réponses d'Écho viennent du repli scripté |
| `NEXT_PUBLIC_SITE_URL` | nouvelle | public | URL publique, utilisée par les QR codes et les images de partage |

---

## 5. Données

### 5.1 Types (`src/types/index.ts`, Cheikh)
Ajouts compatibles avec l'existant : tous les nouveaux champs sont facultatifs et ont une valeur par défaut.

```ts
export type Locale = "fr" | "en" | "ar";
export type ExhibitionKind = "real" | "future";   // "future" = Souvenir du futur

export type Exhibition = {
  // … champs existants (id, roomId, title, year, summary, impact, image…)
  source?: string;          // devient facultatif, mais reste obligatoire si kind = "real" (vérifié par un test)
  kind?: ExhibitionKind;    // défaut : "real"
  yearNote?: string;        // ex. graphène : « isolé en 2004 »
  honestyNote?: string;     // ex. fusion : les lasers ont tiré bien plus d'énergie du réseau
  easyRead?: string;        // version FALC, 25 à 40 mots
  decayRate?: number;       // points perdus par minute. Défaut : 1 (réel), 2,5 (futur)
  model3d?: { type: "glb" | "procedural"; src?: string; credit?: string };
};

export type QuizQuestion = {
  // … champs existants
  exhibitionId?: string;    // une bonne réponse restaure cette exposition (+10)
};

export type Tour = { id: string; title: string; intro: string; steps: string[] }; // steps = ids d'exposition
```

Les textes traduits vivent dans `src/data/locales/{en,ar}/` et remplacent, exposition par exposition, les champs texte français. Les fonctions `get*` reçoivent la langue en paramètre et renvoient des objets du même type qu'aujourd'hui : les composants d'Oumar n'ont rien à changer. Si une traduction manque, on affiche le français avec `lang="fr"` sur l'élément concerné, pour que le lecteur d'écran le prononce correctement.

### 5.2 Salles

| id | Nom | État | Expositions |
|---|---|---|---|
| `environnement` | Environnement | existe | 4 réelles + 2 futures |
| `sante` | Santé | existe | 5 réelles + 2 futures |
| `technologie` | Technologie | existe | 5 réelles + 2 futures |
| `espace` | Espace | existe | 6 réelles + 1 future |
| `societe` | Société et solidarité | nouvelle (F13) | 3 réelles + 2 futures |
| `inventeurs` | Inventeurs et bricoleurs | nouvelle (F13) | 2 réelles + 2 futures |
| `hasards` | Hasards heureux | nouvelle (F13) | 2 réelles + 1 future |

Chaque nouvelle salle reçoit : un nom, une introduction de 2 phrases, une couleur de domaine (contraste ≥ 3:1 sur `bg`), une image d'ambiance Wikimedia libre et créditée (sans personne identifiable), un pictogramme dans `MemoryImage` et 3 questions de quiz.

La « Salle des 20 ans » (F18) n'est pas une salle de `getRooms()` : elle n'apparaît ni dans le hall ni dans la progression.

### 5.3 Nouvelles expositions réelles (F13)
**N'utiliser que ces faits.** Ne rien ajouter de factuel, n'inventer aucune citation, et citer la source indiquée. Pour chaque exposition, écrire `summary` (2 phrases), `impact` (1 phrase), `easyRead` (25 à 40 mots), `imageAlt`, et une question à 3 choix reliée par `exhibitionId`.

| id | Salle | Année | Faits vérifiés | Source |
|---|---|---|---|---|
| `smartphone` | societe | 2007 | Apple présente l'iPhone le 9 janvier 2007 : un écran multitouch et le web complet dans la poche. Visuel générique, sans logo ni design Apple. | en.wikipedia.org/wiki/IPhone_(1st_generation) |
| `m-pesa` | societe | 2007 | Lancé au Kenya en mars 2007 par Safaricom. Permet d'envoyer de l'argent par SMS depuis un téléphone simple, sans compte bancaire. | en.wikipedia.org/wiki/M-Pesa |
| `raspberry-pi` | societe | 2012 | Sorti le 29 février 2012 par la Raspberry Pi Foundation, au Royaume-Uni. Un ordinateur à 35 $ de la taille d'une carte bancaire, conçu pour apprendre la programmation. | en.wikipedia.org/wiki/Raspberry_Pi |
| `foldscope` | inventeurs | 2014 | Microscope en papier plié (origami) du laboratoire de Manu Prakash, à Stanford. Coûte moins de 1 $ et se monte en moins de 10 minutes. Sert à diagnostiquer le paludisme et dans les écoles. | doi.org/10.1371/journal.pone.0098781 |
| `fairphone` | inventeurs | 2013 | Entreprise sociale d'Amsterdam qui fabrique un téléphone modulaire que l'on répare soi-même, avec un approvisionnement en minerais plus équitable. Son premier téléphone a été financé par la foule en 2013. | en.wikipedia.org/wiki/Fairphone |
| `graphene` | hasards | 2010 (`yearNote` : isolé en 2004) | Andre Geim et Konstantin Novoselov, à Manchester, décollent du graphite avec du ruban adhésif pendant leurs expériences informelles du vendredi soir. Prix Nobel de physique 2010. | nobelprize.org/prizes/physics/2010/summary/ |
| `enzyme-mange-plastique` | hasards | 2018 | En étudiant la structure de la PETase, une enzyme qui digère le plastique PET, une équipe de l'Université de Portsmouth et du NREL la rend **par accident** plus efficace pour décomposer le plastique. | doi.org/10.1073/pnas.1718804115 |

À corriger dans l'existant : ajouter à `fusion-nucleaire` la `honestyNote` suivante : « Les lasers ont tiré du réseau bien plus d'énergie qu'ils n'en ont apporté à la cible : c'est une preuve de principe, pas encore une centrale. »

Correspondance avec les identifiants d'Archive 2046 pour les expositions communes : `paris-agreement` = `accord-de-paris`, `fusion-ignition` = `fusion-nucleaire`, `mrna-vaccines` = `vaccins-arnm`, `black-hole-image` = `trou-noir`, `jwst` = `james-webb`, `gravitational-waves` = `ondes-gravitationnelles`. `crispr-cas9`, `ingenuity` et `alphafold` gardent le même identifiant.

### 5.4 Souvenirs du futur (F5)
De la fiction construite sur des tendances réelles, à ne jamais présenter comme réelle. Chacune reçoit `kind: "future"`, un `decayRate` entre 2 et 3, le tampon « Souvenir du futur » et un visuel en code (pas de photo). Écrire `summary`, `impact`, `easyRead`, `imageAlt` et une question à 3 choix.

| id | Salle | Année | Idée |
|---|---|---|---|
| `essaims-de-graines` | environnement | 2031 | Des essaims de drones larguent des capsules de graines locales sur les terres brûlées et dégradées, guidés par des cartes des sols que des bénévoles mettent à jour. |
| `grand-mur-solaire` | environnement | 2036 | Des micro-réseaux solaires avec batteries au sodium longent la Grande Muraille verte et alimentent pompes à eau, dispensaires et écoles. **Note d'honnêteté :** la Grande Muraille verte est un vrai projet de reboisement du Sahel, lancé en 2007. |
| `pansement-qui-parle` | sante | 2032 | Un pansement qui change de couleur quand la plaie s'infecte. Sans électricité, il coûte quelques centimes. |
| `rein-imprime` | sante | 2041 | Le premier rein bio-imprimé à partir des cellules du patient est greffé, sans rejet ni liste d'attente. |
| `traducteur-langue-des-signes` | technologie | 2033 | Traduction en temps réel, dans les deux sens, entre les langues des signes (française, arabe et autres) et la parole, conçue avec les communautés sourdes. |
| `dialogue-des-cachalots` | technologie | 2043 | Des chercheurs comprennent les premières séquences de clics de cachalots, dans la suite de projets de recherche lancés dans les années 2020. |
| `premiers-pas-sur-mars` | espace | 2039 | Un équipage international de six personnes marche sur Mars. Leurs premiers mots mettent plusieurs minutes à atteindre la Terre. |
| `ecole-des-mains` | societe | 2035 | Un jour d'école par semaine est consacré à réparer, construire et cultiver. |
| `archive-ouverte` | societe | 2044 | **L'archive que vous visitez.** Chaque pays y dépose ses connaissances, dans des formats ouverts et multilingues. C'est l'origine du musée. |
| `basket-autoreparante` | inventeurs | 2030 | Une semelle qui referme ses entailles pendant la nuit, inventée par un cordonnier et une étudiante, primée au Concours Lépine. |
| `filet-a-nuages` | inventeurs | 2034 | Des filets imprimés en 3D qui transforment le brouillard côtier en eau potable. **Note d'honnêteté :** inspirés des filets à brouillard déjà utilisés au Chili et au Maroc. |
| `bacterie-calcaire` | hasards | 2029 | Pendant un projet scolaire à Sidi Bouzid, en Tunisie, une classe découvre dans un échantillon de mare une bactérie qui transforme le CO₂ en calcaire. |

Quand F5 est livrée, remplacer « Mémoire de 2006 à 2026 » par « 2006 à 2046 » dans `src/data/home.ts` et dans les textes de `liste.ts` et `help.ts`.

### 5.5 Visites guidées (`src/data/tours.ts`)
Une étape qui pointe vers une exposition absente est ignorée : chaque visite fonctionne même si F5 ou F13 ne sont pas finies.

- **L'essentiel en 7 minutes :** accord-de-paris, crispr-cas9, vaccins-arnm, alphafold, trou-noir, ondes-gravitationnelles, archive-ouverte
- **Hasards et bricoleurs :** graphene, enzyme-mange-plastique, foldscope, fairphone, basket-autoreparante, filet-a-nuages, bacterie-calcaire
- **Vers 2046 :** essaims-de-graines, pansement-qui-parle, traducteur-langue-des-signes, ecole-des-mains, grand-mur-solaire, premiers-pas-sur-mars, archive-ouverte

### 5.6 Lisibilité : l'algorithme (partagé par le navigateur et Supabase)
```
lisibilité = clamp(0, 100, valeur_stockée − decayRate × minutes écoulées depuis updatedAt)
restaurer(action) : lisibilité += { view: 2, listen: 6, quiz_correct: 10, share: 8 }[action], plafonnée à 100
```
- La baisse est calculée **à la lecture**, sans tâche planifiée. L'interface relit les valeurs toutes les 15 s pour que la baisse se voie.
- Une même action, par la même session, sur la même exposition, ne compte qu'une fois toutes les 20 s.
- **Plancher pour la démo :** sous 5 %, l'exposition passe à l'état « effacé », mais reste toujours restaurable. Aucun contenu n'est jamais perdu.
- En mode local, la valeur de départ d'une exposition est un nombre pseudo-aléatoire entre 35 et 95, calculé à partir de son id. Le hall a donc l'air vivant dès la première visite.
- Les constantes (gains, plancher, valeurs de départ) sont dans `src/data/legibility.ts`. Ce sont des valeurs de départ, à régler pendant les tests.

### 5.7 Supabase (`supabase/migrations/`)
```sql
create extension if not exists pgcrypto;

create table legibility (
  id          text primary key,              -- id de l'exposition (src/data)
  value       real not null check (value between 0 and 100),
  decay_rate  real not null,
  updated_at  timestamptz not null default now()
);
create table restore_events (
  id            bigserial primary key,
  exhibition_id text not null references legibility(id),
  action        text not null check (action in ('view','listen','quiz_correct','share')),
  session_hash  text not null,
  created_at    timestamptz not null default now()
);
create table submissions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 80),
  description text not null check (char_length(description) <= 400),
  inventor_alias text check (char_length(inventor_alias) <= 40),
  year int not null check (year between 2027 and 2046),
  room_id text not null, locale text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  session_hash text not null,
  created_at timestamptz not null default now(),
  approved_at timestamptz, expires_at timestamptz   -- expires_at = approved_at + 24 h
);
create table letters (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) <= 280),
  alias text check (char_length(alias) <= 40), locale text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  session_hash text not null, created_at timestamptz not null default now()
);
create table blocked_words (word text primary key, locale text not null);   -- filtre FR / EN / AR
create table echo_cache (key text primary key, body text not null, created_at timestamptz not null default now());
create table echo_calls (session_hash text not null, created_at timestamptz not null default now());
```

**Fonctions RPC** (`security definer`, seule porte d'écriture pour le public) :

| Fonction | Entrée | Sortie | Règles |
|---|---|---|---|
| `restore_exhibit` | `p_id`, `p_action`, `p_session` | `{ id, value, delta }` | Calcule la baisse puis ajoute le gain, de façon atomique. Une action identique dans les 20 s renvoie `delta: 0`. 30 appels par minute et par session au maximum |
| `submit_invention` | champs de `submissions`, `p_session` | `{ id, status }` | Validation des longueurs et de l'année. Un mot bloqué donne `pending`, sinon `approved` avec `expires_at = now() + 24 h`. 3 envois par heure et par session |
| `post_letter` | `body`, `alias`, `locale`, `p_session` | `{ id, status }` | Même filtre, même limite |

**Règles d'accès (RLS activé sur toutes les tables) :**
- Le public peut lire `legibility`, les `submissions` approuvées et non expirées, et les `letters` approuvées. Ce sont des règles de lecture et non des vues, parce que Realtime applique ces règles.
- Le public n'écrit jamais directement dans une table : il passe par les fonctions RPC.
- `echo_cache` et `echo_calls` ne sont accessibles qu'au serveur, avec la clé de service.
- Les sessions sont anonymes : un UUID aléatoire dans localStorage, haché (`sha256`) avant d'être stocké.
- Realtime est activé sur `legibility`, `submissions` et `letters`.
- La modération se fait en changeant `status` dans le tableau de bord Supabase.

**Remplissage :** `npm run seed` crée une ligne par exposition, avec une valeur au hasard entre 35 et 95 et le `decayRate` des données, pour que le hall ait l'air vivant pendant la démo.

---

## 6. Fonctionnalités en détail

### F1. Lisibilité et restauration (P1, Cheikh, Nouveau)
Étend le passeport et `MemoryImage` sans les remplacer.
- Chaque exposition a une lisibilité de 0 à 100 (§5.6). Un store zustand (`src/stores/legibility.ts`) la garde dans localStorage, avec chaque accès entouré d'un `try/catch`. Il garde aussi l'historique **personnel** des restaurations (id, action, gain, heure) pour le ticket (F16).
- **Actions qui restaurent :**

  | Action | Déclencheur | Gain |
  |---|---|---|
  | `view` | Fiche ou page d'exposition ouverte depuis 8 s | +2 |
  | `listen` | Fin de la narration d'une exposition (F6, bouton « Écouter ») | +6 |
  | `quiz_correct` | Bonne réponse à une question reliée à l'exposition | +10 |
  | `share` | Bouton de partage, ou arrivée par le QR code d'un cartel | +8 |

- **Rendu :** `MemoryImage` reçoit une prop `legibility`. Le flou vaut `(100 − L) / 40` px, et le duotone et le voile sont proportionnels à `100 − L`. À partir de 95 %, l'image retrouve ses vraies couleurs. **Seule l'image pâlit : le contraste des textes ne baisse jamais.**
- **Retour visuel :** quand le visiteur restaure, l'éclat de « reprise de vie » existant (`fx-revive`) est joué, et le compteur monte en `accent`. Le message « Souvenir restauré, +6 % » est annoncé par une zone `aria-live="polite"`. Seules les actions du visiteur lui-même sont annoncées, jamais celles des autres.
- **Affichage :** chaque fiche indique « Lisibilité : 61 % » en texte, avec une barre `role="progressbar"`. Chaque porte de la rotonde affiche la moyenne de sa salle. La luminosité des étoiles de la constellation suit la lisibilité.
- **Le passeport ne change pas :** il garde la liste des découvertes (personnelle et définitive) qui alimente la progression et le bilan. Ouvrir une fiche marque toujours l'exposition comme découverte.
- Mettre à jour l'étape « Restaurer un souvenir » de l'aide.

**Terminé quand :** tout marche sans backend. Un rechargement garde les valeurs. Après 10 minutes, onglet fermé, les valeurs ont baissé. Le contraste des textes est identique quelle que soit la lisibilité.

### F2. Jauge « Mémoire de l'humanité » (P1, Cheikh, Nouveau)
- Dans l'en-tête de chaque page, près du passeport : « Mémoire de l'humanité : 64 % », soit la moyenne de toutes les expositions. Tout le monde fait monter le même nombre.
- Dans le hall (`/liste`), sous la rotonde : « Le souvenir le plus menacé : Inventeurs et bricoleurs, 19 % », avec un lien « Restaurer ce souvenir » vers l'exposition la plus basse.
- Les changements dus aux autres visiteurs mettent la jauge à jour sans l'annoncer.

### F3. Accueil « IA obscure » et voyage temporel (P1, Cheikh, À étendre)
- Le titre HUMANITY 2046 reste. Dessous, en grand : « Tapez n'importe quoi. », puis un seul champ de texte avec une étiquette accessible et l'indication « Appuyez sur Entrée ».
- **À l'envoi,** l'IA obscure répond en reprenant les mots tapés, à partir de modèles locaux : « Requête « pizza » reçue. Coordonnées temporelles : 2046. Bon voyage. » L'effet de bug (glitch) n'est que visuel : la zone `aria-live` annonce le texte propre, une seule fois. Si Écho est disponible, sa réponse (F14, fonction 4) remplace le modèle, à condition d'arriver en moins de 1,5 s.
- **Puis la seule animation orchestrée du site :** l'écran se remplit de `bg`, un compteur d'années défile de 2026 à 2046 (900 ms), et le hall se révèle par un masque radial (1,2 s). Le visiteur arrive sur `/liste`, ou sur `/musee` quand `museum3DReady` vaut `true`.
- **Animations réduites** (préférence du système ou réglage F7) : fondu de moins de 150 ms, le compteur affiche directement 2046.
- Un lien visible, « Visiter sans voyager », mène directement au hall. C'est un lien simple, qui fonctionne sans JavaScript.
- La requête tapée (120 caractères au plus) est gardée en local seulement, pour le ticket (F16).
- Si la requête, mise en minuscules et sans accents ni apostrophes, contient « nuit de linfo », le voyage mène à la salle des 20 ans (F18).
- Le texte d'appel, le contexte 2046, la liste des salles et le crédit de l'image restent, sous l'invite.
- JavaScript de l'accueil : 150 Ko compressés au plus. Pas de three.js, pas de bibliothèque d'animation.

### F4. Page d'exposition `/expositions/[id]` (P1, Cheikh\*, Nouveau)
- Générée statiquement pour chaque exposition et chaque langue.
- **Mise en page :** l'image (`MemoryImage`) à gauche. À droite, le cartel : titre, année (et `yearNote`), salle, résumé, et le tampon « Souvenir du futur » si besoin. Dessous : la barre de lisibilité, puis les boutons « Écouter » et « Restaurer ce souvenir ». Ce dernier ouvre la question rapide, la seule façon d'obtenir le gain `quiz_correct`, pour éviter les clics à répétition. En arabe, toute la grille est en miroir.
- **Sections :** « Pourquoi c'est important » (`impact`), « Note d'honnêteté » si elle existe, version FALC, question rapide, « Raconte-moi » (F14), « Voir en 3D » si un objet existe (F15), sources et crédit de l'image, exposition précédente et suivante dans la salle, boutons « Imprimer le cartel » (F17) et « Partager ». Le partage utilise la Web Share API, ou copie le lien, et compte comme `share`.
- Le panneau de fiche existant reste pour une lecture rapide dans les salles, avec un lien « Ouvrir la page de l'exposition ».

### F5. Souvenirs du futur (P1, Cheikh, Nouveau)
- Les 12 expositions de §5.4, réparties dans les salles existantes et nouvelles. Si F13 n'est pas faite, les expositions des salles `societe`, `inventeurs` et `hasards` sont rangées provisoirement dans la salle la plus proche.
- **Tampon « Souvenir du futur » :** cercle façon tampon encreur, en `accent2`, tourné de −8°, avec le texte « Souvenir du futur · 2039 ». Le même texte figure dans le nom accessible de l'exposition.
- **Visuel :** le visuel de secours de `MemoryImage` (dégradé et pictogramme), avec un pictogramme propre à chaque exposition future.

### F6. Visites guidées narrées (P1, Cheikh\*, Nouveau)
- `/visites` présente les 3 visites de §5.5 et la visite sur mesure (F14). `/visites/[visite]` s'affiche en plein écran sur fond `bg`.
- Une exposition à la fois : l'image au centre, le texte de la narration avec la phrase lue surlignée, et les commandes Précédente / Lecture-Pause / Suivante / Vitesse / Quitter.
- **Clavier :** Espace lance ou met en pause (sauf quand le focus est dans un champ), ← et → changent d'exposition (inversés en arabe), Échap quitte la visite.
- **Narration :** `speechSynthesis` (Web Speech API), avec une voix de la langue courante. S'il n'y en a pas : « Aucune voix disponible dans cette langue sur cet appareil. Le texte reste affiché. »
- Le texte lu est `summary` + `impact`, ou `easyRead` en mode FALC, ou l'histoire d'Écho si elle a été pré-générée.
- Finir la narration d'une exposition compte comme `listen` (+6).
- L'objet 3D est affiché s'il existe (F15), sans animation de dissolution si les animations sont réduites.

### F7. Panneau d'accessibilité (P1, Cheikh + Commun, Nouveau)
- Un bouton « Accessibilité » visible dans l'en-tête de chaque page, à côté du passeport et de l'aide. Raccourci `Alt+Maj+A`, actif seulement quand le focus n'est pas dans un champ de texte (sur Mac, Option+A tape un caractère), et sans conflit avec les touches de déplacement de la 3D.
- **Réglages :** taille du texte (100 / 115 / 130 %), contraste élevé, lecture facile (F8), police pour la dyslexie (OpenDyslexic), réduire les animations, lecture à voix haute (bouton « Écouter » sur les textes longs), langue (FR / EN / عربي).
- Les réglages sont gardés dans localStorage et appliqués par des attributs sur `<html>` : `data-text-size`, `data-contrast`, `data-falc`, `data-font`, `data-motion`. Un petit script en ligne dans le layout (Commun) les applique avant le premier affichage, pour éviter un flash.
- Fenêtre de dialogue accessible : focus piégé, fermeture par Échap, retour du focus sur le bouton. On reprend le fonctionnement de `HelpButton`.
- **Points techniques (`app/globals.css`, Commun) :**
  - Les couleurs sont aujourd'hui dans `@theme inline` : leurs valeurs sont copiées dans les classes et ne peuvent pas être remplacées à l'exécution. Il faut les déplacer dans un bloc `@theme` sans `inline`, puis définir `html[data-contrast="high"]` avec `#000`, `#FFF` et `#FFD400`. Les polices restent dans `@theme inline`, car elles dépendent des variables de next/font.
  - Les animations écrites avec `motion-safe:` et `effects.css` ne suivent que la préférence du système. Redéfinir la variante `motion-safe` avec `@custom-variant` (et ajouter `html[data-motion="reduce"]` aux règles de `effects.css`) pour qu'elles suivent aussi le réglage du panneau.

### F8. Lecture facile, FALC (P1, Cheikh, Nouveau)
- Un champ `easyRead` par exposition : 25 à 40 mots, des phrases courtes, des mots simples. Le français est prioritaire, l'anglais et l'arabe viennent en P2.
- Mode actif : les fiches, les pages et les visites affichent `easyRead` à la place de `summary` + `impact`, avec un interligne de 1,8 et plus d'espace entre les mots.
- Si `easyRead` manque, on affiche `summary` : jamais de zone vide.

### F9. Trois langues et RTL (P1 pour l'interface et l'arabe, P2 pour la traduction complète du contenu ; Commun + Cheikh, Nouveau)
- **Lot 0, une seule fois :** déplacer les routes sous `app/[locale]/`, configurer next-intl avec `localePrefix: "as-needed"` et `proxy.ts`. Le layout pose `<html lang dir>`, avec `dir="rtl"` pour l'arabe.
- Textes de l'interface dans `messages/{fr,en,ar}.json`. Textes du contenu : §5.1.
- **Arabe :** arabe standard moderne naturel, jamais traduit mot à mot. Polices Noto Naskh Arabic (textes longs) et Readex Pro (interface), via next/font.
- **RTL :** propriétés logiques partout (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `border-s` au lieu de `ml-`, `pl-`, `left-`, `border-l`). Le code existant en utilise encore (par exemple `pl-4 border-l-2` sur l'accueil) : à migrer. Les flèches sont inversées. Les images, la 3D et les chiffres du couloir du temps ne le sont pas.
- Le choix de la langue se fait dans le panneau d'accessibilité et sur l'accueil.

### F10. Temps réel partagé (P1, À attribuer, Nouveau)
- Si `NEXT_PUBLIC_SUPABASE_URL` est définie et répond, la lisibilité vient de la table `legibility`, les restaurations passent par `restore_exhibit`, et les mises à jour arrivent par Realtime.
- Sans réponse en 2,5 s : mode local, avec une petite note : « Mode archive locale : vos restaurations sont gardées sur cet appareil. »
- Realtime n'est ouvert que sur le hall, les salles, les pages d'exposition, les visites et `/musee`. Il se ferme quand l'onglet est masqué (`visibilitychange`) et se rouvre quand il redevient visible. Reconnexion avec un délai qui double à chaque échec. Les mises à jour sont regroupées une fois par image (`requestAnimationFrame`).
- **Terminé quand :** deux navigateurs voient les restaurations de l'autre en moins de 2 s.

### F11. Page « À propos » (P1, Cheikh\*, Nouveau)
Sources de toutes les expositions réelles, crédits des images et des modèles 3D, déclaration d'accessibilité (ce qui a été testé, avec quels outils, les limites connues), note de confidentialité (§10) et badge d'éco-conception (§9).

### F12. Couloir du temps `/liste/couloir` (P2, Cheikh, Nouveau)
- Une frise horizontale de 2006 à 2046. Les années sont de grands chiffres en Space Grotesk.
- Une ligne verticale en pointillés marque « aujourd'hui », entre 2026 et 2027. Le côté futur est plus pâle, en `accent2`, parce que ces souvenirs sont moins développés.
- C'est une vraie liste `<ol>` de liens, dans un conteneur défilant qui prend le focus. Les flèches du clavier font défiler. La frise garde `dir="ltr"` en arabe pour ne pas inverser les années. Sur téléphone, elle devient verticale.

### F13. Nouvelles salles et expositions réelles (P2, Cheikh, Nouveau)
Les 3 salles de §5.2 et les 7 expositions de §5.3, avec leurs images libres et créditées, leurs questions de quiz et leurs textes FALC.

### F14. Écho, le guide narrateur (P2, À attribuer pour le serveur, Cheikh pour l'interface, Nouveau)
**Rôle dans l'histoire :** Écho est l'IA obscure de l'accueil. Elle vous a envoyé en 2046 par accident et, dans le musée, elle devient votre guide. Elle parle en phrases courtes et chaleureuses. Elle « bugue » un peu (un mot répété, une date qui clignote) quand l'exposition dont elle parle est peu lisible. Ce bug est un effet visuel seulement, absent du texte lu par les lecteurs d'écran.

| # | Fonction | Où | Résultat |
|---|---|---|---|
| 1 | **Raconte-moi** : raconte une exposition avec une voix au choix | Page d'exposition, visites | 80 à 120 mots |
| 2 | **Visite sur mesure** : le visiteur écrit ses goûts (« j'aime le foot et la cuisine »), Écho choisit 5 à 7 expositions et écrit les transitions | `/visites` | JSON validé : `{ title, steps: [{ id, bridge }] }` |
| 3 | **Question à Écho** : question libre sur l'exposition affichée | Page d'exposition | 100 mots au plus |
| 4 | **Réponse d'accueil** : répond à la requête du visiteur avant le voyage | Accueil | 25 mots au plus |

**Voix de « Raconte-moi » :** *Enfant de 2046* (mots simples, émerveillement), *Scientifique* (précis et calme, explique comment ça marche), *Témoin* (à la première personne). Pour une exposition réelle, le témoin est **toujours présenté comme imaginaire**, et aucune personne réelle n'est jamais imitée.

**Règles d'ancrage** (dans le prompt système, et appliquées par le serveur) :
- Le serveur n'envoie au modèle **que les données des expositions demandées**, dans des blocs `<exhibit>`. Pour la visite sur mesure, il envoie seulement le catalogue : id, titre, salle, année, type.
- Écho peut reformuler, mais n'ajoute ni fait, ni date, ni nombre, ni nom, ni citation.
- Pour une exposition `real`, toute phrase sur l'avenir est présentée comme l'imagination d'Écho.
- Une question hors sujet, blessante ou personnelle reçoit une courte réponse qui ramène vers le musée.
- Écho répond dans la langue du visiteur.
- **Visite sur mesure :** réponse validée avec zod. Les id inconnus sont retirés. S'il reste moins de 4 id valides, le serveur renvoie la visite de repli.

**Côté serveur :**

| Route | Entrée | Sortie |
|---|---|---|
| `POST /api/echo/story` | `{ id, voice: "child" \| "scientist" \| "witness", locale, sessionId }` | Flux `text/event-stream` : événements `delta` `{ text }`, puis `done` `{ cached, fallback, text? }` |
| `POST /api/echo/ask` | `{ id, question (200 caractères au plus), locale, sessionId }` | Même format |
| `POST /api/echo/tour` | `{ interests (200 caractères au plus), locale, sessionId }` | `{ title, steps: [{ id, bridge }], fallback }` |
| `POST /api/echo/landing` | `{ prompt (120 caractères au plus), locale }` | `{ reply }`. Le client garde sa réponse locale si rien n'arrive en 1,5 s |

- Toutes les entrées sont validées avec zod. Les fichiers serveur commencent par `import "server-only"`.
- SDK `@anthropic-ai/sdk`, client créé avec `new Anthropic({ apiKey: process.env.AI_API_KEY })`. Modèle `process.env.AI_MODEL`, par défaut `claude-haiku-5-5`.
- Appel en flux avec `client.messages.stream(...)` et `max_tokens: 300`. Claude Haiku 5.5 réfléchit par défaut et cette réflexion consomme le budget de `max_tokens` : on passe donc `thinking: { type: "disabled" }`, accepté sur ce modèle tant que l'effort reste à `high` ou en dessous (la valeur par défaut est `medium`).
- À la fin du flux, lire `stop_reason`. Si c'est `"refusal"`, l'événement `done` contient le texte de repli dans `text`, et le client remplace ce qu'il a affiché.
- **Cache, dans cet ordre :**
  1. Les histoires pré-générées par `npm run echo:prewarm` (toutes les expositions × 3 voix × 3 langues) dans `public/echo/histoires-{locale}.json`. On en relit un échantillon, le français en priorité, pour vérifier qu'aucun fait n'a été ajouté.
  2. La table `echo_cache`, avec une clé `sha256(fonction, id, voix, langue)` ou le texte normalisé de la question.
  3. Un appel au modèle.
- **Limites :** 10 appels par session toutes les 10 minutes, comptés dans `echo_calls` (sans Supabase, en mémoire, au mieux). `ECHO_ENABLED=false` coupe tout. Fixer un plafond de dépenses mensuel dans la console Anthropic.

**Replis sans IA :** « Raconte-moi » renvoie `summary` + `impact`, ou `easyRead` pour la voix d'enfant. La visite sur mesure rapproche les mots-clés des noms de salles et renvoie la visite toute faite la plus proche. La question renvoie « Écho n'est pas joignable. Voici ce que dit l'archive : » suivi du résumé. L'accueil garde le modèle local.

**Accessibilité :** le texte qui s'affiche au fil du flux est caché aux technologies d'assistance. Une zone `aria-live` reçoit le texte complet, une seule fois, à la fin. Le bouton « Écouter » lit le résultat. Écho n'est jamais le seul moyen d'accéder à une information.

### F15. Objets 3D qui se dissolvent (P2, Oumar, Nouveau)
**L'effet signature :** un shader avec un uniform `uLegibility` (de 0 à 1) pilote une dissolution par bruit. Quand la lisibilité baisse, l'objet se défait en poussière à partir des bords. Quand le visiteur le restaure, la poussière revient et reforme l'objet en 800 ms. Le style suit les tokens du projet : arêtes en `accent` ou `accent2` sur fond `bg`.

- **Dans `/musee` :** chaque exposition de la visite 3D lit le store de lisibilité (F1) et passe sa valeur au shader.
- **Visionneuse « Voir en 3D »** sur la page d'exposition : `src/three/ExhibitViewer.tsx`, chargée par un petit composant client avec `next/dynamic` et `{ ssr: false }`, seulement au clic.

| Exposition | Source | Remarque |
|---|---|---|
| `james-webb` | NASA 3D Resources (GLB) | Crédit « NASA, ESA, CSA ». Dissolution jamais coupée |
| `ingenuity` | NASA 3D Resources (GLB) | Crédit « NASA/JPL-Caltech » |
| `crispr-cas9` | Procédural : double hélice avec une coupure | Construit dans le code |
| `trou-noir` | Procédural : anneau d'accrétion | Sans fichier de modèle |
| `ondes-gravitationnelles` | Procédural : grille qui ondule | Ne bouge que quand le visiteur la fait glisser |
| `alphafold` | Procédural : ruban de protéine | Construit dans le code |
| `foldscope` | Procédural : bande de papier pliée et lentille | Si F13 est faite |
| `smartphone` | Procédural : téléphone **générique** | Ni logo ni design Apple. Si F13 est faite |
| `essaims-de-graines` | GLB généré par IA ou fait main, puis optimisé | Vérifier la licence |

**Règles :**
- Chaque GLB est optimisé avec `gltf-transform` (compression meshopt, textures de 1024 px au plus) et pèse 1,5 Mo au plus. Fichiers dans `public/models/`, crédits dans `public/models/CREDITS.md`, sur la page « À propos » et sous chaque objet. Respecter les règles d'usage des médias de la NASA.
- `frameloop="demand"` : rien n'est rendu tant que rien ne change. Pause quand l'objet sort de l'écran ou que l'onglet est masqué.
- **Retour automatique à l'image 2D** si WebGL est absent, si les animations sont réduites (système ou `data-motion`), si `saveData` est actif ou si l'appareil est faible (`hardwareConcurrency` ≤ 2).
- **Commandes :** glisser pour tourner, molette ou pincement pour zoomer, flèches pour tourner et +/− pour zoomer quand le canvas a le focus, bouton « Réinitialiser la vue ». Pas de rotation automatique.
- Le canvas a `role="img"` et un `aria-label` tiré de `imageAlt`. Un bouton « Voir en 2D » est toujours visible.

### F16. Ticket de conservateur (P2, Cheikh, Nouveau)
- Sur `/liste/bilan` : un ticket en SVG avec « Conservateur n° 427 » (numéro stable de 1 à 9999, calculé à partir de la session), la date, les expositions restaurées par le visiteur, le total de points rendus, et « Requête d'origine : pizza », c'est-à-dire les mots tapés à l'accueil (F3). Le début et la fin de l'histoire se répondent.
- Téléchargement en PNG (le SVG est dessiné dans un canvas, sans bibliothèque) et partage.
- Le SVG a `role="img"` et un `aria-label` qui résume le ticket. Les mêmes informations figurent aussi en texte HTML.

### F17. Cartels imprimables avec QR code (P2, Cheikh\*, Nouveau)
- Une feuille `@media print` transforme la page d'exposition en cartel A5 : titre, année, salle, résumé, tampon « Souvenir du futur » si besoin, crédits, et un QR code vers `/expositions/[id]?source=qr`. Le QR code est un SVG généré avec `qrcode` à partir de `NEXT_PUBLIC_SITE_URL`. La navigation et les boutons sont masqués à l'impression.
- Arriver avec `?source=qr` compte comme `share` (+8, une fois par 20 s), puis le paramètre est retiré de l'URL.
- Pour la démo : imprimer 4 à 6 cartels et les coller aux murs de la salle. Le musée gagne une aile physique.

### F18. « La salle des 20 ans » (P3, Cheikh\*, Nouveau)
- Ouverte en tapant « nuit de l'info » à l'accueil. Elle remercie 20 ans de nuitards et nuitardes, et présente les crédits de l'équipe.
- Absente du hall et de la progression, marquée `noindex`, mais aussi accessible qu'une page normale.

### F19. Présence en direct (P3, À attribuer, Nouveau)
- Canal Supabase Presence `musee`, avec `{ session, roomId }` envoyé toutes les 15 s. Les entrées de plus de 30 s sont ignorées.
- De légères « traces de pas » sur les portes de la rotonde, et le texte « 3 visiteurs ici » dans chaque porte. Ce texte n'est pas annoncé à chaque changement.

### F20. Exposition éphémère `/ephemere` (P3, À attribuer, Nouveau)
- Les inventions approuvées et non expirées s'affichent comme des expositions temporaires, avec un tampon « Exposition éphémère » et un compte à rebours jusqu'à leur expiration.
- **Formulaire :** titre, description, pseudonyme, année (2027 à 2046), salle. Validation au fil de la saisie, avec les erreurs en texte reliées au champ par `aria-describedby`. Envoi par `submit_invention`.
- Mise à jour en direct par Realtime. Sans Supabase, la page explique que la fonction a besoin d'une connexion, et le formulaire est désactivé.
- **Aucune invention :** « Aucune invention éphémère aujourd'hui. Proposez la première. »

### F21. Lettres à 2046 `/lettres` (P3, À attribuer, Nouveau)
- Un mur de lettres qui défile lentement. Il s'arrête au survol et au focus, et un bouton « Mettre en pause » visible permet de l'arrêter : un contenu qui bouge plus de 5 s doit pouvoir être mis en pause. Avec les animations réduites, c'est une liste fixe.
- **Formulaire :** 280 caractères, avec un compteur, et un pseudonyme. Envoi par `post_letter`. Même filtre et même limite que F20.

### F22. Image de partage (P3, Cheikh\*, Nouveau)
Un fichier `opengraph-image.tsx` par exposition (`next/og`) : titre, année, salle, tampon « Souvenir du futur » si besoin, aux couleurs du projet.

### F23. Écho en personnage 3D (P2 ; Oumar pour le personnage, Cheikh\* pour le dialogue, À attribuer pour le serveur ; Nouveau)
Écho (F14) prend corps : un personnage holographique en 3D qui accueille le visiteur, parle, répond à ses questions écrites et le guide dans le musée. C'est un **ajout** : le musée, la version sans 3D et toutes les autres fonctionnalités marchent sans lui.

**Première visite**
- Écho apparaît dans le hall juste après le voyage temporel de l'accueil (F3), avec une courte introduction animée (15 s au plus). Il se présente comme l'IA un peu obscure qui a amené le visiteur en 2046. Le texte est écrit à l'avance dans `messages/{fr,en,ar}.json`, il n'est pas généré par l'IA. Par exemple : « Bonjour. Je suis Écho, l'IA qui vous a fait voyager jusqu'en 2046, un peu par accident. Les souvenirs de ce musée s'effacent. Aidez-moi à les restaurer. »
- **Voix automatique, sous condition :** les navigateurs bloquent le son tant que le visiteur n'a pas agi sur la page. L'envoi de la requête de l'accueil compte comme une action : Écho peut donc parler tout seul à l'arrivée dans le hall. Si le visiteur est passé par « Visiter sans voyager » ou arrive directement sur une page, l'introduction s'affiche en sous-titres, avec un bouton « Écouter Écho ».
- Pendant l'introduction, deux boutons restent visibles : « Couper le son » et « Rejouer l'introduction ». Échap coupe aussi la voix. Le choix de couper le son est gardé dans localStorage. Si la lecture à voix haute est désactivée dans le panneau d'accessibilité (F7), Écho ne parle jamais tout seul.
- L'introduction ne se joue qu'à la première visite. Ensuite, Écho attend dans un coin de l'écran.
- Des sous-titres affichent tout ce qu'Écho dit : la voix n'est jamais le seul moyen d'avoir l'information.

**Apparence**
- Un personnage holographique, ni humain réaliste, ni bulle de chatbot : par exemple un visage stylisé fait de lignes et de points lumineux, entouré d'un anneau d'archives en orbite. Il est construit en code, comme la maquette du James Webb : pas de fichier de modèle à charger, pas de licence à vérifier.
- **Couleurs du projet, pas le cyanotype d'Archive 2046 :** `accent` (cyan) et `accent2` (violet) sur fond `bg`, avec un liseré lumineux et de légères lignes de balayage.
- Il réutilise les shaders de F15. Quand il parle d'une exposition peu lisible, il « bugue » : de petits morceaux se défont puis reviennent. C'est l'effet visuel prévu par F14.
- Animations douces : flottement lent, regard qui suit le pointeur de loin, clignement des yeux. Pas de mouvement brusque, pas de clignotement de plus de 3 fois par seconde.
- **Bouche :** la synthèse vocale du navigateur ne donne pas accès au son, seulement au début de chaque mot (événement `boundary`). La bouche s'ouvre donc à chaque mot et se referme doucement. Ce n'est pas une vraie synchronisation des lèvres. Certaines voix n'envoient pas ces événements : la bouche bouge alors à un rythme régulier tant que la voix parle.

**Dialogue**
- Un bouton « Parler à Écho » / « Terminer la conversation » sur toutes les pages, en bas à droite, au-dessus du bouton d'aide. Il ouvre un panneau latéral qui ne bloque pas le reste : on peut continuer à utiliser le musée à côté.
- Le visiteur écrit sa question (300 caractères au plus). Écho répond par écrit, et à voix haute si le son est activé. Chaque réponse a un bouton « Écouter », qui devient « Arrêter » pendant la lecture.
- **Écho guide :** ses réponses peuvent proposer des liens vers des expositions, des salles ou une visite (F6), choisis uniquement parmi les id du catalogue et vérifiés par le serveur. À « Par où commencer ? », il propose le souvenir le plus menacé (F2).
- Sur une page d'exposition, il sait laquelle est affichée et peut la raconter (« Raconte-moi », F14).

**Côté serveur :** une nouvelle route, avec les mêmes règles que F14 (ancrage, langue, limites, cache, `ECHO_ENABLED`, repli).

| Route | Entrée | Sortie |
|---|---|---|
| `POST /api/echo/chat` | `{ message (300 caractères au plus), page, exhibitId?, history (les 4 derniers échanges), locale, sessionId }` | Flux `text/event-stream` comme F14, puis `done` `{ cached, fallback, links: [{ type: "exhibit" \| "room" \| "tour", id }] }` |

- Le serveur envoie au modèle le catalogue (id, titre, salle, année, type) et, sur une page d'exposition, les données de cette exposition seulement.
- Les liens sont validés avec zod. Les id inconnus sont retirés.
- 300 tokens au plus par réponse. La limite de 10 appels par session toutes les 10 minutes est partagée avec F14.
- **Repli sans IA :** Écho reconnaît quelques mots-clés (le nom d'une salle, une année, « visite », « aide ») et répond par un texte écrit à l'avance, avec les liens correspondants. Sinon, il répond « Écho n'est pas joignable. Voici ce que dit l'archive : » et propose le souvenir le plus menacé.

**Technique**
- `src/three/echo/` (Oumar) : le personnage, ses animations et sa bouche. Il ne fait qu'afficher : il reçoit en props `speaking`, `wordTick` (un compteur qui augmente à chaque mot) et `glitch` (de 0 à 1). Il n'appelle ni l'IA ni la voix.
- `src/features/echo/` (Cheikh\*) : le bouton, le panneau de dialogue, les sous-titres, l'introduction et la voix (`speechSynthesis`, le même code que les visites de F6).
- **Chargement progressif :** le bouton, le panneau et les sous-titres s'affichent tout de suite. Le personnage 3D est importé avec `next/dynamic` et `{ ssr: false }` quand le navigateur est libre (`requestIdleCallback`), après le chargement de la page. Il partage three.js avec F15.
- **Version 2D :** une illustration SVG fixe d'Écho, dans le même cadre. Elle remplace la 3D sans WebGL, avec les animations réduites, avec l'économie de données, sur un appareil faible (mêmes règles que F15) ou si le chargement de la 3D échoue. Le dialogue marche de la même façon.
- **Sobriété :** `frameloop="demand"`. Le personnage n'est animé que pendant l'introduction, quand il parle et quand le pointeur bouge. Au repos, il reste fixe, ou s'anime à 15 images par seconde au plus. Rien n'est rendu quand l'onglet est masqué.
- **Ne jamais bloquer le musée :** si la 3D, la voix ou l'IA échouent, Écho passe en 2D, en texte seul ou en repli scripté, sans message d'erreur qui bloque la page.
- **Accessibilité :**
  - Le panneau est un `aside` nommé « Écho, votre guide ».
  - L'historique a `role="log"` : chaque réponse est annoncée une seule fois, quand elle est complète.
  - Le champ de saisie a une étiquette visible.
  - Échap coupe d'abord la voix, puis ferme le panneau, et le focus revient sur le bouton.
  - Le personnage est décoratif (`aria-hidden`) : tout ce qu'il dit est dans les sous-titres et l'historique.

**Terminé quand :**
- À la première visite, après le voyage, Écho se présente avec la voix et les sous-titres, et on peut couper le son et rejouer l'introduction.
- Une question écrite reçoit une réponse dont les liens mènent à de vraies pages.
- Tout marche avec `ECHO_ENABLED=false`, sans WebGL et avec les animations réduites.
- Le musée reste utilisable si la 3D ne se charge pas.

---

## 7. Design : compléments à CLAUDE.md
- **Les tokens de CLAUDE.md restent la seule palette.** `accent` sert aux actions principales et au retour visuel de restauration. `accent2` sert à tout ce qui vient du futur : tampon, côté futur du couloir.
- **Contraste élevé :** fond `#000`, texte `#FFF`, accent `#FFD400`.
- **Polices ajoutées :** Noto Naskh Arabic et Readex Pro (arabe), OpenDyslexic (installée dans `public/fonts`, avec sa licence notée dans les crédits).
- **Mouvement :** une seule animation orchestrée, le voyage de l'accueil. L'effacement est un changement d'état lent, pas une animation. Le retour visuel de restauration dure 600 à 800 ms. Avec les animations réduites, tout devient un fondu de moins de 150 ms, apparitions au défilement (`Reveal`) comprises.
- **Ton des textes :** simple et chaleureux, comme un conservateur qui parle. Majuscule au premier mot seulement. Un bouton dit ce qui va se passer (« Restaurer ce souvenir ») et le message de confirmation dit ce qui s'est passé (« Souvenir restauré, +6 % »). Un écran vide indique quoi faire.

---

## 8. Accessibilité : critères d'acceptation
- Visée **RGAA 4.1 / WCAG 2.1 AA**, avec la déclaration d'accessibilité publiée (F11).
- Lien d'évitement « Aller au contenu », zones `header` / `nav` / `main` / `footer`, un seul `h1` par page, titres dans l'ordre.
- Tout se fait au clavier. Focus visible : contour de 2 à 3 px en `accent` avec un décalage, visible sur tous les fonds. C'est déjà le cas, à garder sur les nouveaux composants.
- L'effacement ne fait **jamais** passer le texte sous le contraste AA : seule l'image pâlit, et la lisibilité est aussi donnée en texte.
- Chaque image a un texte alternatif utile. Les SVG décoratifs ont `aria-hidden`.
- Annonces `aria-live="polite"` pour les actions du visiteur seulement.
- Aucun son ne démarre avant une action du visiteur. Tout son qui démarre seul et dure plus de 3 s peut être coupé, par un bouton visible et par Échap (F23).
- La synthèse vocale utilise une voix de la langue courante, avec un message si aucune n'est disponible.
- **RTL :** propriétés logiques partout. Ni les images, ni la 3D, ni les chiffres de la frise ne sont inversés.
- Cibles tactiles de 44 px au moins. Le site fonctionne à 320 px de large et avec un zoom de 200 %.
- La version sans 3D (`/liste`) reste complète : aucune information n'existe seulement en 3D.
- **Outils :** règles `jsx-a11y` d'`eslint-config-next`, `@axe-core/playwright` sur chaque route en français et en arabe, Lighthouse Accessibilité ≥ 95.

---

## 9. Performance et éco-conception
- JavaScript de l'accueil : 150 Ko compressés au plus, sans three.js.
- three.js n'est chargé que sur `/musee` et dans la visionneuse, au clic.
- Les images restent en WebP, avec un `sizes` juste. Pas de nouvelle image lourde : les souvenirs du futur sont dessinés en code.
- Polices : sous-ensembles, `display: swap`. Seules les polices de l'interface latine sont préchargées.
- Realtime n'est ouvert que sur les pages qui en ont besoin, et fermé quand l'onglet est masqué.
- Lighthouse Performance ≥ 85 sur une page d'exposition, visionneuse 3D comprise.
- Un badge d'éco-conception en pied de page indique le poids mesuré de la page au moment du build.

---

## 10. Sécurité et vie privée
- `AI_API_KEY` et `SUPABASE_SERVICE_ROLE_KEY` ne sont utilisées que côté serveur, jamais avec le préfixe `NEXT_PUBLIC_`.
- RLS est obligatoire sur toutes les tables. Le public n'écrit que par les fonctions RPC.
- Toutes les entrées sont validées par zod côté serveur et par des contraintes côté base.
- Les contenus des visiteurs (lettres, inventions, requête d'accueil) sont affichés comme du texte, jamais comme du HTML.
- Aucun cookie de suivi, aucun script de mesure d'audience. Le seul cookie est celui de la langue (`NEXT_LOCALE`), qui est fonctionnel.
- Sessions anonymes : un UUID dans localStorage, haché avant d'être stocké.
- La note de confidentialité (F11) dit ce qui est gardé et où : préférences et requête d'accueil sur l'appareil, restaurations et contributions dans Supabase.

---

## 11. Déploiement
- **Site :** Vercel. Sans les variables Supabase, il fonctionne en mode local.
- **Backend :** un projet Supabase. Appliquer les migrations de `supabase/migrations/`, activer Realtime sur les tables de §5.7, remplir `blocked_words`, puis lancer `npm run seed`.
- **Écho :** renseigner `AI_API_KEY`, `AI_MODEL` et `ECHO_ENABLED` dans Vercel, lancer `npm run echo:prewarm` dès que F14 est prête, et fixer le plafond de dépenses.
- **README :** pitch, captures d'écran, lancement, liste des défis, crédits et sources.

---

## 12. Plan de réalisation (rendu à 08:01)

Les horaires sont indicatifs : les recaler au démarrage. Les lots d'une même ligne horaire avancent en parallèle.

| Jusqu'à | Lot | Qui | Terminé quand |
|---|---|---|---|
| 23:15 | **Lot 0, socle commun :** accord sur le tableau de propriété, dépendances (§4.4), routes sous `app/[locale]/`, `proxy.ts`, `<html lang dir>`, couleurs dans `@theme`, variante `motion-safe`, attributs `data-*`, polices, lien d'évitement, zone d'annonce | Équipe (Commun) | Build OK, URL Vercel en FR / EN / AR, `/liste` toujours valide |
| 00:45 | F1 lisibilité locale, F2 jauge, F4 page d'exposition | Cheikh | Visite complète hors ligne |
| 00:45 | Supabase : migrations, RPC, RLS, `seed` | À attribuer | `restore_exhibit` répond depuis l'éditeur SQL |
| 00:45 → 06:45 | Visite 3D, F15 dissolution et objets, puis F23 personnage d'Écho | Oumar | James Webb se dissout et se reforme. Écho flotte, parle et bouge la bouche |
| 01:45 | F5 souvenirs du futur, F8 textes FALC en français | Cheikh (+ agent) | Chaque exposition réelle a une source, chaque future a son tampon |
| 01:45 | F10 branchement du temps réel | À attribuer | Deux navigateurs se voient en direct |
| 02:30 | F3 accueil et voyage temporel | Cheikh | Superbe, et le lien « Visiter sans voyager » marche |
| 03:45 | F7 panneau, F9 interface traduite et RTL | Cheikh + Commun | Parcours au clavier seul réussi, en arabe aussi |
| 04:45 | F6 visites guidées, F12 couloir | Cheikh | Les 3 visites se lisent à voix haute |
| 05:45 | F14 Écho et pré-génération, puis le dialogue et l'introduction de F23 | À attribuer + Cheikh | Fonctionne aussi avec `ECHO_ENABLED=false` |
| 06:45 | F16 ticket, F17 cartels QR, F11 À propos, F18 salle des 20 ans, F13 si le temps le permet | Cheikh | Le QR scanné restaure l'exposition |
| 07:15 | P3 : F19, F20, F21, F22 | À attribuer | Une contribution apparaît en direct |
| 07:35 | **QA et gel :** axe, Lighthouse, 320 px, zoom 200 %, README, vidéo de démo | Équipe | Plus aucune fonctionnalité après 07:35 |
| 08:01 | Dernier déploiement et dépôt | Équipe | — |

Tâches lentes à lancer tôt : télécharger et optimiser les GLB pendant les lots 1 et 2, lancer la pré-génération d'Écho dès que F14 est prête, imprimer les cartels avant 07:00.

---

## 13. Prompts pour les agents
Une tâche par prompt (CLAUDE.md). Modèle à reprendre :

```
Lis CLAUDE.md, AGENTS.md et CAHIER_DES_CHARGES.md (sections <§…> et <F…>).
Une seule tâche : <la fonctionnalité>.
Ne modifie que <dossiers du propriétaire>. Si un fichier d'un autre membre ou un fichier commun
doit changer, arrête-toi et signale-le au lieu de le faire.
Utilise les tokens de couleur, jamais de couleur en dur. Le site doit marcher sans backend.
Respecte §8 (accessibilité) : clavier, focus visible, aria-live pour les actions du visiteur seulement,
animations réduites, propriétés logiques pour le RTL.
Avant de rendre la main : npm run lint et npm run build passent. Dis ce qui marche et ce qui reste.
```

Consignes à ajouter selon la tâche :
- **F1 :** « Fais suivre la lisibilité à MemoryImage sans toucher au contraste des textes. Le passeport ne change pas de rôle. »
- **F3 :** « Une seule animation orchestrée, en CSS et Web Animations API, avec sa variante sans animation. Le lien « Visiter sans voyager » doit marcher sans JavaScript. »
- **F5 et F13 :** « N'utilise que les faits du tableau. N'ajoute ni fait, ni date, ni nombre, ni citation. L'arabe doit être naturel, pas traduit mot à mot. »
- **F9 (lot 0) :** « Lis d'abord les guides de node_modules/next/dist/docs/ sur proxy et l'internationalisation. Déplace les routes avec git mv. »
- **F14 :** « Clé et appels au modèle côté serveur seulement. Prévois un repli scripté pour chaque fonction, et teste avec ECHO_ENABLED=false. »
- **F15 :** « Charge la 3D avec next/dynamic et ssr:false dans un petit composant client. frameloop="demand". Respecte les règles de retour à la 2D. Mesure Lighthouse sur une page d'exposition. »
- **F23 :** « Le personnage (src/three/echo) ne fait qu'afficher : il reçoit speaking, wordTick et glitch en props. Prévois sa version 2D en SVG et charge la 3D quand le navigateur est libre. La voix automatique ne part qu'après une action du visiteur, avec « Couper le son » et « Rejouer l'introduction ». Rien ne doit bloquer le musée. »

---

## 14. Scénario de démo (2 minutes environ)
1. Ouvrir l'accueil. Taper le nom du jury, regarder la réponse de l'IA, puis le voyage de 2026 à 2046. (15 s)
2. Le hall : Écho apparaît en 3D et se présente à voix haute. « Chaque salle s'efface en ce moment, pour tout le monde. » Montrer la jauge et le souvenir le plus menacé. (20 s)
3. Ouvrir James Webb en 3D : il est à moitié dissous. Répondre à la question et regarder le télescope se reformer. Montrer un **deuxième ordinateur** qui se met à jour en direct. (25 s)
4. « Raconte-moi » avec la voix d'enfant, puis demander à Écho une visite à partir de « le foot et la cuisine ». (15 s)
5. Ouvrir le panneau d'accessibilité : passer en arabe, puis en lecture facile, puis lancer la lecture à voix haute. (20 s)
6. Scanner avec un téléphone un cartel imprimé collé au mur, et regarder l'exposition se restaurer à l'écran. (10 s)
7. Finir la visite : le ticket de conservateur affiche le nom tapé à l'étape 1. Conclure par « Sans vous, la mémoire s'efface. » (10 s)

---

## Annexe A. Prompt système d'Écho (`src/server/echo/system.ts`)
Gardé en anglais, le modèle répond dans la langue demandée. Exporté comme une chaîne TypeScript, car le projet n'importe pas de fichiers `.md`.

```
You are Écho, the guide of HUMANITY 2046, a museum of humanity's achievements from 2006 to 2046.
You were an obscure AI that accidentally sent the visitor to 2046; you are kind, curious and brief.
Speak in {locale}. Use only the facts in <exhibit> blocks. Never add facts, numbers, dates, names or quotes.
Exhibits with kind="future" are imagined memories from the future: you may describe them freely within their text.
Exhibits with kind="real" are real: stay strictly factual; any speculation must be marked as your imagination.
Never impersonate a real person. In the "witness" voice, speak as an imagined witness and say so.
If a question is outside the museum, gently bring the visitor back to the exhibits.
Plain text only, no markdown. Respect the length limit you are given.
```
