import type { SensorData } from "./types";

export function computeTitrationPh(vMl: number): number {
  const v = Math.max(0, Math.min(200, vMl));
  if (v < 100) {
    const concH = ((100 - v) * 0.1) / (100 + v);
    return Math.max(0, Math.min(7, -Math.log10(Math.max(concH, 1e-7))));
  }
  if (v === 100) return 7.0;
  const concOh = ((v - 100) * 0.1) / (100 + v);
  return Math.max(7, Math.min(14, 14 + Math.log10(Math.max(concOh, 1e-7))));
}

function getLitmusReading(pH: number): { litmusColor: string; litmusText: string } {
  if (pH < 3) {
    return { litmusColor: "#EF4444", litmusText: "Acid mạnh (Hóa đỏ tươi)" };
  }
  if (pH < 6.5) {
    return { litmusColor: "#F87171", litmusText: "Acid yếu (Hóa hồng nhạt)" };
  }
  if (pH <= 7.5) {
    return { litmusColor: "#7C3AED", litmusText: "Môi trường trung tính (Giữ màu tím)" };
  }
  if (pH <= 10) {
    return { litmusColor: "#3B82F6", litmusText: "Base yếu (Hóa xanh lam)" };
  }
  return { litmusColor: "#1D4ED8", litmusText: "Base mạnh (Hóa xanh đậm)" };
}

export function computeSensorData(
  experimentId: string,
  reagentMol: number,
  precipitateMol: number
): SensorData {
  let pH = 7.0;
  let tempC = 25.0;
  let massG = 0;

  if (experimentId === "titration-hcl-naoh") {
    pH = computeTitrationPh(reagentMol);
    tempC = 25.0 + Math.min(100, reagentMol) * 0.08;
    massG = (Math.min(100, reagentMol) * 0.1 * 58.44) / 1000;
  } else if (experimentId === "alcl3-naoh") {
    if (reagentMol <= 0.05) pH = 3.2;
    else if (reagentMol <= 3.0) pH = 3.2 + (reagentMol / 3.0) * 3.8;
    else pH = 7.0 + Math.min(6.0, (reagentMol - 3.0) * 5.6);
    tempC = 25.0 + reagentMol * 3.2;
    massG = precipitateMol * 78.0;
  } else if (experimentId === "caoh2-co2") {
    if (reagentMol <= 0.05) pH = 12.4;
    else if (reagentMol <= 1.0) pH = 12.4 - reagentMol * 5.4;
    else pH = Math.max(5.6, 7.0 - (reagentMol - 1.0) * 1.2);
    tempC = 25.0 + Math.min(1.0, reagentMol) * 2.8;
    massG = precipitateMol * 100.09;
  } else if (experimentId === "znso4-baoh2") {
    if (reagentMol <= 0.05) pH = 5.2;
    else if (reagentMol <= 1.0) pH = 5.2 + reagentMol * 1.8;
    else if (reagentMol <= 2.0) pH = 7.0 + (reagentMol - 1.0) * 5.3;
    else pH = 12.3 + Math.min(0.9, (reagentMol - 2.0) * 0.7);
    tempC = 25.0 + Math.min(2.0, reagentMol) * 2.6;
    massG = precipitateMol * 2.0 * 166.0;
  } else if (experimentId === "cuso4-nh3") {
    if (reagentMol <= 0.05) pH = 4.5;
    else if (reagentMol <= 2.0) pH = 4.5 + (reagentMol / 2.0) * 3.0;
    else pH = 7.5 + ((reagentMol - 2.0) / 4.0) * 3.7;
    tempC = 25.0 + Math.min(6.0, reagentMol) * 1.2;
    massG = precipitateMol * 97.56;
  } else if (experimentId === "fecl3-naoh") {
    if (reagentMol <= 0.05) pH = 2.1;
    else if (reagentMol <= 3.0) pH = 2.1 + (reagentMol / 3.0) * 4.9;
    else pH = 7.0 + Math.min(6.0, (reagentMol - 3.0) * 3.0);
    tempC = 25.0 + Math.min(3.0, reagentMol) * 2.5;
    massG = precipitateMol * 106.87;
  } else if (experimentId === "fe-h2so4") {
    if (reagentMol <= 0.05) pH = 7.0;
    else if (reagentMol <= 1.0) pH = Math.max(1.4, 2.2 - reagentMol * 0.6);
    else pH = Math.max(0.9, 1.6 - (reagentMol - 1.0) * 0.5);
    tempC = 25.0 + Math.min(1.0, reagentMol) * 14.0;
    massG = Math.max(0, (1.0 - Math.min(1.0, reagentMol)) * 55.85);
  } else if (experimentId === "halogen-agno3") {
    pH = 6.8;
    tempC = 25.0 + Math.min(3.0, reagentMol) * 1.1;
    massG = Math.min(3.0, reagentMol) * 187.5;
  } else if (experimentId === "glucose-tollens") {
    pH = reagentMol <= 0.05 ? 7.0 : Math.min(11.6, 10.2 + reagentMol * 0.45);
    tempC = reagentMol > 0.05 ? 65.0 : 25.0; // Đun nóng nhẹ phản ứng tráng bạc
    massG = Math.min(2.0, reagentMol) * 107.87;
  } else if (experimentId === "biuret-protein") {
    pH = 12.5; // Môi trường kiềm NaOH sẵn có
    tempC = 25.0 + Math.min(1.0, reagentMol) * 1.5;
    massG = 0;
  } else if (experimentId === "starch-iodine") {
    pH = 7.0;
    tempC = 25.0;
    massG = 0;
  } else if (experimentId === "ethylene-bromine") {
    pH = reagentMol <= 0.05 ? 4.2 : 4.2 + Math.min(1.0, reagentMol) * 1.2;
    tempC = 25.0 + Math.min(1.0, reagentMol) * 5.0;
    massG = Math.min(1.0, reagentMol) * 187.86;
  } else if (experimentId === "galvanic-zn-cu") {
    pH = 5.0;
    tempC = 25.0 + (reagentMol > 0.05 ? 1.8 : 0);
    massG = (reagentMol / 10.0) * 32.0;
  } else if (experimentId === "electrolysis-cuso4") {
    pH = reagentMol <= 0.05 ? 4.2 : Math.max(1.0, 4.2 - Math.min(2.0, reagentMol) * 1.6);
    tempC = 25.0 + Math.min(4.0, reagentMol) * 3.5;
    massG = Math.min(1.0, reagentMol / 2.0) * 63.55;
  }

  const clampedPh = Math.max(0, Math.min(14, pH));
  const { litmusColor, litmusText } = getLitmusReading(clampedPh);

  return {
    pH: clampedPh,
    tempC: Math.round(tempC * 10) / 10,
    massG: Math.round(massG * 100) / 100,
    litmusColor,
    litmusText,
  };
}
