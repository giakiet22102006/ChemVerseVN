export type LabCategory = "all" | "inorganic" | "titration" | "organic" | "electrochem";

export type SensorType = "ph" | "temp" | "balance" | "litmus" | null;

export interface SensorData {
  pH: number;
  tempC: number;
  massG: number;
  litmusColor: string;
  litmusText: string;
}

export interface AiLabAction {
  label: string;
  href: string;
  type?: string;
}

export interface LabExperimentState {
  precipitateMol: number; // 0..1 scale for visual height / metric
  metricValue?: string; // e.g. "pH = 8.3" or "E = 1.10 V"
  precipitateName: string;
  precipitateColor: string;
  solutionColor: string;
  gasBubbles: boolean;
  silverMirror: boolean;
  stageDescription: string;
  currentEquation: string;
  netIonicEquation: string;
}

export interface LabExperiment {
  id: string;
  name: string;
  shortName: string;
  category: "inorganic" | "titration" | "organic" | "electrochem";
  grade: number;
  initialSolution: string;
  initialFormula: string;
  reagent: string;
  reagentFormula: string;
  reagentMaxMol: number;
  reagentUnit?: string;
  initialColor: string;
  initialDescription: string;
  yAxisLabel?: string;
  xAxisLabel?: string;
  calculateState: (reagentMol: number) => LabExperimentState;
  graphPoints: Array<{ x: number; y: number; label?: string }>;
}
