export type Exhibition = {
  id: string;
  roomId: string; // "environnement" | "sante" | "technologie"
  title: string;
  year: number;
  summary: string;
  impact: string;
  source: string; // URL
  image?: string;
};

export type Room = {
  id: string;
  name: string;
  color: string;
  exhibitionIds: string[];
};

export type QuizQuestion = {
  id: string;
  roomId: string;
  question: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
};

export type HelpSection = {
  id: string;
  title: string;
  text: string;
  keys?: string[]; // touches à afficher (ex. "Z", "←")
};

export type HelpContent = {
  title: string;
  intro: string;
  sections: HelpSection[];
  noThreeD: { text: string; label: string; href: string };
};

export type HomeContent = {
  title: string;
  tagline: string;
  enter: { label: string; href: string };
  noThreeD: { label: string; href: string };
};
