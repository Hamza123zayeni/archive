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
