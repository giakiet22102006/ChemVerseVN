import type { LabExperiment } from "./types";
import { INORGANIC_AND_TITRATION_EXPERIMENTS } from "./experiments-inorganic";
import { ORGANIC_AND_ELECTROCHEM_EXPERIMENTS } from "./experiments-organic-electro";

export * from "./types";
export * from "./physics";

export const EXPERIMENTS: LabExperiment[] = [
  ...INORGANIC_AND_TITRATION_EXPERIMENTS,
  ...ORGANIC_AND_ELECTROCHEM_EXPERIMENTS,
];
