import type { Exhibition } from "../types";

export const exhibitions: Exhibition[] = [
  // ── Environnement ──────────────────────────────────────────────
  {
    id: "accord-de-paris",
    roomId: "environnement",
    title: "L'Accord de Paris",
    year: 2015,
    summary:
      "Le 12 décembre 2015, lors de la COP21, 196 parties adoptent le premier accord universel sur le climat. Objectif : contenir le réchauffement nettement sous 2 °C et poursuivre les efforts pour le limiter à 1,5 °C.",
    impact:
      "Chaque pays doit désormais publier et renforcer tous les cinq ans ses engagements de réduction d'émissions : le climat devient un sujet de suivi permanent pour presque toute la planète.",
    source: "https://unfccc.int/process-and-meetings/the-paris-agreement",
    image: "/images/expositions/accord-de-paris.webp",
    imageAlt: "La tour Eiffel illuminée en vert pendant la COP21, à Paris",
    imageCredit: {
      author: "Yann Caradec",
      license: "CC BY-SA 2.0",
      source:
        "https://commons.wikimedia.org/wiki/File:-COP21_-_Human_Energy_%C3%A0_la_Tour_Eiffel_%C3%A0_Paris_-_-climatechange_(23205089919).jpg",
    },
  },
  {
    id: "kunming-montreal",
    roomId: "environnement",
    title: "Le cadre mondial pour la biodiversité",
    year: 2022,
    summary:
      "En décembre 2022, à la COP15, les pays adoptent le cadre mondial de Kunming-Montréal : 23 cibles pour stopper et inverser la perte de biodiversité, dont la protection d'au moins 30 % des terres et des mers d'ici 2030.",
    impact:
      "Pour la première fois, la protection de la nature reçoit un objectif chiffré et mondial, comme l'Accord de Paris l'a fait pour le climat.",
    source: "https://www.cbd.int/gbf",
    image: "/images/expositions/kunming-montreal.webp",
    imageAlt: "Séance d’adoption du cadre de Kunming-Montréal à la COP15",
    imageCredit: {
      author: "Julian Haber, UN Biodiversity",
      license: "CC BY 2.0",
      source:
        "https://commons.wikimedia.org/wiki/File:22dec19-COP15-Adoption-of-the-Kunming-Montreal-Framework-8881.jpg",
    },
  },
  {
    id: "couche-ozone",
    roomId: "environnement",
    title: "La couche d'ozone se reconstitue",
    year: 2023,
    summary:
      "En janvier 2023, le groupe d'experts soutenu par l'ONU confirme que près de 99 % des substances qui détruisent l'ozone ont été éliminées grâce au Protocole de Montréal. La couche d'ozone devrait retrouver son état de 1980 d'ici quatre décennies environ.",
    impact:
      "La preuve qu'un accord mondial peut réparer un problème planétaire. En bonus, l'élimination de ces gaz aide aussi à limiter le réchauffement climatique.",
    source:
      "https://wmo.int/news/media-centre/ozone-layer-recovery-track-helping-avoid-global-warming-05degc",
    image: "/images/expositions/couche-ozone.webp",
    imageAlt: "Carte satellite du trou de la couche d’ozone au-dessus de l’Antarctique en 2024",
    imageCredit: {
      author: "NASA",
      license: "Domaine public",
      source:
        "https://commons.wikimedia.org/wiki/File:Ozone_Hole_2024_Update.webp",
    },
  },
  {
    id: "traite-haute-mer",
    roomId: "environnement",
    title: "Le traité sur la haute mer",
    year: 2026,
    summary:
      "Adopté en 2023, l'accord sur la haute mer (BBNJ) entre en vigueur le 17 janvier 2026, après avoir dépassé les 60 ratifications. Il protège la biodiversité des eaux internationales, qui couvrent près des deux tiers de l'océan.",
    impact:
      "La haute mer, longtemps sans règles communes, peut désormais accueillir des aires marines protégées décidées collectivement.",
    source: "https://news.un.org/en/story/2026/01/1166762",
    image: "/images/expositions/traite-haute-mer.webp",
    imageAlt: "Un requin-baleine nage en pleine mer, la bouche ouverte",
    imageCredit: {
      author: "Matthew T. Rader",
      license: "CC BY-SA 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Whale_Shark_(Rhincodon_typus)_with_open_mouth_in_La_Paz,_Mexico.jpg",
    },
  },

  // ── Santé ──────────────────────────────────────────────────────
  {
    id: "crispr-cas9",
    roomId: "sante",
    title: "Les ciseaux génétiques CRISPR-Cas9",
    year: 2012,
    summary:
      "En 2012, Emmanuelle Charpentier et Jennifer Doudna montrent qu'on peut utiliser CRISPR-Cas9 pour couper l'ADN à un endroit précis. Elles reçoivent le prix Nobel de chimie en 2020.",
    impact:
      "Modifier un gène devient rapide et peu coûteux. Les premiers traitements issus de CRISPR, contre des maladies du sang, sont approuvés en 2023.",
    source: "https://www.nobelprize.org/prizes/chemistry/2020/summary/",
    image: "/images/expositions/crispr-cas9.webp",
    imageAlt: "Modèle 3D de la protéine Cas9 accrochée à un brin d’ADN",
    imageCredit: {
      author: "Thomas Splettstoesser (scistyle.com)",
      license: "CC BY-SA 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Cas9_5AXW.png",
    },
  },
  {
    id: "polio-afrique",
    roomId: "sante",
    title: "L'Afrique libérée de la polio sauvage",
    year: 2020,
    summary:
      "Le 25 août 2020, la Région africaine de l'OMS est certifiée exempte de poliovirus sauvage, quatre ans après le dernier cas détecté au Nigeria.",
    impact:
      "Le fruit de décennies de vaccination, jusque dans les villages les plus isolés. Plus de 90 % de la population mondiale vit désormais dans des régions libérées de la polio sauvage.",
    source:
      "https://www.who.int/news/item/25-08-2020-global-polio-eradication-initiative-applauds-who-african-region-for-wild-polio-free-certification",
    image: "/images/expositions/polio-afrique.webp",
    imageAlt: "Un enfant reçoit des gouttes de vaccin contre la polio au Nigeria",
    imageCredit: {
      author: "Asap_Kamal",
      license: "CC BY-SA 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Polio_Vaccination_in_Nigeria.jpg",
    },
  },
  {
    id: "vaccins-arnm",
    roomId: "sante",
    title: "Les vaccins à ARN messager",
    year: 2020,
    summary:
      "Fin 2020, moins d'un an après l'apparition de la COVID-19, les premiers vaccins à ARN messager sont autorisés. Ils reposent sur les travaux de Katalin Karikó et Drew Weissman, prix Nobel de médecine 2023.",
    impact:
      "Un record de vitesse pour un vaccin, et une technologie que l'on peut adapter rapidement à de nouvelles maladies.",
    source: "https://www.nobelprize.org/prizes/medicine/2023/summary/",
    image: "/images/expositions/vaccins-arnm.webp",
    imageAlt: "Un flacon de vaccin contre la COVID-19",
    imageCredit: {
      author: "Whispyhistory",
      license: "CC0",
      source:
        "https://commons.wikimedia.org/wiki/File:COVID-19_vaccine_vial_(2024).jpg",
    },
  },
  {
    id: "vaccin-paludisme",
    roomId: "sante",
    title: "Le premier vaccin contre le paludisme",
    year: 2021,
    summary:
      "Le 6 octobre 2021, l'OMS recommande pour la première fois un vaccin contre le paludisme, le RTS,S, pour les enfants vivant dans les zones où la maladie circule beaucoup.",
    impact:
      "Le paludisme tue surtout de jeunes enfants en Afrique. Ce vaccin, utilisé avec les moustiquaires et les traitements, ajoute une nouvelle arme contre lui.",
    source:
      "https://www.who.int/news/item/06-10-2021-who-recommends-groundbreaking-malaria-vaccine-for-children-at-risk",
    image: "/images/expositions/vaccin-paludisme.webp",
    imageAlt: "Un moustique Anopheles, qui transmet le paludisme, en train de piquer",
    imageCredit: {
      author: "Jim Gathany, CDC",
      license: "Domaine public",
      source:
        "https://commons.wikimedia.org/wiki/File:Anopheles_stephensi.jpeg",
    },
  },

  // ── Technologie ────────────────────────────────────────────────
  {
    id: "boson-de-higgs",
    roomId: "technologie",
    title: "La découverte du boson de Higgs",
    year: 2012,
    summary:
      "Le 4 juillet 2012, le CERN annonce la découverte d'une nouvelle particule au Grand collisionneur de hadrons (LHC) : le boson de Higgs, prédit près de 50 ans plus tôt.",
    impact:
      "Il explique pourquoi les particules ont une masse. Sa découverte complète le Modèle standard de la physique et vaut le prix Nobel 2013 à François Englert et Peter Higgs.",
    source: "https://home.cern/science/physics/higgs-boson",
    image: "/images/expositions/boson-de-higgs.webp",
    imageAlt: "Trajectoires de particules d’une collision candidate au boson de Higgs dans le détecteur CMS",
    imageCredit: {
      author: "CMS Collaboration, CERN",
      license: "CC BY 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:CMS-PHO-EVENTS-2012-007-1.png",
    },
  },
  {
    id: "ondes-gravitationnelles",
    roomId: "espace",
    title: "Les ondes gravitationnelles détectées",
    year: 2015,
    summary:
      "Le 14 septembre 2015, les détecteurs LIGO captent pour la première fois des ondes gravitationnelles, produites par la fusion de deux trous noirs. Einstein les avait prédites un siècle plus tôt.",
    impact:
      "Une nouvelle façon d'observer l'Univers, non plus avec la lumière mais avec les vibrations de l'espace-temps. Prix Nobel de physique 2017.",
    source: "https://www.nobelprize.org/prizes/physics/2017/summary/",
    image: "/images/expositions/ondes-gravitationnelles.webp",
    imageAlt: "Simulation de deux trous noirs sur le point de fusionner",
    imageCredit: {
      author: "NASA Scientific Visualization Studio",
      license: "Domaine public",
      source:
        "https://commons.wikimedia.org/wiki/File:Black_Holes_Vertical_Video_(SVS14793_-_Binary_Black_Hole_Still).jpg",
    },
  },
  {
    id: "alphafold",
    // Pas d’image libre de qualité trouvée : visuel en code (dégradé + pictogramme).
    roomId: "technologie",
    title: "AlphaFold prédit la forme des protéines",
    year: 2020,
    summary:
      "En 2020, l'intelligence artificielle AlphaFold prédit la forme 3D des protéines avec une précision proche des mesures en laboratoire, un problème resté ouvert pendant 50 ans.",
    impact:
      "Les structures de centaines de millions de protéines sont mises à disposition de tous les chercheurs. Prix Nobel de chimie 2024.",
    source: "https://www.nobelprize.org/prizes/chemistry/2024/summary/",
  },
  {
    id: "james-webb",
    roomId: "espace",
    title: "Le télescope spatial James Webb",
    year: 2022,
    summary:
      "Lancé le 25 décembre 2021, le télescope James Webb dévoile ses premières images en juillet 2022. Il observe l'Univers en infrarouge depuis 1,5 million de kilomètres de la Terre.",
    impact:
      "Il voit des galaxies formées peu après le Big Bang et analyse l'atmosphère de planètes autour d'autres étoiles.",
    source: "https://science.nasa.gov/mission/webb/",
    image: "/images/expositions/james-webb.webp",
    imageAlt: "Les « Falaises cosmiques » de la nébuleuse de la Carène vues par le télescope James Webb",
    imageCredit: {
      author: "NASA, ESA, CSA, STScI",
      license: "Domaine public",
      source:
        "https://commons.wikimedia.org/wiki/File:NASA%E2%80%99s_Webb_Reveals_Cosmic_Cliffs,_Glittering_Landscape_of_Star_Birth.jpg",
    },
  },

  // ── Technologie (ajouts) ───────────────────────────────────────
  {
    id: "fusion-nucleaire",
    roomId: "technologie",
    title: "L'ignition de la fusion nucléaire",
    year: 2022,
    summary:
      "Le 5 décembre 2022, au National Ignition Facility (États-Unis), 192 lasers frappent une minuscule capsule de combustible. Pour la première fois, la réaction de fusion libère plus d'énergie (3,15 mégajoules) que celle apportée par les lasers (2,05 mégajoules).",
    impact:
      "C'est la preuve scientifique que la fusion, l'énergie des étoiles, peut produire un gain d'énergie. Il reste un long chemin avant une centrale, mais un verrou étudié depuis plus de 60 ans vient de sauter.",
    source:
      "https://www.energy.gov/articles/doe-national-laboratory-makes-history-achieving-fusion-ignition",
    image: "/images/expositions/fusion-nucleaire.webp",
    imageAlt:
      "La chambre de cible sphérique du National Ignition Facility, hérissée d'instruments",
    imageCredit: {
      author: "Lawrence Livermore National Security",
      license: "CC BY-SA 3.0",
      source:
        "https://commons.wikimedia.org/wiki/File:National_Ignition_Facility%27s_target_chamber.jpg",
    },
  },
  {
    id: "genome-complet",
    roomId: "technologie",
    title: "Le génome humain enfin complet",
    year: 2022,
    summary:
      "Le 31 mars 2022, le consortium Telomere-to-Telomere (T2T) publie la première séquence complète d'un génome humain, sans aucun trou. Le Projet génome humain, achevé en 2003, laissait encore environ 8 % de l'ADN impossible à lire.",
    impact:
      "Les régions enfin déchiffrées, longtemps hors de portée des machines, aident à mieux comprendre la diversité humaine et certaines maladies génétiques.",
    source:
      "https://www.genome.gov/news/news-release/Researchers-generate-the-first-complete-gapless-sequence-of-a-human-genome",
    image: "/images/expositions/genome-complet.webp",
    imageAlt: "Les 23 paires de chromosomes humains rangées côte à côte (caryotype)",
    imageCredit: {
      author: "National Human Genome Research Institute (NHGRI)",
      license: "Domaine public",
      source:
        "https://commons.wikimedia.org/wiki/File:NHGRI_human_male_karyotype.png",
    },
  },

  // ── Espace (ajouts ; James Webb et les ondes gravitationnelles
  //    sont plus haut, déplacés depuis Technologie) ───────────────
  {
    id: "trou-noir",
    roomId: "espace",
    title: "La première image d'un trou noir",
    year: 2019,
    summary:
      "Le 10 avril 2019, la collaboration Event Horizon Telescope dévoile la première image d'un trou noir, au cœur de la galaxie M87, à 55 millions d'années-lumière. Huit radiotélescopes répartis sur la planète ont travaillé ensemble comme un télescope de la taille de la Terre.",
    impact:
      "On voit enfin l'ombre d'un trou noir, telle que la prévoyait la relativité générale d'Einstein. En 2022, la même équipe photographie Sagittarius A*, le trou noir au centre de notre galaxie.",
    source: "https://www.eso.org/public/news/eso1907/",
    image: "/images/expositions/trou-noir.webp",
    imageAlt:
      "Un anneau de lumière orangée autour de l'ombre sombre du trou noir de M87",
    imageCredit: {
      author: "Event Horizon Telescope Collaboration",
      license: "CC BY 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Black_hole_-_Messier_87.jpg",
    },
  },
  {
    id: "ingenuity",
    roomId: "espace",
    title: "Ingenuity vole sur Mars",
    year: 2021,
    summary:
      "Le 19 avril 2021, le petit hélicoptère Ingenuity, arrivé sur Mars avec le rover Perseverance, décolle et vole une quarantaine de secondes. C'est le premier vol motorisé et contrôlé sur une autre planète.",
    impact:
      "Prévu pour cinq vols d'essai, il en réalise 72 jusqu'en janvier 2024. Il ouvre la voie à l'exploration aérienne d'autres mondes.",
    source:
      "https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/",
    image: "/images/expositions/ingenuity.webp",
    imageAlt: "Le petit hélicoptère Ingenuity posé sur le sol rougeâtre de Mars",
    imageCredit: {
      author: "NASA/JPL-Caltech/ASU/MSSS",
      license: "Domaine public",
      source:
        "https://commons.wikimedia.org/wiki/File:Mastcam-Z_Gives_Ingenuity_a_Close-up.jpg",
    },
  },
];
