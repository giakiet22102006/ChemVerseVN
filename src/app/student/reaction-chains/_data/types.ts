export type ChainCategory = "ALL" | "GRADE_10" | "GRADE_11" | "GRADE_12" | "ORGANIC" | "INORGANIC";

export interface PracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ReactionStep {
  stepIndex: number;
  fromName: string;
  fromFormula: string;
  toName: string;
  toFormula: string;
  conditionLabel: string;
  balancedEquation: string;
  conditions: string;
  reactionType: string;
  phenomenon: string;
  practiceQuestion: PracticeQuestion;
}

export interface ChainNode {
  formula: string;
  name: string;
  state: string;
}

export interface ReactionChain {
  id: string;
  title: string;
  shortTitle: string;
  category: "HỮU CƠ" | "VÔ CƠ";
  grade: 10 | 11 | 12;
  colorAccent: string;
  description: string;
  mysteryMaskIndex?: number; // Vị trí chất bị ẩn danh thành [X] trong chế độ thử thách
  nodes: ChainNode[];
  steps: ReactionStep[];
}

export interface MysteryOption {
  formula: string;
  name: string;
}

export interface ActiveMysteryData {
  targetNode: ChainNode;
  prevNode: ChainNode | null;
  nextNode: ChainNode | null;
  incomingStep?: ReactionStep;
  outgoingStep?: ReactionStep;
  options: MysteryOption[];
}
