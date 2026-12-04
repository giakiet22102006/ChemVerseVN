import type { MysteryOption, ReactionChain } from "./types";
import { ORGANIC_CHAINS } from "./chains-organic";
import { INORGANIC_CHAINS } from "./chains-inorganic";

export * from "./types";
export * from "./utils";

export const REACTION_CHAINS: ReactionChain[] = [
  ...ORGANIC_CHAINS,
  ...INORGANIC_CHAINS,
];

export const MYSTERY_DISTRACTORS: Record<string, MysteryOption[]> = {
  "organic-carb-ester": [
    { formula: "\\ce{CH3CHO}", name: "Ethanal (Acetaldehyde)" },
    { formula: "\\ce{HCOOH}", name: "Methanoic acid" },
    { formula: "\\ce{CH3COOC2H5}", name: "Ethyl ethanoate" },
  ],
  "organic-methane-pvc": [
    { formula: "\\ce{CH2Cl-CH2Cl}", name: "1,2-dichloroethane" },
    { formula: "\\ce{CH2=CH2}", name: "Ethylene" },
    { formula: "\\ce{C2H5Cl}", name: "Chloroethane" },
  ],
  "organic-benzene-aniline": [
    { formula: "\\ce{C6H5OH}", name: "Phenol" },
    { formula: "\\ce{C6H5NO2}", name: "Nitrobenzene" },
    { formula: "\\ce{C6H5CH2NH2}", name: "Benzylamine" },
  ],
  "organic-buna-rubber": [
    { formula: "\\ce{CH2=C(CH3)-CH=CH2}", name: "Isoprene" },
    { formula: "\\ce{CH3-CH=CH-CH3}", name: "But-2-ene" },
    { formula: "\\ce{CH2=CH-C#CH}", name: "Vinylacetylene" },
  ],
  "inorganic-iron": [
    { formula: "\\ce{Fe(OH)3}", name: "Iron(III) hydroxide" },
    { formula: "\\ce{FeO}", name: "Iron(II) oxide" },
    { formula: "\\ce{FeSO4}", name: "Iron(II) sulfate" },
  ],
  "inorganic-aluminium": [
    { formula: "\\ce{Al2O3}", name: "Alumina" },
    { formula: "\\ce{AlCl3}", name: "Aluminium chloride" },
    { formula: "\\ce{NaAlO2}", name: "Sodium aluminate" },
  ],
  "inorganic-nitrogen-fertilizer": [
    { formula: "\\ce{NO}", name: "Nitrogen monoxide" },
    { formula: "\\ce{N2O}", name: "Dinitrogen monoxide" },
    { formula: "\\ce{HNO3}", name: "Nitric acid" },
  ],
  "inorganic-sulfur-acid": [
    { formula: "\\ce{SO2}", name: "Sulfur dioxide" },
    { formula: "\\ce{H2SO3}", name: "Sulfurous acid" },
    { formula: "\\ce{H2SO4}", name: "Sulfuric acid" },
  ],
  "inorganic-calcium-water": [
    { formula: "\\ce{CaCO3}", name: "Calcium carbonate" },
    { formula: "\\ce{Ca(OH)2}", name: "Calcium hydroxide" },
    { formula: "\\ce{CaCl2}", name: "Calcium chloride" },
  ],
};
