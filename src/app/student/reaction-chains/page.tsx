"use client";

import React, { useState, useRef, useMemo } from "react";
import {
  GitFork,
  ArrowRight,
  Flame,
  Droplet,
  Sparkles,
  Info,
  CheckCircle2,
  XCircle,
  HelpCircle,
  FlaskConical,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  Bot,
  Eye,
  EyeOff,
  Layers,
  GraduationCap,
  Loader2,
  Send,
  BookOpen,
  Award,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";

export type ChainCategory = "ALL" | "GRADE_10" | "GRADE_11" | "GRADE_12" | "ORGANIC" | "INORGANIC";

const UNICODE_SUB_DIGITS: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
  "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
};

function toUnicodeSubFormula(core: string): string {
  return core.replace(/([A-Za-z)\]])(\d+)/g, (_, prefix: string, digits: string) => {
    const sub = digits.split("").map((d) => UNICODE_SUB_DIGITS[d] || d).join("");
    return `${prefix}${sub}`;
  });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function maskChainText(
  text: string,
  maskedNode: { formula: string; name: string } | null
): string {
  if (!text || !maskedNode) return text;
  const coreFormula = maskedNode.formula.replace(/^\\ce\{|\}$/g, "").trim();
  const unicodeFormula = toUnicodeSubFormula(coreFormula);
  const nameMain = maskedNode.name.replace(/\s*\([^)]*\)\s*/g, "").trim();

  let out = text;
  const formulaCandidates = Array.from(new Set([coreFormula, unicodeFormula].filter(Boolean)));
  for (const fc of formulaCandidates) {
    const rx = new RegExp(`(?<![A-Za-z])${escapeRegExp(fc)}(?![a-z0-9])`, "g");
    out = out.replace(rx, "[X]");
  }
  const nameCandidates = Array.from(new Set([maskedNode.name, nameMain].filter((n) => n.length >= 3)));
  for (const nc of nameCandidates) {
    const rx = new RegExp(escapeRegExp(nc), "gi");
    out = out.replace(rx, "[X]");
  }
  return out;
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleQuizQuestion(
  pq: { question: string; options: string[]; correctIndex: number; explanation: string },
  seedKey: string
) {
  let state = deterministicHash(seedKey) || 1337;
  const rand = () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const tagged = pq.options.map((text, idx) => ({
    text,
    isCorrect: idx === pq.correctIndex,
  }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  const newCorrectIndex = tagged.findIndex((t) => t.isCorrect);
  return {
    ...pq,
    options: tagged.map((t) => t.text),
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
  };
}

interface ReactionStep {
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
  practiceQuestion: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

interface ReactionChain {
  id: string;
  title: string;
  shortTitle: string;
  category: "HỮU CƠ" | "VÔ CƠ";
  grade: 10 | 11 | 12;
  colorAccent: string;
  description: string;
  mysteryMaskIndex?: number; // Vị trí chất bị ẩn danh thành [X] trong chế độ thử thách
  nodes: Array<{ formula: string; name: string; state: string }>;
  steps: ReactionStep[];
}

const REACTION_CHAINS: ReactionChain[] = [
  // ==========================================================================
  // NHÓM 1: CHUỖI HÓA HỌC HỮU CƠ
  // ==========================================================================
  {
    id: "organic-carb-ester",
    title: "Chuỗi Hữu Cơ 1: Tinh Bột ➔ Glucose ➔ Ethanol ➔ Acetic Acid ➔ Ethyl Ethanoate ➔ Methane",
    shortTitle: "Tinh Bột ➔ Ester",
    category: "HỮU CƠ",
    grade: 12,
    colorAccent: "#00F5D4",
    description: "Chuỗi chuyển hóa hữu cơ kinh điển từ polysaccharide thiên nhiên đến ester thơm và alkane.",
    mysteryMaskIndex: 4, // Ẩn Ethyl ethanoate thành [X]
    nodes: [
      { formula: "\\ce{(C6H10O5)_n}", name: "Tinh bột", state: "Rắn" },
      { formula: "\\ce{C6H12O6}", name: "Glucose", state: "Dung dịch" },
      { formula: "\\ce{C2H5OH}", name: "Ethanol", state: "Lỏng" },
      { formula: "\\ce{CH3COOH}", name: "Ethanoic acid", state: "Lỏng" },
      { formula: "\\ce{CH3COOC2H5}", name: "Ethyl ethanoate", state: "Lỏng (mùi thơm)" },
      { formula: "\\ce{CH3COONa}", name: "Sodium ethanoate", state: "Dung dịch" },
      { formula: "\\ce{CH4}", name: "Methane", state: "Khí" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Tinh bột",
        fromFormula: "\\ce{(C6H10O5)_n}",
        toName: "Glucose",
        toFormula: "\\ce{C6H12O6}",
        conditionLabel: "H₂SO₄, t° hoặc Enzyme",
        balancedEquation: "\\ce{(C6H10O5)_n + n H2O ->[H+, t^\\circ] n C6H12O6}",
        conditions: "Nhiệt độ đun nóng nhẹ, xúc tác acid vô cơ (H₂SO₄ loãng) hoặc enzyme amylase trong nước bọt/nấm men.",
        reactionType: "Phản ứng thủy phân polysaccharide",
        phenomenon: "Hồ tinh bột đục chuyển thành dung dịch trong suốt có vị ngọt thanh của glucose, mất màu xanh tím với dung dịch iodine.",
        practiceQuestion: {
          question: "Để thử xem tinh bột đã bị thủy phân hoàn toàn hay chưa, ta dùng dung dịch nào sau đây?",
          options: ["Dung dịch AgNO₃ trong NH₃", "Dung dịch I₂ (Iodine)", "Dung dịch quỳ tím", "Dung dịch NaCl"],
          correctIndex: 1,
          explanation: "Dung dịch Iodine (I₂) tạo màu xanh tím với tinh bột; nếu tinh bột đã thủy phân hoàn toàn thành glucose thì không còn đổi màu I₂.",
        },
      },
      {
        stepIndex: 2,
        fromName: "Glucose",
        fromFormula: "\\ce{C6H12O6}",
        toName: "Ethanol",
        toFormula: "\\ce{C2H5OH}",
        conditionLabel: "Men rượu, 30-35°C",
        balancedEquation: "\\ce{C6H12O6 ->[men rượu, 30-35^\\circ C] 2C2H5OH + 2CO2 ^}",
        conditions: "Men bia/rượu (zymase), nhiệt độ thích hợp 30 - 35°C trong điều kiện yếm khí.",
        reactionType: "Phản ứng lên men rượu (Alcohol fermentation)",
        phenomenon: "Sủi bọt khí không màu CO₂ làm đục nước vôi trong; dung dịch có mùi cồn rượu đặc trưng.",
        practiceQuestion: {
          question: "Lên men 1 mol Glucose thu được bao nhiêu mol khí CO₂ và bao nhiêu mol Ethanol?",
          options: ["1 mol CO₂ và 1 mol Ethanol", "2 mol CO₂ và 2 mol Ethanol", "2 mol CO₂ và 1 mol Ethanol", "1 mol CO₂ và 2 mol Ethanol"],
          correctIndex: 1,
          explanation: "Phương trình: C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂ (tỉ lệ mol 1 : 2 : 2).",
        },
      },
      {
        stepIndex: 3,
        fromName: "Ethanol",
        fromFormula: "\\ce{C2H5OH}",
        toName: "Ethanoic acid",
        toFormula: "\\ce{CH3COOH}",
        conditionLabel: "Men giấm, 25-30°C",
        balancedEquation: "\\ce{C2H5OH + O2 ->[men giấm, 25-30^\\circ C] CH3COOH + H2O}",
        conditions: "Lên men hiếu khí nhờ vi khuẩn lên men giấm (Acetobacter) ở 25 - 30°C.",
        reactionType: "Phản ứng lên men giấm (Oxi hóa sinh học)",
        phenomenon: "Dung dịch chuyển từ mùi cồn sang mùi chua gắt đặc trưng của acid giấm ăn; quỳ tím chuyển sang màu đỏ nhạt.",
        practiceQuestion: {
          question: "Quá trình lên men giấm từ rượu etylic cần yếu tố môi trường nào sau đây?",
          options: ["Hoàn toàn không có không khí", "Có mặt oxygen (không khí)", "Nhiệt độ trên 100°C", "Có mặt dung dịch NaOH"],
          correctIndex: 1,
          explanation: "Lên men giấm là quá trình oxi hóa hiếu khí cần có mặt khí O₂ trong không khí.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Ethanoic acid",
        fromFormula: "\\ce{CH3COOH}",
        toName: "Ethyl ethanoate",
        toFormula: "\\ce{CH3COOC2H5}",
        conditionLabel: "C₂H₅OH, H₂SO₄ đặc, t°",
        balancedEquation: "\\ce{CH3COOH + C2H5OH <=>[H2SO4 đặc, t^\\circ] CH3COOC2H5 + H2O}",
        conditions: "Đun hồi lưu cách thủy nhẹ, dùng acid H₂SO₄ đặc vừa làm xúc tác vừa hút nước chuyển dịch cân bằng.",
        reactionType: "Phản ứng ester hóa thuận nghịch",
        phenomenon: "Sau phản ứng rót dung dịch vào nước muối NaCl bão hòa, ester nổi lên thành lớp chất lỏng nhẹ hơn nước, có mùi thơm hoa quả.",
        practiceQuestion: {
          question: "Vai trò chính của H₂SO₄ đặc trong phản ứng ester hóa giữa CH₃COOH và C₂H₅OH là:",
          options: ["Chỉ làm chất oxi hóa", "Làm xúc tác và hút nước để cân bằng chuyển dịch theo chiều thuận", "Làm dung môi hòa tan", "Chỉ làm tăng độ sôi của hỗn hợp"],
          correctIndex: 1,
          explanation: "H₂SO₄ đặc vừa làm xúc tác cho phản ứng thuận nghịch, vừa hút nước làm giảm nồng độ H₂O giúp cân bằng dịch chuyển sang chiều tạo ester.",
        },
      },
      {
        stepIndex: 5,
        fromName: "Ethyl ethanoate",
        fromFormula: "\\ce{CH3COOC2H5}",
        toName: "Sodium ethanoate",
        toFormula: "\\ce{CH3COONa}",
        conditionLabel: "NaOH, đun nóng nhẹ",
        balancedEquation: "\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}",
        conditions: "Dung dịch kiềm NaOH, đun sôi nhẹ.",
        reactionType: "Phản ứng thủy phân ester trong môi trường kiềm (Xà phòng hóa 1 chiều)",
        phenomenon: "Lớp ester nổi phía trên tan dần, thu được dung dịch đồng nhất trong suốt.",
        practiceQuestion: {
          question: "Phản ứng thủy phân ester trong môi trường kiềm còn được gọi là phản ứng gì?",
          options: ["Phản ứng trùng hợp", "Phản ứng xà phòng hóa", "Phản ứng cộng", "Phản ứng nhiệt phân"],
          correctIndex: 1,
          explanation: "Thủy phân ester trong dung dịch kiềm là phản ứng một chiều, được gọi là phản ứng xà phòng hóa.",
        },
      },
      {
        stepIndex: 6,
        fromName: "Sodium ethanoate",
        fromFormula: "\\ce{CH3COONa}",
        toName: "Methane",
        toFormula: "\\ce{CH4}",
        conditionLabel: "Vôi tôi xút (NaOH, CaO, t°)",
        balancedEquation: "\\ce{CH3COONa (rắn) + NaOH (rắn) ->[CaO, t^\\circ] CH4 ^ + Na2CO3}",
        conditions: "Nung hỗn hợp chất rắn khan (Sodium acetate + vôi tôi xút CaO/NaOH) trong ống nghiệm chịu nhiệt.",
        reactionType: "Phản ứng vôi tôi xút (Decarboxylation - Tách nhóm carboxyl)",
        phenomenon: "Thu được khí Methane (CH₄) không màu, nhẹ hơn không khí, thu bằng phương pháp đẩy nước.",
        practiceQuestion: {
          question: "Vai trò của CaO trong hỗn hợp vôi tôi xút điều chế methane trong phòng thí nghiệm là:",
          options: [
            "Hút ẩm, ngăn hỗn hợp chảy dính làm vỡ ống nghiệm thủy tinh",
            "Chỉ làm chất xúc tác",
            "Tham gia trực tiếp vào phản ứng tạo khí",
            "Làm tăng áp suất ống nghiệm",
          ],
          correctIndex: 0,
          explanation: "CaO có vai trò làm xốp hỗn hợp, hút ẩm và ngăn NaOH nóng chảy ăn mòn thủy tinh gây nứt vỡ ống nghiệm.",
        },
      },
    ],
  },
  {
    id: "organic-methane-pvc",
    title: "Chuỗi Hữu Cơ 2: Methane ➔ Acetylene ➔ Vinyl Chloride ➔ Polyvinyl Chloride (PVC)",
    shortTitle: "Methane ➔ Nhựa PVC",
    category: "HỮU CƠ",
    grade: 11,
    colorAccent: "#38BDF8",
    description: "Công nghiệp hóa dầu chuyển hóa từ khí thiên nhiên Methane thành polymer nhựa PVC ứng dụng trong đời sống.",
    mysteryMaskIndex: 3, // Ẩn Vinyl Chloride thành [X]
    nodes: [
      { formula: "\\ce{CH4}", name: "Methane", state: "Khí" },
      { formula: "\\ce{C2H2}", name: "Acetylene (Ethyne)", state: "Khí" },
      { formula: "\\ce{CH2=CHCl}", name: "Vinyl chloride", state: "Khí" },
      { formula: "\\ce{-(CH2-CHCl)-_n}", name: "Nhựa PVC", state: "Chất dẻo rắn" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Methane",
        fromFormula: "\\ce{CH4}",
        toName: "Acetylene",
        toFormula: "\\ce{C2H2}",
        conditionLabel: "1500°C, làm lạnh nhanh",
        balancedEquation: "\\ce{2CH4 ->[1500^\\circ C, \\text{làm lạnh nhanh}] C2H2 + 3H2 ^}",
        conditions: "Nhiệt phân khí methane ở nhiệt độ cực cao 1500°C rồi làm lạnh đột ngột để ngăn acetylene phân hủy thành C và H₂.",
        reactionType: "Nhiệt phân phân tử nhỏ (Cracking dehydrogenation)",
        phenomenon: "Tạo hỗn hợp khí nhẹ hơn không khí, làm mất màu nước bromine.",
        practiceQuestion: {
          question: "Tại sao trong phản ứng nhiệt phân CH₄ thành C₂H₂ cần phải làm lạnh nhanh?",
          options: [
            "Để ngăn C₂H₂ bị phân hủy tiếp thành carbon và hydrogen",
            "Để ngưng tụ C₂H₂ thành chất lỏng",
            "Để tăng hiệu suất tạo CO₂",
            "Để khử độc hỗn hợp",
          ],
          correctIndex: 0,
          explanation: "Làm lạnh nhanh giúp kìm hãm phản ứng phân hủy sâu của C₂H₂ thành C (muội than) và H₂.",
        },
      },
      {
        stepIndex: 2,
        fromName: "Acetylene",
        fromFormula: "\\ce{C2H2}",
        toName: "Vinyl chloride",
        toFormula: "\\ce{CH2=CHCl}",
        conditionLabel: "HCl, HgCl₂, 150-200°C",
        balancedEquation: "\\ce{CH#CH + HCl ->[HgCl2, 150-200^\\circ C] CH2=CHCl}",
        conditions: "Cộng HCl vào alkyne theo tỉ lệ mol 1:1, xúc tác muối thủy ngân HgCl₂.",
        reactionType: "Phản ứng cộng hydrogen halide (Electrophilic Addition)",
        phenomenon: "Khí acetylene phản ứng tạo vinyl chloride có mùi ete nhẹ.",
        practiceQuestion: {
          question: "Chất xúc tác chọn lọc để cộng 1 phân tử HCl vào Acetylene tạo Vinyl chloride là:",
          options: ["HgCl₂", "Ni, t°", "H₂SO₄ đặc", "FeCl₃"],
          correctIndex: 0,
          explanation: "HgCl₂ ở nhiệt độ 150-200°C là xúc tác chuẩn xác để phản ứng dừng lại ở giai đoạn tạo liên kết đôi CH₂=CHCl.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Vinyl chloride",
        fromFormula: "\\ce{CH2=CHCl}",
        toName: "Nhựa PVC",
        toFormula: "\\ce{-(CH2-CHCl)-_n}",
        conditionLabel: "Trùng hợp (t°, p, xt)",
        balancedEquation: "\\ce{n CH2=CHCl ->[t^\\circ, p, xt] -(CH2-CHCl)-_n (PVC)}",
        conditions: "Áp suất cao, nhiệt độ thích hợp, chất khơi mào peroxide.",
        reactionType: "Phản ứng trùng hợp mạch gốc tự do",
        phenomenon: "Monomer khí biến đổi thành chất rắn màu trắng (Polyvinyl chloride) dùng làm ống nước, da nhân tạo.",
        practiceQuestion: {
          question: "Ứng dụng phổ biến nhất của polymer PVC trong đời sống là:",
          options: ["Sản xuất ống dẫn nước, vật liệu cách điện", "Làm lốp xe ô tô", "Làm tơ dệt vải", "Làm phân bón"],
          correctIndex: 0,
          explanation: "PVC có tính cách điện, bền hóa chất nên được ứng dụng chủ yếu làm ống nhựa dẫn nước và vỏ bọc dây điện.",
        },
      },
    ],
  },
  {
    id: "organic-benzene-aniline",
    title: "Chuỗi Hữu Cơ 3: Benzene ➔ Nitrobenzene ➔ Aniline ➔ 2,4,6-Tribromoaniline",
    shortTitle: "Benzene ➔ Aniline",
    category: "HỮU CƠ",
    grade: 12,
    colorAccent: "#A855F7",
    description: "Tổng hợp amine thơm từ hydrocarbon thơm và phản ứng kết tủa trắng đặc trưng nhận biết Aniline.",
    mysteryMaskIndex: 3, // Ẩn Aniline thành [X]
    nodes: [
      { formula: "\\ce{C6H6}", name: "Benzene", state: "Lỏng" },
      { formula: "\\ce{C6H5NO2}", name: "Nitrobenzene", state: "Lỏng vàng nhạt" },
      { formula: "\\ce{C6H5NH2}", name: "Aniline", state: "Lỏng dầu không màu" },
      { formula: "\\ce{C6H2Br3NH2}", name: "2,4,6-tribromoaniline", state: "Kết tủa trắng" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Benzene",
        fromFormula: "\\ce{C6H6}",
        toName: "Nitrobenzene",
        toFormula: "\\ce{C6H5NO2}",
        conditionLabel: "HNO₃ đặc + H₂SO₄ đặc, 60°C",
        balancedEquation: "\\ce{C6H6 + HNO3 (đặc) ->[H2SO4 đặc, 60^\\circ C] C6H5NO2 + H2O}",
        conditions: "Hỗn hợp nitro hóa (HNO₃ đặc và H₂SO₄ đặc tỉ lệ 1:2), ngâm cách thủy ở 50 - 60°C.",
        reactionType: "Phản ứng thế ái điện tử vào vòng thơm (Electrophilic Aromatic Substitution)",
        phenomenon: "Xuất hiện lớp chất lỏng màu vàng nhạt, mùi hạnh nhân đắng, nặng hơn nước chìm xuống đáy.",
        practiceQuestion: {
          question: "Sản phẩm của phản ứng giữa benzene và hỗn hợp HNO₃ đặc/H₂SO₄ đặc ở 60°C là:",
          options: ["Nitrobenzene", "Aniline", "Phenol", "Toluene"],
          correctIndex: 0,
          explanation: "Nitro hóa benzene ở nhiệt độ khoảng 60°C cho sản phẩm chính là Nitrobenzene (C₆H₅NO₂).",
        },
      },
      {
        stepIndex: 2,
        fromName: "Nitrobenzene",
        fromFormula: "\\ce{C6H5NO2}",
        toName: "Aniline",
        toFormula: "\\ce{C6H5NH2}",
        conditionLabel: "Fe + HCl, sau đó + NaOH",
        balancedEquation: "\\ce{C6H5NO2 + 6[H] ->[Fe + HCl] C6H5NH2 + 2H2O}",
        conditions: "Chất khử Fe kim loại trong dung dịch acid HCl sinh ra nguyên tử [H] hoạt động, sau đó kiềm hóa bằng NaOH.",
        reactionType: "Phản ứng khử nhóm nitro (-NO₂) thành amine (-NH₂)",
        phenomenon: "Chất lỏng màu vàng nitrobenzene biến mất, tạo muối phenyllammonium tan, sau đó thêm NaOH tách ra aniline dạng dầu.",
        practiceQuestion: {
          question: "Để khử nhóm -NO₂ trong nitrobenzene thành -NH₂ người ta thường dùng cặp chất nào?",
          options: ["Fe + HCl", "Cu + HNO₃", "NaOH + H₂O", "KMnO₄"],
          correctIndex: 0,
          explanation: "Bột sắt (Fe) kết hợp dung dịch HCl là chất khử kinh điển khử nitro thành amine thơm.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Aniline",
        fromFormula: "\\ce{C6H5NH2}",
        toName: "2,4,6-tribromoaniline",
        toFormula: "\\ce{C6H2Br3NH2}",
        conditionLabel: "Nước Bromine (Br₂)",
        balancedEquation: "\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v (trắng) + 3HBr}",
        conditions: "Nhiệt độ phòng, nhỏ dung dịch nước bromine vào ống nghiệm chứa aniline.",
        reactionType: "Phản ứng thế 3 vị trí ortho/para do nhóm -NH₂ kích hoạt vòng thơm",
        phenomenon: "Xuất hiện KẾT TỦA MÀU TRẮNG ngay lập tức và nước bromine da cam bị mất màu hoàn toàn (Thuốc thử nhận biết Aniline)!",
        practiceQuestion: {
          question: "Hiện tượng quan sát được khi nhỏ nước Bromine vào dung dịch Aniline là:",
          options: [
            "Xuất hiện kết tủa trắng và nước bromine mất màu",
            "Dung dịch chuyển sang màu xanh lam",
            "Có khí màu nâu đỏ bay lên",
            "Không có hiện tượng gì",
          ],
          correctIndex: 0,
          explanation: "Nhóm -NH₂ đẩy electron rất mạnh kích hoạt vòng benzene ở các vị trí 2, 4, 6 tạo kết tủa trắng 2,4,6-tribromoaniline.",
        },
      },
    ],
  },
  {
    id: "organic-buna-rubber",
    title: "Chuỗi Hữu Cơ 4: Methane ➔ Acetylene ➔ Vinylacetylene ➔ Buta-1,3-diene ➔ Cao su Buna",
    shortTitle: "Methane ➔ Cao Su Buna",
    category: "HỮU CƠ",
    grade: 12,
    colorAccent: "#10B981",
    description: "Công nghệ tổng hợp elastomer đàn hồi cao su nhân tạo Buna từ nguyên liệu khí hóa thạch.",
    mysteryMaskIndex: 4, // Ẩn Buta-1,3-diene thành [X]
    nodes: [
      { formula: "\\ce{CH4}", name: "Methane", state: "Khí" },
      { formula: "\\ce{C2H2}", name: "Acetylene", state: "Khí" },
      { formula: "\\ce{CH2=CH-C#CH}", name: "Vinylacetylene", state: "Khí" },
      { formula: "\\ce{CH2=CH-CH=CH2}", name: "Buta-1,3-diene", state: "Khí" },
      { formula: "\\ce{-(CH2-CH=CH-CH2)-_n}", name: "Cao su Buna", state: "Vật liệu đàn hồi" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Methane",
        fromFormula: "\\ce{CH4}",
        toName: "Acetylene",
        toFormula: "\\ce{C2H2}",
        conditionLabel: "1500°C, làm lạnh nhanh",
        balancedEquation: "\\ce{2CH4 ->[1500^\\circ C] C2H2 + 3H2 ^}",
        conditions: "Nhiệt phân 1500°C trong lò điện hóa hồ quang.",
        reactionType: "Phản ứng nhiệt phân",
        phenomenon: "Sinh khí không màu Acetylene và Hydrogen.",
        practiceQuestion: {
          question: "Tỉ lệ mol CH₄ : C₂H₂ trong phản ứng nhiệt phân 1500°C là:",
          options: ["2 : 1", "1 : 1", "3 : 1", "1 : 2"],
          correctIndex: 0,
          explanation: "Phương trình: 2CH₄ → C₂H₂ + 3H₂ (tỉ lệ 2 : 1).",
        },
      },
      {
        stepIndex: 2,
        fromName: "Acetylene",
        fromFormula: "\\ce{C2H2}",
        toName: "Vinylacetylene",
        toFormula: "\\ce{CH2=CH-C#CH}",
        conditionLabel: "Dimer hóa (CuCl, NH₄Cl, t°)",
        balancedEquation: "\\ce{2CH#CH ->[CuCl, NH4Cl, 100^\\circ C] CH2=CH-C#CH}",
        conditions: "Đun nóng ở 100°C có xúc tác muối CuCl và NH₄Cl.",
        reactionType: "Phản ứng nhị hợp (Dimerization)",
        phenomenon: "2 phân tử acetylene kết hợp tạo 1 phân tử vinylacetylene chứa đồng thời liên kết đôi và ba.",
        practiceQuestion: {
          question: "Vinylacetylene có bao nhiêu liên kết pi trong phân tử?",
          options: ["3 liên kết pi", "2 liên kết pi", "1 liên kết pi", "4 liên kết pi"],
          correctIndex: 0,
          explanation: "Vinylacetylene chứa 1 liên kết đôi (1 pi) và 1 liên kết ba (2 pi) → Tổng = 3 liên kết pi.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Vinylacetylene",
        fromFormula: "\\ce{CH2=CH-C#CH}",
        toName: "Buta-1,3-diene",
        toFormula: "\\ce{CH2=CH-CH=CH2}",
        conditionLabel: "H₂ (1 mol), Pd/PbCO₃, t°",
        balancedEquation: "\\ce{CH2=CH-C#CH + H2 ->[Pd/PbCO3, t^\\circ] CH2=CH-CH=CH2}",
        conditions: "Hydrogen hóa chọn lọc liên kết ba nhờ chất xúc tác nhiễm độc Lindlar (Pd/PbCO₃).",
        reactionType: "Phản ứng hydrogen hóa chọn lọc alkyne thành diene",
        phenomenon: "Liên kết ba bị khử thành liên kết đôi, giữ nguyên liên kết đôi còn lại.",
        practiceQuestion: {
          question: "Để cộng H₂ có chọn lọc vào liên kết ba của Vinylacetylene dừng lại ở liên kết đôi, ta dùng xúc tác:",
          options: ["Pd/PbCO₃, t°", "Ni, t° cao", "H₂SO₄ đặc", "KMnO₄"],
          correctIndex: 0,
          explanation: "Pd/PbCO₃ chỉ cho phép cộng 1 phân tử H₂ vào liên kết ba mà không làm no hoàn toàn phân tử.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Buta-1,3-diene",
        fromFormula: "\\ce{CH2=CH-CH=CH2}",
        toName: "Cao su Buna",
        toFormula: "\\ce{-(CH2-CH=CH-CH2)-_n}",
        conditionLabel: "Trùng hợp (Na kim loại, t°)",
        balancedEquation: "\\ce{n CH2=CH-CH=CH2 ->[Na, t^\\circ, p] -(CH2-CH=CH-CH2)-_n}",
        conditions: "Trùng hợp 1,4 có xúc tác kim loại Sodium (Natri - nguồn gốc tên gọi Bu-Na).",
        reactionType: "Phản ứng trùng hợp diene liên hợp",
        phenomenon: "Tạo thành chất dẻo đàn hồi cao su nhân tạo Buna ứng dụng làm lốp xe ô tô.",
        practiceQuestion: {
          question: "Tên gọi 'Buna' bắt nguồn từ việc trùng hợp chất nào với xúc tác nào?",
          options: ["Buta-1,3-diene với xúc tác Sodium (Na)", "Benzene với Sodium", "Butanol với Acid", "Butane với Na"],
          correctIndex: 0,
          explanation: "'Bu' đại diện cho Butadiene và 'Na' là ký hiệu của kim loại Sodium (Natri) làm xúc tác.",
        },
      },
    ],
  },

  // ==========================================================================
  // NHÓM 2: CHUỖI HÓA HỌC VÔ CƠ
  // ==========================================================================
  {
    id: "inorganic-iron",
    title: "Chuỗi Vô Cơ 1: Sắt (Fe) ➔ FeCl₂ ➔ Fe(OH)₂ ➔ Fe(OH)₃ ➔ Fe₂O₃ ➔ Fe",
    shortTitle: "Chuỗi Sắt (Fe)",
    category: "VÔ CƠ",
    grade: 12,
    colorAccent: "#F59E0B",
    description: "Sự chuyển hóa giữa các trạng thái oxi hóa Fe(0), Fe(+2) và Fe(+3) của kim loại chuyển tiếp nhóm d.",
    mysteryMaskIndex: 3, // Ẩn Fe(OH)3 thành [X]
    nodes: [
      { formula: "\\ce{Fe}", name: "Iron", state: "Kim loại" },
      { formula: "\\ce{FeCl2}", name: "Iron(II) chloride", state: "Dung dịch" },
      { formula: "\\ce{Fe(OH)2}", name: "Iron(II) hydroxide", state: "Kết tủa trắng xanh" },
      { formula: "\\ce{Fe(OH)3}", name: "Iron(III) hydroxide", state: "Kết tủa nâu đỏ" },
      { formula: "\\ce{Fe2O3}", name: "Iron(III) oxide", state: "Bột nâu đỏ" },
      { formula: "\\ce{Fe}", name: "Iron (tái sinh)", state: "Kim loại" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Fe",
        fromFormula: "\\ce{Fe}",
        toName: "FeCl₂",
        toFormula: "\\ce{FeCl2}",
        conditionLabel: "HCl dư, nhiệt độ phòng",
        balancedEquation: "\\ce{Fe + 2HCl -> FeCl2 + H2 ^}",
        conditions: "Dung dịch acid HCl nồng độ 1 - 2M ở nhiệt độ phòng.",
        reactionType: "Phản ứng thế kim loại với acid (tạo ion Fe²⁺)",
        phenomenon: "Đinh sắt tan dần, sủi bọt khí H₂ không màu, dung dịch chuyển sang màu xanh rêu nhạt của FeCl₂.",
        practiceQuestion: {
          question: "Khi cho kim loại Fe tác dụng với dung dịch HCl, muối sắt thu được là:",
          options: ["FeCl₂", "FeCl₃", "Hỗn hợp FeCl₂ và FeCl₃", "FeCl"],
          correctIndex: 0,
          explanation: "HCl là acid không có tính oxi hóa mạnh của gốc acid, chỉ oxi hóa Fe lên mức +2 (FeCl₂).",
        },
      },
      {
        stepIndex: 2,
        fromName: "FeCl₂",
        fromFormula: "\\ce{FeCl2}",
        toName: "Fe(OH)₂",
        toFormula: "\\ce{Fe(OH)2}",
        conditionLabel: "NaOH không có không khí",
        balancedEquation: "\\ce{FeCl2 + 2NaOH -> Fe(OH)2 v (trắng xanh) + 2NaCl}",
        conditions: "Dung dịch kiềm NaOH vừa đun sôi đuổi hết khí O₂ hòa tan, bịt kín tránh tiếp xúc không khí.",
        reactionType: "Phản ứng trao đổi ion trong dung dịch",
        phenomenon: "Xuất hiện kết tủa màu trắng xanh Fe(OH)₂.",
        practiceQuestion: {
          question: "Để quan sát được màu trắng xanh của Fe(OH)₂ bền lâu, người ta thường:",
          options: [
            "Đun nóng thật mạnh ống nghiệm",
            "Phủ một lớp dầu hỏa lên bề mặt dung dịch để ngăn tiếp xúc với O₂ không khí",
            "Cho thêm dung dịch HNO₃",
            "Sục khí Cl₂ vào dung dịch",
          ],
          correctIndex: 1,
          explanation: "Lớp dầu hỏa nhẹ hơn nước giúp ngăn cản oxygen trong không khí khuếch tán vào oxi hóa Fe(OH)₂.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Fe(OH)₂",
        fromFormula: "\\ce{Fe(OH)2}",
        toName: "Fe(OH)₃",
        toFormula: "\\ce{Fe(OH)3}",
        conditionLabel: "O₂ không khí + H₂O",
        balancedEquation: "\\ce{4Fe(OH)2 + O2 + 2H2O -> 4Fe(OH)3 v (nâu đỏ)}",
        conditions: "Tiếp xúc với oxygen trong không khí ẩm.",
        reactionType: "Phản ứng oxi hóa - khử",
        phenomenon: "Kết tủa màu trắng xanh nhanh chóng chuyển dần sang màu nâu đỏ đặc trưng của Fe(OH)₃.",
        practiceQuestion: {
          question: "Hiện tượng nào sau đây diễn ra khi để kết tủa Fe(OH)₂ ngoài không khí ẩm?",
          options: [
            "Kết tủa tan hoàn toàn tạo dung dịch không màu",
            "Kết tủa trắng xanh chuyển dần thành kết tủa màu nâu đỏ",
            "Có khí màu vàng lục bay lên",
            "Kết tủa chuyển sang màu xanh thẫm",
          ],
          correctIndex: 1,
          explanation: "Fe(OH)₂ bị oxi hóa bởi O₂ và H₂O tạo thành Fe(OH)₃ kết tủa màu nâu đỏ.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Fe(OH)₃",
        fromFormula: "\\ce{Fe(OH)3}",
        toName: "Fe₂O₃",
        toFormula: "\\ce{Fe2O3}",
        conditionLabel: "Nung ở nhiệt độ cao (t°)",
        balancedEquation: "\\ce{2Fe(OH)3 ->[t^\\circ] Fe2O3 + 3H2O}",
        conditions: "Nung trong chén sứ ở nhiệt độ khoảng 500 - 600°C.",
        reactionType: "Phản ứng nhiệt phân base không tan",
        phenomenon: "Chất rắn màu nâu đỏ mất nước chuyển thành bột mịn Iron(III) oxide (Fe₂O₃).",
        practiceQuestion: {
          question: "Nung Fe(OH)₃ đến khối lượng không đổi trong không khí thu được chất rắn nào?",
          options: ["FeO", "Fe₃O₄", "Fe₂O₃", "Fe"],
          correctIndex: 2,
          explanation: "2Fe(OH)₃ → Fe₂O₃ + 3H₂O (chất rắn thu được là Fe₂O₃ màu nâu đỏ).",
        },
      },
      {
        stepIndex: 5,
        fromName: "Fe₂O₃",
        fromFormula: "\\ce{Fe2O3}",
        toName: "Fe",
        toFormula: "\\ce{Fe}",
        conditionLabel: "CO dư, t° cao",
        balancedEquation: "\\ce{Fe2O3 + 3CO ->[t^\\circ cao] 2Fe + 3CO2 ^}",
        conditions: "Dẫn khí khử CO qua bột Fe₂O₃ nung nóng trong lò cao luyện gang thép.",
        reactionType: "Phản ứng nhiệt luyện (Khử oxide kim loại)",
        phenomenon: "Bột màu nâu đỏ Fe₂O₃ chuyển dần thành chất rắn màu xám đen có từ tính (bị nam châm hút mạnh).",
        practiceQuestion: {
          question: "Để khử 1 mol Fe₂O₃ thành Fe hoàn toàn cần tối thiểu bao nhiêu mol khí CO?",
          options: ["1 mol", "2 mol", "3 mol", "4 mol"],
          correctIndex: 2,
          explanation: "Phương trình: Fe₂O₃ + 3CO → 2Fe + 3CO₂ (cần đúng 3 mol CO để lấy 3 nguyên tử Oxygen).",
        },
      },
    ],
  },
  {
    id: "inorganic-aluminium",
    title: "Chuỗi Vô Cơ 2: Nhôm (Al) ➔ Na[Al(OH)₄] ➔ Al(OH)₃ ➔ Al₂O₃ ➔ AlCl₃",
    shortTitle: "Chuỗi Nhôm (Al)",
    category: "VÔ CƠ",
    grade: 12,
    colorAccent: "#EC4899",
    description: "Tính chất lưỡng tính đặc trưng của Aluminium, Al(OH)₃ và phức chất Tetrahydroxidoaluminate.",
    mysteryMaskIndex: 3, // Ẩn Al(OH)3 thành [X]
    nodes: [
      { formula: "\\ce{Al}", name: "Aluminium", state: "Kim loại" },
      { formula: "\\ce{Na[Al(OH)4]}", name: "Sodium aluminate", state: "Dung dịch" },
      { formula: "\\ce{Al(OH)3}", name: "Aluminium hydroxide", state: "Kết tủa keo trắng" },
      { formula: "\\ce{Al2O3}", name: "Alumina", state: "Rắn trắng" },
      { formula: "\\ce{AlCl3}", name: "Aluminium chloride", state: "Dung dịch" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "Al",
        fromFormula: "\\ce{Al}",
        toName: "Na[Al(OH)₄]",
        toFormula: "\\ce{Na[Al(OH)4]}",
        conditionLabel: "NaOH dư + H₂O",
        balancedEquation: "\\ce{2Al + 2NaOH + 6H2O -> 2Na[Al(OH)4] + 3H2 ^}",
        conditions: "Dung dịch kiềm NaOH ở nhiệt độ thường.",
        reactionType: "Phản ứng kim loại có màng oxit tan trong kiềm",
        phenomenon: "Lá nhôm tan nhanh, sủi bọt khí H₂ thoát ra mãnh liệt, tỏa nhiều nhiệt.",
        practiceQuestion: {
          question: "Khi cho 1 mol Al tác dụng hoàn toàn với dung dịch NaOH dư, số mol khí H₂ sinh ra là:",
          options: ["1,5 mol", "1,0 mol", "3,0 mol", "0,5 mol"],
          correctIndex: 0,
          explanation: "Phương trình: Al + NaOH + 3H₂O → Na[Al(OH)₄] + 1,5H₂↑.",
        },
      },
      {
        stepIndex: 2,
        fromName: "Na[Al(OH)₄]",
        fromFormula: "\\ce{Na[Al(OH)4]}",
        toName: "Al(OH)₃",
        toFormula: "\\ce{Al(OH)3}",
        conditionLabel: "Sục CO₂ dư",
        balancedEquation: "\\ce{Na[Al(OH)4] + CO2 -> Al(OH)3 v (keo trắng) + NaHCO3}",
        conditions: "Sục từ từ khí CO₂ đến dư vào dung dịch.",
        reactionType: "Phản ứng tạo kết tủa của acid yếu với muối aluminate",
        phenomenon: "Xuất hiện kết tủa keo trắng Al(OH)₃ và kết tủa KHÔNG bị tan ngay cả khi CO₂ dư.",
        practiceQuestion: {
          question: "Tại sao khi sục CO₂ dư vào dung dịch Na[Al(OH)₄] thì kết tủa Al(OH)₃ không bị hòa tan?",
          options: [
            "Vì acid H₂CO₃ có tính acid quá yếu, không thể hòa tan được Al(OH)₃",
            "Vì Al(OH)₃ là base mạnh",
            "Vì CO₂ không có phản ứng",
            "Vì sinh ra muối kết tủa CaCO₃",
          ],
          correctIndex: 0,
          explanation: "Al(OH)₃ chỉ tan được trong các acid mạnh như HCl, H₂SO₄; acid H₂CO₃ quá yếu nên không thể hòa tan kết tủa.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Al(OH)₃",
        fromFormula: "\\ce{Al(OH)3}",
        toName: "Al₂O₃",
        toFormula: "\\ce{Al2O3}",
        conditionLabel: "Nhiệt phân (t° cao)",
        balancedEquation: "\\ce{2Al(OH)3 ->[t^\\circ] Al2O3 + 3H2O}",
        conditions: "Nung ở nhiệt độ cao trên 1000°C.",
        reactionType: "Phản ứng nhiệt phân hydroxide lưỡng tính",
        phenomenon: "Kết tủa keo trắng mất nước hoàn toàn tạo bột oxide màu trắng.",
        practiceQuestion: {
          question: "Nhiệt phân 2 mol Al(OH)₃ thu được bao nhiêu mol Al₂O₃?",
          options: ["1 mol", "2 mol", "0,5 mol", "3 mol"],
          correctIndex: 0,
          explanation: "Phương trình: 2Al(OH)₃ → Al₂O₃ + 3H₂O (2 mol Al(OH)₃ cho đúng 1 mol Al₂O₃).",
        },
      },
      {
        stepIndex: 4,
        fromName: "Al₂O₃",
        fromFormula: "\\ce{Al2O3}",
        toName: "AlCl₃",
        toFormula: "\\ce{AlCl3}",
        conditionLabel: "HCl loãng",
        balancedEquation: "\\ce{Al2O3 + 6HCl -> 2AlCl3 + 3H2O}",
        conditions: "Dung dịch acid HCl khuấy đều.",
        reactionType: "Phản ứng acid - base (oxide lưỡng tính tan trong acid)",
        phenomenon: "Bột Al₂O₃ tan dần tạo thành dung dịch trong suốt không màu của Aluminium chloride.",
        practiceQuestion: {
          question: "Để hòa tan hoàn toàn 0,1 mol Al₂O₃ cần bao nhiêu mol acid HCl?",
          options: ["0,3 mol", "0,6 mol", "0,2 mol", "0,1 mol"],
          correctIndex: 1,
          explanation: "Phương trình: Al₂O₃ + 6HCl → 2AlCl₃ + 3H₂O (0,1 mol Al₂O₃ cần 0,6 mol HCl).",
        },
      },
    ],
  },
  {
    id: "inorganic-nitrogen-fertilizer",
    title: "Chuỗi Vô Cơ 3: Nitrogen (N₂) ➔ NH₃ ➔ NO ➔ NO₂ ➔ HNO₃ ➔ NH₄NO₃ (Phân Đạm)",
    shortTitle: "Nitrogen ➔ Phân Đạm",
    category: "VÔ CƠ",
    grade: 11,
    colorAccent: "#84CC16",
    description: "Chu trình cố định đạm từ khí trơ Nitrogen trong khí quyển đến công nghiệp sản xuất phân bón hóa học Ammonium nitrate.",
    mysteryMaskIndex: 4, // Ẩn HNO3 thành [X]
    nodes: [
      { formula: "\\ce{N2}", name: "Nitrogen", state: "Khí" },
      { formula: "\\ce{NH3}", name: "Ammonia", state: "Khí mùi khai" },
      { formula: "\\ce{NO}", name: "Nitrogen monoxide", state: "Khí không màu" },
      { formula: "\\ce{NO2}", name: "Nitrogen dioxide", state: "Khí màu nâu đỏ" },
      { formula: "\\ce{HNO3}", name: "Nitric acid", state: "Dung dịch" },
      { formula: "\\ce{NH4NO3}", name: "Ammonium nitrate", state: "Muối phân đạm" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "N₂",
        fromFormula: "\\ce{N2}",
        toName: "NH₃",
        toFormula: "\\ce{NH3}",
        conditionLabel: "H₂, Fe, 450°C, 200 atm",
        balancedEquation: "\\ce{N2 + 3H2 <=>[Fe, 450^\\circ C, 200 atm] 2NH3}",
        conditions: "Quy trình Haber-Bosch: Nhiệt độ 450°C, áp suất cực cao 200 atm, chất xúc tác Fe được hoạt hóa.",
        reactionType: "Phản ứng tổng hợp ammonia thuận nghịch tỏa nhiệt",
        phenomenon: "Hỗn hợp khí sau phản ứng có mùi khai đặc trưng, làm xanh giấy quỳ tím ẩm.",
        practiceQuestion: {
          question: "Để tăng hiệu suất tổng hợp NH₃ trong quy trình Haber, người ta áp dụng biện pháp nào?",
          options: ["Tăng áp suất và giảm nhiệt độ thích hợp", "Giảm áp suất và tăng nhiệt độ", "Dùng chất xúc tác acid", "Tăng thể tích bình phản ứng"],
          correctIndex: 0,
          explanation: "Phản ứng thuận làm giảm số mol khí và tỏa nhiệt, do đó tăng áp suất và giữ nhiệt độ thích hợp làm cân bằng dịch chuyển sang chiều tạo NH₃.",
        },
      },
      {
        stepIndex: 2,
        fromName: "NH₃",
        fromFormula: "\\ce{NH3}",
        toName: "NO",
        toFormula: "\\ce{NO}",
        conditionLabel: "O₂, Pt, 850-900°C",
        balancedEquation: "\\ce{4NH3 + 5O2 ->[Pt, 850-900^\\circ C] 4NO + 6H2O}",
        conditions: "Oxi hóa NH₃ bằng khí O₂ qua lưới xúc tác bạch kim Pt ở 850 - 900°C (Quy trình Ostwald).",
        reactionType: "Oxi hóa có xúc tác",
        phenomenon: "Lưới bạch kim nóng đỏ rực rỡ, sinh ra khí không màu NO.",
        practiceQuestion: {
          question: "Nếu đốt cháy NH₃ trong khí O₂ không có chất xúc tác Pt thì sản phẩm thu được là:",
          options: ["N₂ và H₂O", "NO và H₂O", "NO₂ và H₂O", "HNO₃"],
          correctIndex: 0,
          explanation: "Không có xúc tác Pt, NH₃ cháy với ngọn lửa màu vàng tạo khí N₂ và H₂O.",
        },
      },
      {
        stepIndex: 3,
        fromName: "NO",
        fromFormula: "\\ce{NO}",
        toName: "NO₂",
        toFormula: "\\ce{NO2}",
        conditionLabel: "O₂ không khí ở nhiệt độ thường",
        balancedEquation: "\\ce{2NO + O2 -> 2NO2 (màu nâu đỏ)}",
        conditions: "Nhiệt độ phòng, phản ứng diễn ra tức thì khi tiếp xúc không khí.",
        reactionType: "Phản ứng oxi hóa tự phát",
        phenomenon: "Khí không màu NO lập tức hóa thành MÀU NÂU ĐỎ đặc trưng của Nitrogen dioxide (NO₂).",
        practiceQuestion: {
          question: "Khí NO₂ có màu đặc trưng nào sau đây?",
          options: ["Màu nâu đỏ", "Không màu", "Màu vàng lục", "Màu xanh lam"],
          correctIndex: 0,
          explanation: "Khí NO₂ ở nhiệt độ phòng có màu nâu đỏ rất đặc trưng.",
        },
      },
      {
        stepIndex: 4,
        fromName: "NO₂",
        fromFormula: "\\ce{NO2}",
        toName: "HNO₃",
        toFormula: "\\ce{HNO3}",
        conditionLabel: "O₂ + H₂O",
        balancedEquation: "\\ce{4NO2 + O2 + 2H2O -> 4HNO3}",
        conditions: "Hấp thụ hỗn hợp khí NO₂ và O₂ vào tháp nước.",
        reactionType: "Phản ứng hấp thụ tạo acid",
        phenomenon: "Màu nâu đỏ của khí biến mất, tạo dung dịch Nitric acid có tính acid mạnh và tính oxi hóa mạnh.",
        practiceQuestion: {
          question: "Quá trình hấp thụ NO₂ vào nước có mặt O₂ tạo thành dung dịch gì?",
          options: ["Dung dịch HNO₃", "Dung dịch NH₃", "Dung dịch NH₄NO₃", "Dung dịch H₂SO₄"],
          correctIndex: 0,
          explanation: "4NO₂ + O₂ + 2H₂O → 4HNO₃.",
        },
      },
      {
        stepIndex: 5,
        fromName: "HNO₃",
        fromFormula: "\\ce{HNO3}",
        toName: "NH₄NO₃",
        toFormula: "\\ce{NH4NO3}",
        conditionLabel: "Khí NH₃",
        balancedEquation: "\\ce{NH3 + HNO3 -> NH4NO3 (phân đạm 2 lá)}",
        conditions: "Dẫn khí NH₃ vào dung dịch acid HNO₃.",
        reactionType: "Phản ứng trung hòa acid - base",
        phenomenon: "Tạo muối Ammonium nitrate dạng tinh thể rắn màu trắng, dễ tan trong nước, dùng làm phân bón cung cấp đạm.",
        practiceQuestion: {
          question: "Muối NH₄NO₃ được sử dụng trong nông nghiệp chủ yếu làm:",
          options: ["Phân đạm cung cấp nguyên tố Nitrogen", "Phân lân cung cấp Phosphorus", "Phân kali cung cấp Potassium", "Thuốc trừ sâu"],
          correctIndex: 0,
          explanation: "NH₄NO₃ chứa 35% hàm lượng Nitrogen, là loại phân đạm có hàm lượng đạm rất cao.",
        },
      },
    ],
  },
  {
    id: "inorganic-sulfur-acid",
    title: "Chuỗi Vô Cơ 4: Quặng Pyrite (FeS₂) ➔ SO₂ ➔ SO₃ ➔ H₂SO₄ ➔ Oleum",
    shortTitle: "Quặng Pyrite ➔ H₂SO₄",
    category: "VÔ CƠ",
    grade: 10,
    colorAccent: "#EAB308",
    description: "Quy trình tiếp xúc 3 giai đoạn sản xuất Sulfuric acid trong công nghiệp từ quặng vàng găm Pyrite sắt.",
    mysteryMaskIndex: 3, // Ẩn SO3 thành [X]
    nodes: [
      { formula: "\\ce{FeS2}", name: "Pyrite", state: "Khoáng vật vàng găm" },
      { formula: "\\ce{SO2}", name: "Sulfur dioxide", state: "Khí mùi hắc" },
      { formula: "\\ce{SO3}", name: "Sulfur trioxide", state: "Lỏng/Hơi" },
      { formula: "\\ce{H2SO4}", name: "Sulfuric acid", state: "Chất lỏng sánh" },
      { formula: "\\ce{H2SO4.nSO3}", name: "Oleum", state: "Chất lỏng bốc khói" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "FeS₂",
        fromFormula: "\\ce{FeS2}",
        toName: "SO₂",
        toFormula: "\\ce{SO2}",
        conditionLabel: "Đốt trong O₂ (lò nung)",
        balancedEquation: "\\ce{4FeS2 + 11O2 ->[t^\\circ] 2Fe2O3 + 8SO2 ^}",
        conditions: "Nung quặng pyrite nghiền mịn trong lò đốt quặng ở nhiệt độ cao 700 - 800°C.",
        reactionType: "Phản ứng đốt cháy quặng sulfide",
        phenomenon: "Quặng cháy tạo bột màu nâu đỏ Fe₂O₃ và khí SO₂ mùi hắc nồng nặc.",
        practiceQuestion: {
          question: "Đốt cháy 1 mol FeS₂ hoàn toàn thu được bao nhiêu mol khí SO₂?",
          options: ["2 mol", "1 mol", "4 mol", "8 mol"],
          correctIndex: 0,
          explanation: "4FeS₂ → 8SO₂ (tỉ lệ 1 : 2, đốt 1 mol FeS₂ thu được đúng 2 mol SO₂).",
        },
      },
      {
        stepIndex: 2,
        fromName: "SO₂",
        fromFormula: "\\ce{SO2}",
        toName: "SO₃",
        toFormula: "\\ce{SO3}",
        conditionLabel: "O₂, V₂O₅, 450°C",
        balancedEquation: "\\ce{2SO2 + O2 <=>[V2O5, 450^\\circ C] 2SO3}",
        conditions: "Xúc tác Vanadium(V) oxide V₂O₅ ở nhiệt độ khoảng 450°C.",
        reactionType: "Oxi hóa có xúc tác thuận nghịch",
        phenomenon: "Khí SO₂ phản ứng với O₂ chuyển thành hơi Sulfur trioxide (SO₃).",
        practiceQuestion: {
          question: "Chất xúc tác bắt buộc trong giai đoạn oxi hóa SO₂ thành SO₃ là:",
          options: ["V₂O₅", "Fe", "Pt", "Ni"],
          correctIndex: 0,
          explanation: "V₂O₅ (Vanadium pentoxide) là chất xúc tác kinh điển trong tháp tiếp xúc sản xuất acid sulfuric.",
        },
      },
      {
        stepIndex: 3,
        fromName: "SO₃",
        fromFormula: "\\ce{SO3}",
        toName: "H₂SO₄",
        toFormula: "\\ce{H2SO4}",
        conditionLabel: "H₂SO₄ đặc 98% (tạo Oleum rồi pha loãng)",
        balancedEquation: "\\ce{SO3 + H2O -> H2SO4 (rất tỏa nhiệt)}",
        conditions: "Trong công nghiệp, dùng H₂SO₄ đặc 98% để hấp thụ SO₃ tạo Oleum, sau đó pha loãng Oleum với nước để tránh tạo mù acid khó thu hồi.",
        reactionType: "Hợp nước",
        phenomenon: "Dung dịch tỏa nhiệt cực kỳ mãnh liệt, tạo chất lỏng sánh như dầu ăn.",
        practiceQuestion: {
          question: "Tại sao trong công nghiệp người ta không dùng nước cất trực tiếp để hấp thụ khí SO₃?",
          options: [
            "Vì phản ứng tỏa nhiệt dữ dội tạo màn sương mù acid H₂SO₄ bay theo dòng khí khó thu hồi",
            "Vì SO₃ không tan trong nước",
            "Vì tạo dung dịch loãng vô ích",
            "Vì nước phá hủy tháp hấp thụ",
          ],
          correctIndex: 0,
          explanation: "Hấp thụ SO₃ trực tiếp bằng nước tạo màn sương mù acid cực mịn không ngưng tụ được, bay thoát ra ngoài gây ô nhiễm.",
        },
      },
      {
        stepIndex: 4,
        fromName: "H₂SO₄",
        fromFormula: "\\ce{H2SO4}",
        toName: "Oleum",
        toFormula: "\\ce{H2SO4.nSO3}",
        conditionLabel: "Hấp thụ thêm SO₃ khí",
        balancedEquation: "\\ce{H2SO4 + n SO3 -> H2SO4 . n SO3 (Oleum)}",
        conditions: "Sục tiếp khí SO₃ vào dung dịch H₂SO₄ đặc 98%.",
        reactionType: "Tạo acid bốc khói",
        phenomenon: "Thu được chất lỏng Oleum bốc khói mù mịt trong không khí ẩm.",
        practiceQuestion: {
          question: "Oleum là công thức hóa học biểu diễn của hỗn hợp nào?",
          options: ["H₂SO₄ ngậm thêm SO₃", "H₂SO₄ loãng", "H₂SO₄ ngậm nước", "SO₂ tan trong nước"],
          correctIndex: 0,
          explanation: "Oleum có công thức chung H₂SO₄·nSO₃ (acid sulfuric bốc khói).",
        },
      },
    ],
  },
  {
    id: "inorganic-calcium-water",
    title: "Chuỗi Vô Cơ 5: Đá Vôi (CaCO₃) ➔ Vôi Sống (CaO) ➔ Ca(OH)₂ ➔ Ca(HCO₃)₂ ➔ CaCO₃",
    shortTitle: "Đá Vôi ➔ Nước Cứng",
    category: "VÔ CƠ",
    grade: 11,
    colorAccent: "#6366F1",
    description: "Hiện tượng xâm thực đá vôi tạo hang động thạch nhũ và bản chất của nước cứng tạm thời.",
    mysteryMaskIndex: 4, // Ẩn Ca(HCO3)2 thành [X]
    nodes: [
      { formula: "\\ce{CaCO3}", name: "Đá vôi", state: "Rắn trắng" },
      { formula: "\\ce{CaO}", name: "Vôi sống", state: "Rắn cục" },
      { formula: "\\ce{Ca(OH)2}", name: "Vôi tôi / Nước vôi", state: "Dung dịch kiềm" },
      { formula: "\\ce{Ca(HCO3)2}", name: "Calcium hydrogencarbonate", state: "Dung dịch nước cứng" },
      { formula: "\\ce{CaCO3}", name: "Thạch nhũ đá vôi", state: "Kết tủa trắng" },
    ],
    steps: [
      {
        stepIndex: 1,
        fromName: "CaCO₃",
        fromFormula: "\\ce{CaCO3}",
        toName: "CaO",
        toFormula: "\\ce{CaO}",
        conditionLabel: "Nung lò vôi (900-1000°C)",
        balancedEquation: "\\ce{CaCO3 ->[900-1000^\\circ C] CaO + CO2 ^}",
        conditions: "Nung đá vôi trong lò thủ công hoặc lò liên hoàn công nghiệp.",
        reactionType: "Nhiệt phân muối carbonate",
        phenomenon: "Đá vôi xốp dần, sinh khí CO₂, thu được cục vôi sống CaO màu trắng.",
        practiceQuestion: {
          question: "Nhiệt phân 100g CaCO₃ nguyên chất thu được bao nhiêu gam vôi sống CaO?",
          options: ["56g", "44g", "100g", "28g"],
          correctIndex: 0,
          explanation: "100g CaCO₃ (1 mol) phân hủy cho 1 mol CaO = 56g và 1 mol CO₂ = 44g.",
        },
      },
      {
        stepIndex: 2,
        fromName: "CaO",
        fromFormula: "\\ce{CaO}",
        toName: "Ca(OH)₂",
        toFormula: "\\ce{Ca(OH)2}",
        conditionLabel: "H₂O (Tôi vôi)",
        balancedEquation: "\\ce{CaO + H2O -> Ca(OH)2 (tỏa nhiều nhiệt)}",
        conditions: "Rót nước vào vôi cục.",
        reactionType: "Phản ứng tôi vôi",
        phenomenon: "Cục vôi sôi sùng sục, hơi nước bốc lên mù mịt, tỏa nhiệt dữ dội làm nước sôi, vôi nở thành bột nhão trắng.",
        practiceQuestion: {
          question: "Quá trình tôi vôi CaO bằng nước là phản ứng:",
          options: ["Tỏa nhiệt cực kỳ mạnh", "Thu nhiệt mạnh", "Không tỏa không thu", "Phản ứng phân hủy"],
          correctIndex: 0,
          explanation: "Tôi vôi là phản ứng tỏa nhiệt rất mạnh có thể làm bỏng nặng nếu không cẩn thận.",
        },
      },
      {
        stepIndex: 3,
        fromName: "Ca(OH)₂",
        fromFormula: "\\ce{Ca(OH)2}",
        toName: "Ca(HCO₃)₂",
        toFormula: "\\ce{Ca(HCO3)2}",
        conditionLabel: "CO₂ dư + H₂O",
        balancedEquation: "\\ce{Ca(OH)2 + 2CO2 -> Ca(HCO3)2}",
        conditions: "Sục khí CO₂ liên tục đến dư vào nước vôi trong.",
        reactionType: "Tạo muối acid tan",
        phenomenon: "Nước vôi ban đầu đục do tạo CaCO₃, sau đó tiếp tục sục CO₂ thì dung dịch trong suốt trở lại tạo Ca(HCO₃)₂.",
        practiceQuestion: {
          question: "Muối Ca(HCO₃)₂ tan trong nước gây ra loại nước cứng nào sau đây?",
          options: ["Nước cứng tạm thời", "Nước cứng vĩnh cửu", "Nước mềm", "Nước cứng toàn phần chỉ chứa Cl⁻"],
          correctIndex: 0,
          explanation: "Muối Ca(HCO₃)₂ và Mg(HCO₃)₂ là nguyên nhân gây ra tính cứng tạm thời của nước.",
        },
      },
      {
        stepIndex: 4,
        fromName: "Ca(HCO₃)₂",
        fromFormula: "\\ce{Ca(HCO3)2}",
        toName: "CaCO₃",
        toFormula: "\\ce{CaCO3}",
        conditionLabel: "Đun sôi hoặc mất CO₂ (thạch nhũ)",
        balancedEquation: "\\ce{Ca(HCO3)2 ->[t^\\circ] CaCO3 v + CO2 ^ + H2O}",
        conditions: "Đun nóng nước cứng hoặc nước nhỏ giọt từ từ mất khí CO₂ trong hang động theo thời gian hàng triệu năm.",
        reactionType: "Nhiệt phân muối hydrogencarbonate",
        phenomenon: "Đáy ấm đun nước bám cặn trắng CaCO₃; trong hang động tạo nên các thạch nhũ đá vôi tuyệt đẹp.",
        practiceQuestion: {
          question: "Phương pháp đơn giản nhất để làm mềm nước cứng tạm thời tại gia đình là:",
          options: ["Đun sôi nước", "Thêm acid HCl", "Thêm muối ăn NaCl", "Sục thêm khí CO₂"],
          correctIndex: 0,
          explanation: "Khi đun sôi, Ca(HCO₃)₂ phân hủy tạo kết tủa CaCO₃ cặn lắng xuống đáy, loại bỏ được ion Ca²⁺ ra khỏi nước.",
        },
      },
    ],
  },
];

const MYSTERY_DISTRACTORS: Record<string, Array<{ formula: string; name: string }>> = {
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

export default function ReactionChainsPage() {
  const [selectedChainId, setSelectedChainId] = useState<string>("organic-carb-ester");
  const [activeCategory, setActiveCategory] = useState<ChainCategory>("ALL");
  const [isMysteryMode, setIsMysteryMode] = useState(false);
  const [revealedNodes, setRevealedNodes] = useState<Record<string, boolean>>({});
  const [mysteryChallenge, setMysteryChallenge] = useState<{
    chainId: string;
    nodeIndex: number;
  } | null>(null);
  const [mysteryChoiceFormula, setMysteryChoiceFormula] = useState<string | null>(null);
  const [mysteryFeedback, setMysteryFeedback] = useState<"idle" | "wrong" | "correct">("idle");

  const [activeStep, setActiveStep] = useState<ReactionStep | null>(
    REACTION_CHAINS[0].steps[0]
  );
  const [userQuizChoice, setUserQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // AI Chain Search Assistant State
  const [aiStartCompound, setAiStartCompound] = useState("");
  const [aiTargetCompound, setAiTargetCompound] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [isAiBoxOpen, setIsAiBoxOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const totalChainsCount = REACTION_CHAINS.length;
  const organicChainsCount = useMemo(
    () => REACTION_CHAINS.filter((c) => c.category === "HỮU CƠ").length,
    []
  );
  const inorganicChainsCount = useMemo(
    () => REACTION_CHAINS.filter((c) => c.category === "VÔ CƠ").length,
    []
  );

  // Filter chains by category/grade
  const filteredChains = useMemo(() => {
    if (activeCategory === "ALL") return REACTION_CHAINS;
    if (activeCategory === "ORGANIC") return REACTION_CHAINS.filter((c) => c.category === "HỮU CƠ");
    if (activeCategory === "INORGANIC") return REACTION_CHAINS.filter((c) => c.category === "VÔ CƠ");
    if (activeCategory === "GRADE_10") return REACTION_CHAINS.filter((c) => c.grade === 10);
    if (activeCategory === "GRADE_11") return REACTION_CHAINS.filter((c) => c.grade === 11);
    if (activeCategory === "GRADE_12") return REACTION_CHAINS.filter((c) => c.grade === 12);
    return REACTION_CHAINS;
  }, [activeCategory]);

  const currentChain =
    REACTION_CHAINS.find((c) => c.id === selectedChainId) || filteredChains[0] || REACTION_CHAINS[0];

  const isCurrentChainMasked = Boolean(
    isMysteryMode &&
      currentChain.mysteryMaskIndex &&
      !revealedNodes[`${currentChain.id}-${currentChain.mysteryMaskIndex}`]
  );

  const maskedNode = useMemo(() => {
    if (!isCurrentChainMasked || !currentChain.mysteryMaskIndex) return null;
    return currentChain.nodes[currentChain.mysteryMaskIndex - 1] ?? null;
  }, [isCurrentChainMasked, currentChain]);

  const displayedHeaderTitle = useMemo(() => {
    if (!isCurrentChainMasked || !currentChain.mysteryMaskIndex) return currentChain.title;
    const prefix = currentChain.title.split(":")[0];
    const maskedChainStr = currentChain.nodes
      .map((n, idx) => (idx + 1 === currentChain.mysteryMaskIndex ? "[X]" : n.name))
      .join(" ➔ ");
    return `${prefix}: ${maskedChainStr}`;
  }, [isCurrentChainMasked, currentChain]);

  const displayedHeaderDescription = useMemo(() => {
    if (!isCurrentChainMasked || !maskedNode) return currentChain.description;
    return maskChainText(currentChain.description, maskedNode);
  }, [isCurrentChainMasked, currentChain.description, maskedNode]);

  const displayedQuiz = useMemo(() => {
    if (!activeStep) return null;
    const shuffled = shuffleQuizQuestion(
      activeStep.practiceQuestion,
      `${currentChain.id}:${activeStep.stepIndex}`
    );
    if (!isCurrentChainMasked || !maskedNode) return shuffled;
    return {
      ...shuffled,
      question: maskChainText(shuffled.question, maskedNode),
      options: shuffled.options.map((o) => maskChainText(o, maskedNode)),
      explanation: maskChainText(shuffled.explanation, maskedNode),
    };
  }, [activeStep, currentChain.id, isCurrentChainMasked, maskedNode]);

  const getMaskedStepEndpoints = (step: ReactionStep) => {
    if (!isCurrentChainMasked || !currentChain.mysteryMaskIndex) {
      return { fromName: step.fromName, toName: step.toName };
    }
    const maskIdx = currentChain.mysteryMaskIndex;
    return {
      fromName: step.stepIndex === maskIdx ? "[X]" : step.fromName,
      toName: step.stepIndex === maskIdx - 1 ? "[X]" : step.toName,
    };
  };

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -320, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 320, behavior: "smooth" });
    }
  };

  const handleSelectStep = (step: ReactionStep) => {
    setActiveStep(step);
    setUserQuizChoice(null);
    setQuizSubmitted(false);
  };

  const handleSelectChain = (id: string) => {
    setSelectedChainId(id);
    const chain = REACTION_CHAINS.find((c) => c.id === id) || REACTION_CHAINS[0];
    setActiveStep(chain.steps[0]);
    setUserQuizChoice(null);
    setQuizSubmitted(false);
    setMysteryChallenge(null);
    setMysteryChoiceFormula(null);
    setMysteryFeedback("idle");
  };

  const handleRevealMysteryNode = (chainId: string, index: number) => {
    setRevealedNodes((prev) => ({
      ...prev,
      [`${chainId}-${index}`]: true,
    }));
  };

  const handleOpenMysteryChallenge = (chainId: string, nodeIndex: number) => {
    setMysteryChallenge({ chainId, nodeIndex });
    setMysteryChoiceFormula(null);
    setMysteryFeedback("idle");
  };

  const activeMysteryData = useMemo(() => {
    if (!mysteryChallenge || !isMysteryMode || mysteryChallenge.chainId !== currentChain.id) {
      return null;
    }
    const targetNode = currentChain.nodes[mysteryChallenge.nodeIndex - 1];
    if (!targetNode) return null;

    const prevNode = mysteryChallenge.nodeIndex > 1 ? currentChain.nodes[mysteryChallenge.nodeIndex - 2] : null;
    const nextNode =
      mysteryChallenge.nodeIndex < currentChain.nodes.length
        ? currentChain.nodes[mysteryChallenge.nodeIndex]
        : null;
    const incomingStep = currentChain.steps.find(
      (s) => s.stepIndex === mysteryChallenge.nodeIndex - 1
    );
    const outgoingStep = currentChain.steps.find(
      (s) => s.stepIndex === mysteryChallenge.nodeIndex
    );

    const distractors = MYSTERY_DISTRACTORS[currentChain.id] || [];
    const sorted = [
      { formula: targetNode.formula, name: targetNode.name },
      ...distractors.filter((d) => d.formula !== targetNode.formula).slice(0, 3),
    ].sort((a, b) => a.name.localeCompare(b.name));

    const shift = (currentChain.id.length + mysteryChallenge.nodeIndex) % sorted.length;
    const options = [...sorted.slice(shift), ...sorted.slice(0, shift)];

    return {
      targetNode,
      prevNode,
      nextNode,
      incomingStep,
      outgoingStep,
      options,
    };
  }, [mysteryChallenge, isMysteryMode, currentChain]);

  // Call AI Socratic Chain Planner
  const handleAiSolveChain = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiStartCompound.trim() || !aiTargetCompound.trim()) return;

    setAiLoading(true);
    setAiResult(null);
    try {
      const res = await fetch("/api/student/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "reaction-chain",
          startCompound: aiStartCompound.trim(),
          targetCompound: aiTargetCompound.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setAiResult(data.replyText);
      } else {
        setAiResult("Gia sư AI hiện chưa thể phân tích chuỗi này. Vui lòng thử lại với tên hóa chất khác.");
      }
    } catch {
      setAiResult("Lỗi kết nối tới Trí tuệ nhân tạo Gemini Socratic.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 space-y-8">
      {/* Header & Feature Badges */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-sky-500/35 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-sky-500/15 text-sky-400 border border-sky-500/40">
                <GitFork className="w-3.5 h-3.5 shrink-0" />
                DYNAMIC REACTION GRAPHS • GDPT 2018 (TRỌN BỘ {totalChainsCount} CHUỖI)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40 whitespace-nowrap shrink-0">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                DẠNG BÀI ẨN SỐ [X, Y, Z] ĐỀ THI 2025
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Sơ Đồ Chuỗi Phản Ứng Động
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Hệ thống hóa toàn bộ chuỗi phản ứng Vô cơ &amp; Hữu cơ THPT: Bấm từng mũi tên để tra cứu phương trình
              cân bằng, điều kiện nhiệt độ/chất xúc tác, hiện tượng thực tế và luyện giải bẫy câu hỏi trắc nghiệm.
            </p>
          </div>

          {/* Action buttons: AI Planner + Mystery Mode Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAiBoxOpen((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-bold text-xs flex items-center gap-2 transition cursor-pointer shadow-md shadow-purple-500/15 whitespace-nowrap shrink-0"
            >
              <Bot className="w-4 h-4 text-purple-400 shrink-0" />
              <span>{isAiBoxOpen ? "Đóng AI Tra Cứu" : "AI Tra Cứu Chuỗi"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMysteryMode((v) => {
                  const next = !v;
                  if (!next) {
                    setMysteryChallenge(null);
                    setMysteryChoiceFormula(null);
                    setMysteryFeedback("idle");
                  }
                  return next;
                });
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer border whitespace-nowrap shrink-0 ${
                isMysteryMode
                  ? "bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/25 font-black"
                  : "bg-slate-900 text-amber-300 border-amber-500/40 hover:bg-slate-800"
              }`}
            >
              {isMysteryMode ? <EyeOff className="w-4 h-4 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
              <span>{isMysteryMode ? "Tắt Ẩn Số [X, Y]" : "Luyện Thi Ẩn Số [X, Y]"}</span>
            </button>
          </div>
        </div>

        {/* AI Socratic Chain Assistant Drawer */}
        {isAiBoxOpen && (
          <div className="p-5 rounded-2xl bg-purple-950/40 border border-purple-500/40 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-purple-200">
                <Bot className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Trợ Lý AI Phân Tích &amp; Lập Lộ Trình Chuỗi Chuyển Hóa (Gemini Socratic)</span>
              </div>
              <span className="text-[11px] text-purple-300 font-mono whitespace-nowrap shrink-0">Chuẩn GDPT 2018</span>
            </div>

            <form onSubmit={handleAiSolveChain} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={aiStartCompound}
                  onChange={(e) => setAiStartCompound(e.target.value)}
                  placeholder="Chất xuất phát (VD: CH4, CaC2, N2, FeS2...)"
                  className="h-10 w-full px-3.5 rounded-xl bg-slate-900 border border-purple-500/40 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>
              <div className="md:col-span-1 flex justify-center text-purple-400 font-bold">
                <span className="inline-block rotate-90 md:rotate-0">➔</span>
              </div>
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={aiTargetCompound}
                  onChange={(e) => setAiTargetCompound(e.target.value)}
                  placeholder="Chất đích (VD: PVC, Cao su Buna, H2SO4...)"
                  className="h-10 w-full px-3.5 rounded-xl bg-slate-900 border border-purple-500/40 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={aiLoading || !aiStartCompound || !aiTargetCompound}
                  className="h-10 w-full px-4 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      <span>Đang giải...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      <span>Vẽ Chuỗi</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[11px] text-slate-400">Gợi ý nhanh:</span>
              {[
                { s: "CH4", t: "Nhựa PVC", label: "CH₄ ➔ Nhựa PVC" },
                { s: "CaC2", t: "Cao su Buna", label: "CaC₂ ➔ Cao su Buna" },
                { s: "N2", t: "Phân đạm NH4NO3", label: "N₂ ➔ Phân đạm NH₄NO₃" },
                { s: "FeS2", t: "H2SO4", label: "FeS₂ ➔ H₂SO₄" },
                { s: "Benzene", t: "Aniline", label: "Benzene ➔ Aniline" },
              ].map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setAiStartCompound(preset.s);
                    setAiTargetCompound(preset.t);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-purple-500/30 text-[11px] font-mono text-purple-200 transition cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* AI Result Card */}
            {aiResult && (
              <div className="p-4 rounded-xl bg-slate-950/90 border border-purple-500/50 space-y-2 text-xs text-slate-200 leading-relaxed max-h-80 overflow-y-auto">
                <ChemFormula content={aiResult} />
              </div>
            )}
          </div>
        )}

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setActiveCategory("ALL")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "ALL"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tất cả ({totalChainsCount} Chuỗi)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("GRADE_12")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "GRADE_12"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Lớp 12 (Ôn thi THPT)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("GRADE_11")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "GRADE_11"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lớp 11</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("GRADE_10")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "GRADE_10"
                ? "bg-[#00F5D4] text-slate-950 shadow-md shadow-[#00F5D4]/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Lớp 10</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("ORGANIC")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "ORGANIC"
                ? "bg-purple-500 text-white shadow-md shadow-purple-500/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <span>Hóa Hữu Cơ ({organicChainsCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveCategory("INORGANIC")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeCategory === "INORGANIC"
                ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <span>Hóa Vô Cơ ({inorganicChainsCount})</span>
          </button>
        </div>

        {/* Tab switcher chuỗi phản ứng */}
        <div className="flex flex-wrap gap-2 pt-2">
          {filteredChains.map((chain) => (
            <button
              key={chain.id}
              type="button"
              onClick={() => handleSelectChain(chain.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                selectedChainId === chain.id
                  ? "bg-slate-900 border text-white shadow-lg"
                  : "bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700"
              }`}
              style={
                selectedChainId === chain.id
                  ? {
                      borderColor: chain.colorAccent,
                      color: chain.colorAccent,
                      boxShadow: `0 0 16px ${chain.colorAccent}25`,
                    }
                  : {}
              }
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: chain.colorAccent }}
              />
              <span>
                {isMysteryMode &&
                chain.mysteryMaskIndex &&
                !revealedNodes[`${chain.id}-${chain.mysteryMaskIndex}`]
                  ? maskChainText(
                      chain.shortTitle,
                      chain.nodes[chain.mysteryMaskIndex - 1] ?? null
                    )
                  : chain.shortTitle}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-normal whitespace-nowrap shrink-0">
                {chain.category} - Lớp {chain.grade}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Interactive Graph Canvas */}
      <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: currentChain.colorAccent }}
              />
              {displayedHeaderTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{displayedHeaderDescription}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-400 hidden sm:inline">
              {currentChain.steps.length} Giai đoạn chuyển hóa
            </span>
            {/* Scroll Navigation Buttons */}
            <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={scrollLeft}
                aria-label="Cuộn sang trái"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Cuộn sang trái"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono font-bold text-slate-400 px-1 select-none">
                Cuộn chuỗi
              </span>
              <button
                type="button"
                onClick={scrollRight}
                aria-label="Cuộn sang phải"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Cuộn sang phải"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Nodes & Arrows Flow with custom scrollbar */}
        <div className="space-y-2">
          <div
            ref={scrollContainerRef}
            className="p-4 sm:p-6 rounded-2xl bg-slate-950/95 border border-slate-800/90 overflow-x-auto scroll-smooth focus:outline-none"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "#334155 #0A0F1D",
            }}
          >
            <div className="flex items-center gap-2 sm:gap-3.5 min-w-max py-3 pr-8">
              {currentChain.nodes.map((node, idx) => {
                const matchingStep = currentChain.steps.find((s) => s.stepIndex === idx + 1);
                const isSourceActive = activeStep?.stepIndex === idx + 1;
                const isTargetActive = activeStep?.stepIndex === idx;

                const isMysteryMasked =
                  isMysteryMode &&
                  currentChain.mysteryMaskIndex === idx + 1 &&
                  !revealedNodes[`${currentChain.id}-${idx + 1}`];

                return (
                  <React.Fragment key={idx}>
                    {/* Molecule Node */}
                    <div
                      onClick={() => {
                        if (isMysteryMasked) {
                          handleOpenMysteryChallenge(currentChain.id, idx + 1);
                        }
                      }}
                      className={`flex flex-col items-center justify-center p-3.5 sm:p-4 rounded-2xl border transition-all text-center min-w-[150px] sm:min-w-[170px] w-max max-w-[280px] overflow-visible shrink-0 cursor-pointer ${
                        isMysteryMasked
                          ? "bg-amber-950/30 border-amber-500/60 shadow-lg shadow-amber-500/15 animate-pulse"
                          : isSourceActive || isTargetActive
                          ? "bg-slate-900 border-[#00F5D4] shadow-lg shadow-[#00F5D4]/25 scale-105 ring-2 ring-[#00F5D4]/30"
                          : "bg-slate-900/70 border-slate-800/90 hover:border-slate-700"
                      }`}
                    >
                      <div className="text-[11px] font-mono text-slate-400 mb-1">({idx + 1})</div>
                      <div className="text-sm sm:text-base font-bold text-white font-mono my-1 px-1 overflow-visible">
                        {isMysteryMasked ? (
                          <span className="text-amber-400 font-black text-lg px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 whitespace-nowrap">
                            ? Ẩn số [X] ?
                          </span>
                        ) : (
                          <ChemFormula content={node.formula} />
                        )}
                      </div>
                      <div className="text-xs font-semibold text-slate-200 mt-0.5 leading-snug break-words">
                        {isMysteryMasked ? (
                          <span className="text-amber-300 text-[11px]">Bấm để giải mã chất</span>
                        ) : (
                          node.name
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">{node.state}</div>
                    </div>

                    {/* Transition Arrow Button */}
                    {matchingStep && (() => {
                      const endpoints = getMaskedStepEndpoints(matchingStep);
                      return (
                      <button
                        type="button"
                        onClick={() => handleSelectStep(matchingStep)}
                        className={`group flex flex-col items-center justify-center gap-1 px-3 py-1.5 rounded-2xl border transition-all cursor-pointer min-w-[156px] max-w-[200px] shrink-0 ${
                          activeStep?.stepIndex === matchingStep.stepIndex
                            ? "bg-[#00F5D4]/15 border-[#00F5D4] text-[#00F5D4] shadow-md shadow-[#00F5D4]/30 scale-105 ring-2 ring-[#00F5D4]/30"
                            : "bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white"
                        }`}
                        title={`Bấm để xem phản ứng Bước ${matchingStep.stepIndex}: ${endpoints.fromName} -> ${endpoints.toName}`}
                      >
                        <span className="text-[10px] font-mono font-bold uppercase tracking-tight text-center px-1 leading-tight break-words whitespace-normal">
                          {matchingStep.conditionLabel}
                        </span>
                        <div className="flex items-center gap-1 font-mono text-xs font-black">
                          <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition text-[#00F5D4]" />
                        </div>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-950/70 border border-slate-800/80 opacity-85 whitespace-nowrap shrink-0">
                          Bước {matchingStep.stepIndex}
                        </span>
                      </button>
                      );
                    })()}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Scroll instruction & current step summary */}
          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-1 px-1 gap-2">
            <span className="flex items-center gap-1.5 text-slate-400">
              <MoveHorizontal className="w-3.5 h-3.5 text-[#00F5D4]" />
              Cuộn ngang hoặc bấm nút mũi tên để xem trọn vẹn toàn bộ các chất trong chuỗi
            </span>
            <span className="font-mono text-slate-300">
              Đang chọn:{" "}
              <strong className="text-[#00F5D4]">
                {activeStep
                  ? (() => {
                      const ep = getMaskedStepEndpoints(activeStep);
                      return `${ep.fromName} ➔ ${ep.toName}`;
                    })()
                  : ""}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Mystery Challenge Card */}
      {isMysteryMode &&
        mysteryChallenge &&
        activeMysteryData &&
        !revealedNodes[`${mysteryChallenge.chainId}-${mysteryChallenge.nodeIndex}`] && (
          <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-amber-500/50 bg-amber-950/15 space-y-5 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20 pb-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 font-mono font-black text-sm">
                  [X]
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Thử Thách Giải Mã Ẩn Số [X]
                  </h3>
                  <p className="text-xs text-amber-200/80">
                    Xác định chất tại vị trí ({mysteryChallenge.nodeIndex}) dựa vào gợi ý điều kiện phản ứng trong chuỗi
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMysteryChallenge(null);
                  setMysteryChoiceFormula(null);
                  setMysteryFeedback("idle");
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 cursor-pointer"
              >
                Đóng
              </button>
            </div>

            {/* Context Clue */}
            <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-500/30 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs sm:text-sm">
              {activeMysteryData.prevNode && (
                <>
                  <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold">
                    <ChemFormula content={activeMysteryData.prevNode.formula} />
                  </span>
                  <span className="text-amber-300 font-mono text-xs flex items-center gap-1">
                    ➔ ({activeMysteryData.incomingStep?.conditionLabel || "phản ứng"}) ➔
                  </span>
                </>
              )}
              <span className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-300 font-black font-mono">
                [X]
              </span>
              {activeMysteryData.nextNode && (
                <>
                  <span className="text-amber-300 font-mono text-xs flex items-center gap-1">
                    ➔ ({activeMysteryData.outgoingStep?.conditionLabel || "phản ứng"}) ➔
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold">
                    <ChemFormula content={activeMysteryData.nextNode.formula} />
                  </span>
                </>
              )}
            </div>

            {/* 4 Candidate Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeMysteryData.options.map((opt, idx) => {
                const isSelected = mysteryChoiceFormula === opt.formula;
                return (
                  <button
                    key={opt.formula}
                    type="button"
                    onClick={() => {
                      setMysteryChoiceFormula(opt.formula);
                      setMysteryFeedback("idle");
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-amber-500/20 border-amber-400 text-white shadow-md shadow-amber-500/15"
                        : "bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                      <span className="font-bold text-white">
                        <ChemFormula content={opt.formula} />
                      </span>
                      <span className="text-slate-400">— {opt.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {mysteryFeedback === "wrong" && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Chưa chính xác, thử lại nhé!</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  handleRevealMysteryNode(mysteryChallenge.chainId, mysteryChallenge.nodeIndex);
                  setMysteryChallenge(null);
                  setMysteryChoiceFormula(null);
                  setMysteryFeedback("idle");
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                Hé lộ đáp án
              </button>
              <button
                type="button"
                disabled={!mysteryChoiceFormula}
                onClick={() => {
                  if (mysteryChoiceFormula === activeMysteryData.targetNode.formula) {
                    handleRevealMysteryNode(mysteryChallenge.chainId, mysteryChallenge.nodeIndex);
                    setMysteryFeedback("correct");
                  } else {
                    setMysteryFeedback("wrong");
                  }
                }}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Kiểm Tra Đáp Án</span>
              </button>
            </div>
          </section>
        )}

      {/* Reaction Inspector Detail Modal/Card */}
      {activeStep && (() => {
        const activeEndpoints = getMaskedStepEndpoints(activeStep);
        const touchesMasked =
          isCurrentChainMasked &&
          Boolean(currentChain.mysteryMaskIndex) &&
          (activeStep.stepIndex === currentChain.mysteryMaskIndex ||
            activeStep.stepIndex === (currentChain.mysteryMaskIndex ?? 0) - 1);
        const previewEquation = touchesMasked
          ? maskChainText(activeStep.balancedEquation, maskedNode)
          : activeStep.balancedEquation;
        const previewConditions = touchesMasked
          ? maskChainText(activeStep.conditions, maskedNode)
          : activeStep.conditions;
        const previewPhenomenon = touchesMasked
          ? maskChainText(activeStep.phenomenon, maskedNode)
          : activeStep.phenomenon;

        return (
        <section className="lab-glass-card rounded-3xl p-6 sm:p-8 border border-cyan-500/40 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#00F5D4]/15 border border-[#00F5D4]/40 flex items-center justify-center text-[#00F5D4] font-mono font-black text-sm">
                #{activeStep.stepIndex}
              </span>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <span>
                    Giai Đoạn {activeStep.stepIndex}: {activeEndpoints.fromName} ➔ {activeEndpoints.toName}
                  </span>
                </h3>
                <span className="text-xs text-cyan-300 font-mono">
                  Phân loại: {activeStep.reactionType}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-mono text-slate-300">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>{activeStep.conditionLabel}</span>
            </div>
          </div>

          {/* Balanced Chemical Equation Box */}
          <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
            <div className="text-xs font-mono font-bold text-[#00F5D4] uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              {touchesMasked
                ? "PHƯƠNG TRÌNH BƯỚC CHUYỂN HÓA (ĐANG ẨN CHẤT [X]):"
                : "PHƯƠNG TRÌNH HÓA HỌC CHUẨN CÂN BẰNG:"}
            </div>
            <div className="text-base sm:text-lg font-mono text-white overflow-x-auto py-2">
              <ChemFormula content={previewEquation} block />
            </div>
          </div>

          {/* Reaction Conditions & Lab Phenomenon */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                Điều kiện xúc tác &amp; Nhiệt độ:
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                <ChemFormula content={previewConditions} />
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Droplet className="w-3.5 h-3.5 text-cyan-400" />
                Hiện tượng phòng thí nghiệm:
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                <ChemFormula content={previewPhenomenon} />
              </p>
            </div>
          </div>

          {/* Practice Question (Luyện thi trắc nghiệm THPT 2025) */}
          {displayedQuiz && (
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5 uppercase font-mono">
                <HelpCircle className="w-4 h-4 text-purple-400" />
                CÂU HỎI VẬN DỤNG CỦNG CỐ KIẾN THỨC:
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Chuẩn GDPT 2018</span>
            </div>

            <p className="text-xs sm:text-sm font-semibold text-white leading-relaxed">
              <ChemFormula content={displayedQuiz.question} className="font-semibold" />
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {displayedQuiz.options.map((opt, optIdx) => {
                const isSelected = userQuizChoice === optIdx;
                const isCorrect = optIdx === displayedQuiz.correctIndex;
                const showSuccess = quizSubmitted && isCorrect;
                const showError = quizSubmitted && isSelected && !isCorrect;

                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => {
                      if (!quizSubmitted) setUserQuizChoice(optIdx);
                    }}
                    disabled={quizSubmitted}
                    className={`p-3 rounded-xl border text-xs text-left transition flex items-start gap-2.5 cursor-pointer ${
                      showSuccess
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-200"
                        : showError
                        ? "bg-rose-500/20 border-rose-500 text-rose-200"
                        : isSelected
                        ? "bg-purple-500/20 border-purple-500 text-white"
                        : "bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="leading-snug">
                      <ChemFormula content={opt} />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Submit Quiz / Explanation Box */}
            {!quizSubmitted ? (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setQuizSubmitted(true)}
                  disabled={userQuizChoice === null}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Kiểm tra đáp án
                </button>
              </div>
            ) : (
              <div
                className={`p-4 rounded-xl border text-xs space-y-1.5 animate-in fade-in duration-200 ${
                  userQuizChoice === displayedQuiz.correctIndex
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
                    : "bg-rose-500/10 border-rose-500/40 text-rose-200"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  {userQuizChoice === displayedQuiz.correctIndex ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Chính xác! Chúc mừng bạn đã nắm vững kiến thức giai đoạn này.</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-rose-400" />
                      <span>
                        Chưa chính xác! Đáp án đúng là {String.fromCharCode(65 + displayedQuiz.correctIndex)}.
                      </span>
                    </>
                  )}
                </div>
                <p className="text-slate-300 pl-5 leading-relaxed">
                  <strong>Giải thích:</strong> <ChemFormula content={displayedQuiz.explanation} />
                </p>
              </div>
            )}
          </div>
          )}
        </section>
        );
      })()}
    </main>
  );
}
