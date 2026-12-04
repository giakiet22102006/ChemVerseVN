export interface RedoxStepSolution {
  originalEquation: string;
  balancedEquation: string;
  netIonicEquation: string;
  reducingAgent: string;
  oxidizingAgent: string;
  oxidationStates: Array<{
    element: string;
    from: string;
    to: string;
    type: "oxi hóa" | "khử";
  }>;
  halfReactions: {
    oxidation: string;
    reduction: string;
    multiplierOx: number;
    multiplierRed: number;
    lcmElectrons: number;
  };
  conservationNotes: string[];
  isBalanced: boolean;
  needsProductInference?: boolean;
  warning?: string;
  coefficients?: number[];
}

export interface ParsedSpecies {
  raw: string;
  formula: string;
  displayFormula: string;
  atoms: Record<string, number>;
  charge: number;
  isGasHint: boolean;
  isPrecipitateHint: boolean;
}

export interface AlgebraicBalanceResult {
  ok: boolean;
  reactants: ParsedSpecies[];
  products: ParsedSpecies[];
  coefficients: number[];
  balancedEquation: string;
  leftAtoms: Record<string, number>;
  rightAtoms: Record<string, number>;
  leftCharge: number;
  rightCharge: number;
  reason?: string;
}
