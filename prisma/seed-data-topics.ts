import { PrismaClient, TextbookSeries, Topic } from "@prisma/client";

export interface TopicIupacTerm {
  symbol: string;
  oldName: string;
  iupacName: string;
}

export interface TopicSeedInput {
  code: string;
  elementSymbol: string;
  atomicNumber: number;
  atomicMass: string;
  title: string;
  grade: 10 | 11 | 12;
  textbookSeries: TextbookSeries;
  colorAccent: string;
  description: string;
  iupacTerms: TopicIupacTerm[];
  orderIndex: number;
}

export const CURRICULUM_TOPICS: readonly TopicSeedInput[] = [
  // 1. LỚP 10 (orderIndex 1..4)
  {
    code: "CHEM10-CH1-ATOM",
    elementSymbol: "At",
    atomicNumber: 1,
    atomicMass: "1.008 u",
    title: "Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
    grade: 10,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#00F5D4",
    description:
      "Thành phần nguyên tử, hạt proton, neutron, electron; orbital nguyên tử (AO), cấu hình electron và quy luật biến đổi tuần hoàn tính kim loại - phi kim.",
    iupacTerms: [
      { symbol: "p, n, e", oldName: "Hạt mang điện", iupacName: "Subatomic particles: Proton, Neutron, Electron" },
      { symbol: "Z", oldName: "Số hiệu nguyên tử", iupacName: "Atomic Number" },
      { symbol: "Na", oldName: "Natri", iupacName: "Sodium" },
      { symbol: "Cl", oldName: "Clo", iupacName: "Chlorine" },
    ],
    orderIndex: 1,
  },
  {
    code: "CHEM10-CH2-BOND",
    elementSymbol: "Bd",
    atomicNumber: 2,
    atomicMass: "14.01 u",
    title: "Liên kết hóa học (Liên kết Ion, Cộng hóa trị & Hydrogen)",
    grade: 10,
    textbookSeries: TextbookSeries.CTST,
    colorAccent: "#38BDF8",
    description:
      "Quy tắc Octet, liên kết ion, liên kết cộng hóa trị có cực và không cực, liên kết hydrogen và tương tác van der Waals.",
    iupacTerms: [
      { symbol: "NaCl", oldName: "Muối ăn", iupacName: "Sodium chloride" },
      { symbol: "H2O", oldName: "Nước", iupacName: "Water / Hydrogen bond" },
      { symbol: "NH3", oldName: "Amoniac", iupacName: "Ammonia" },
      { symbol: "HCl", oldName: "Hiđro clorua", iupacName: "Hydrogen chloride" },
    ],
    orderIndex: 2,
  },
  {
    code: "CHEM10-CH1-THERMO",
    elementSymbol: "En",
    atomicNumber: 3,
    atomicMass: "298.15 K",
    title: "Năng lượng Hóa học & Biến thiên Enthalpy",
    grade: 10,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#F59E0B",
    description:
      "Phản ứng tỏa nhiệt, thu nhiệt, biến thiên Enthalpy chuẩn ΔrH°298 và tính toán theo nhiệt tạo thành chuẩn ΔfH°298 hoặc năng lượng liên kết Eb.",
    iupacTerms: [
      { symbol: "ΔrH°298", oldName: "Nhiệt phản ứng", iupacName: "Standard Enthalpy Change of Reaction" },
      { symbol: "ΔfH°298", oldName: "Nhiệt tạo thành chuẩn", iupacName: "Standard Enthalpy of Formation" },
      { symbol: "Al", oldName: "Nhôm", iupacName: "Aluminium" },
      { symbol: "O2", oldName: "Khí Oxi", iupacName: "Oxygen" },
    ],
    orderIndex: 3,
  },
  {
    code: "CHEM10-CH4-KINETICS",
    elementSymbol: "Vt",
    atomicNumber: 4,
    atomicMass: "55.85 u",
    title: "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
    grade: 10,
    textbookSeries: TextbookSeries.CD,
    colorAccent: "#FF2A85",
    description:
      "Định luật tác dụng khối lượng, các yếu tố ảnh hưởng đến tốc độ phản ứng (nồng độ, nhiệt độ, chất xúc tác), hệ số nhiệt độ Van't Hoff và phương pháp thăng bằng electron.",
    iupacTerms: [
      { symbol: "v", oldName: "Tốc độ phản ứng", iupacName: "Reaction Rate" },
      { symbol: "k", oldName: "Hằng số tốc độ", iupacName: "Rate Constant" },
      { symbol: "MnO2", oldName: "Mangan đioxit", iupacName: "Manganese(IV) oxide" },
      { symbol: "KMnO4", oldName: "Kali pemanganat", iupacName: "Potassium permanganate" },
    ],
    orderIndex: 4,
  },

  // 2. LỚP 11 (orderIndex 5..7)
  {
    code: "CHEM11-CH1-EQUIL",
    elementSymbol: "Cb",
    atomicNumber: 5,
    atomicMass: "18.02 u",
    title: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
    grade: 11,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#10B981",
    description:
      "Phản ứng thuận nghịch, hằng số cân bằng Kc, nguyên lý chuyển dịch cân bằng Le Chatelier, thuyết Bronsted - Lowry, thang pH và chuẩn độ acid - base.",
    iupacTerms: [
      { symbol: "Kc", oldName: "Hằng số cân bằng", iupacName: "Equilibrium constant" },
      { symbol: "pH", oldName: "Độ chua", iupacName: "pH scale" },
      { symbol: "H3O+", oldName: "Ion hiđroni", iupacName: "Hydronium ion" },
      { symbol: "OH-", oldName: "Ion hiđroxit", iupacName: "Hydroxide ion" },
    ],
    orderIndex: 5,
  },
  {
    code: "CHEM11-CH2-NITRO",
    elementSymbol: "Ns",
    atomicNumber: 6,
    atomicMass: "32.06 u",
    title: "Nitrogen, Sulfur và Hiện tượng Mưa acid",
    grade: 11,
    textbookSeries: TextbookSeries.CTST,
    colorAccent: "#8B5CF6",
    description:
      "Đơn chất và hợp chất của Nitrogen (N2, NH3, HNO3), Sulfur (S, SO2, H2SO4), hiện tượng phú dưỡng, mưa acid và quy trình sản xuất công nghiệp.",
    iupacTerms: [
      { symbol: "NH3", oldName: "Amoniac", iupacName: "Ammonia" },
      { symbol: "HNO3", oldName: "Axit nitric", iupacName: "Nitric acid" },
      { symbol: "H2SO4", oldName: "Axit sunfuric", iupacName: "Sulfuric acid" },
      { symbol: "SO2", oldName: "Lưu huỳnh đioxit", iupacName: "Sulfur dioxide" },
    ],
    orderIndex: 6,
  },
  {
    code: "CHEM11-CH6-CARBONYL",
    elementSymbol: "Ca",
    atomicNumber: 7,
    atomicMass: "60.05 u",
    title: "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid",
    grade: 11,
    textbookSeries: TextbookSeries.CTST,
    colorAccent: "#8B5CF6",
    description:
      "Danh pháp thay thế IUPAC, phản ứng tráng bạc với thuốc thử Tollens, phản ứng tạo iodoform và tính chất acid của RCOOH.",
    iupacTerms: [
      { symbol: "CH3CHO", oldName: "Anđehit axetic", iupacName: "Ethanal" },
      { symbol: "CH3COOH", oldName: "Axit axetic", iupacName: "Ethanoic acid" },
      { symbol: "CH3COCH3", oldName: "Axeton", iupacName: "Propanone" },
      { symbol: "Ag", oldName: "Bạc", iupacName: "Silver" },
    ],
    orderIndex: 7,
  },

  // 3. LỚP 12 (orderIndex 8..13)
  {
    code: "CHEM12-CH1-ESTER",
    elementSymbol: "Es",
    atomicNumber: 8,
    atomicMass: "88.11 u",
    title: "Ester — Lipid. Xà phòng và Chất giặt rửa",
    grade: 12,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#00F5D4",
    description:
      "Cấu tạo nhóm ester, phản ứng xà phòng hóa triglyceride, xà phòng và chất giặt rửa tổng hợp cùng phương pháp bảo toàn khối lượng.",
    iupacTerms: [
      { symbol: "CH3COOC2H5", oldName: "Etyl axetat", iupacName: "Ethyl ethanoate" },
      { symbol: "C17H35COOH", oldName: "Axit stearic", iupacName: "Octadecanoic acid / Stearic acid" },
      { symbol: "C3H5(OH)3", oldName: "Glixerol", iupacName: "Glycerol (Propane-1,2,3-triol)" },
      { symbol: "NaOH", oldName: "Natri hiđroxit", iupacName: "Sodium hydroxide" },
    ],
    orderIndex: 8,
  },
  {
    code: "CHEM12-CH2-CARB",
    elementSymbol: "Gl",
    atomicNumber: 9,
    atomicMass: "180.16 u",
    title: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
    grade: 12,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#38BDF8",
    description:
      "Cấu trúc dạng vòng và mạch hở của monosaccharide, disaccharide và polysaccharide; phản ứng tráng bạc, màu xanh tím với iodine và thủy phân xúc tác acid/enzyme.",
    iupacTerms: [
      { symbol: "C6H12O6", oldName: "Glucozơ", iupacName: "Glucose" },
      { symbol: "C12H22O11", oldName: "Saccarozơ", iupacName: "Sucrose" },
      { symbol: "(C6H10O5)n", oldName: "Xenlulozơ", iupacName: "Cellulose" },
      { symbol: "I2", oldName: "Iot", iupacName: "Iodine" },
    ],
    orderIndex: 9,
  },
  {
    code: "CHEM12-CH3-AMINE",
    elementSymbol: "Am",
    atomicNumber: 10,
    atomicMass: "75.07 u",
    title: "Amine — Amino Acid — Peptide — Protein",
    grade: 12,
    textbookSeries: TextbookSeries.CTST,
    colorAccent: "#EC4899",
    description:
      "Bậc của amine, tính lưỡng tính và điện di của amino acid, liên kết peptide, phản ứng màu biuret và sự đông tụ protein.",
    iupacTerms: [
      { symbol: "CH3NH2", oldName: "Metylamin", iupacName: "Methanamine" },
      { symbol: "C6H5NH2", oldName: "Anilin", iupacName: "Aniline / Benzenamine" },
      { symbol: "H2N-CH2-COOH", oldName: "Glyxin", iupacName: "Glycine / 2-aminoethanoic acid" },
      { symbol: "Cu(OH)2", oldName: "Đồng(II) hiđroxit", iupacName: "Copper(II) hydroxide" },
    ],
    orderIndex: 10,
  },
  {
    code: "CHEM12-CH4-POLY",
    elementSymbol: "Po",
    atomicNumber: 11,
    atomicMass: "28.05 u",
    title: "Polymer và Vật liệu Polymer",
    grade: 12,
    textbookSeries: TextbookSeries.CD,
    colorAccent: "#F59E0B",
    description:
      "Phản ứng trùng hợp và trùng ngưng, chất dẻo (PE, PP, PVC, PS), vật liệu composite, tơ sợi, cao su và keo dán tổng hợp.",
    iupacTerms: [
      { symbol: "-(CH2-CH2)n-", oldName: "Nhựa PE", iupacName: "Polyethylene" },
      { symbol: "-(CH2-CHCl)n-", oldName: "Nhựa PVC", iupacName: "Poly(vinyl chloride)" },
      { symbol: "Nylon-6,6", oldName: "Tơ nilon-6,6", iupacName: "Poly(hexamethylene adipamide)" },
    ],
    orderIndex: 11,
  },
  {
    code: "CHEM12-CH5-ELEC",
    elementSymbol: "Ep",
    atomicNumber: 12,
    atomicMass: "63.55 u",
    title: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
    grade: 12,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#10B981",
    description:
      "Cơ chế hoạt động của pin Galvani, sức điện động chuẩn, định luật Faraday trong điện phân dung dịch/nóng chảy và ăn mòn điện hóa kim loại.",
    iupacTerms: [
      { symbol: "E°pin", oldName: "Sức điện động chuẩn", iupacName: "Standard cell potential" },
      { symbol: "CuSO4", oldName: "Đồng(II) sunfat", iupacName: "Copper(II) sulfate" },
      { symbol: "Zn", oldName: "Kẽm", iupacName: "Zinc" },
    ],
    orderIndex: 12,
  },
  {
    code: "CHEM12-CH6-METAL",
    elementSymbol: "Fe",
    atomicNumber: 13,
    atomicMass: "55.85 u",
    title: "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper",
    grade: 12,
    textbookSeries: TextbookSeries.KNTT,
    colorAccent: "#00F5D4",
    description:
      "Dãy điện hóa kim loại, phản ứng nhiệt nhôm, khử oxide kim loại bằng CO/H2, kim loại kiềm - kiềm thổ và phức chất của kim loại chuyển tiếp.",
    iupacTerms: [
      { symbol: "Fe", oldName: "Sắt", iupacName: "Iron" },
      { symbol: "Cu", oldName: "Đồng", iupacName: "Copper" },
      { symbol: "Al", oldName: "Nhôm", iupacName: "Aluminium" },
      { symbol: "Na", oldName: "Natri", iupacName: "Sodium" },
    ],
    orderIndex: 13,
  },
] as const;

export const VALID_TOPIC_CODES = new Set<string>(CURRICULUM_TOPICS.map((t) => t.code));

export interface SeedTopicsOptions {
  /**
   * When true (default in production backfill), only sync `orderIndex` on existing topics
   * so Admin-edited titles, descriptions, or IUPAC glossaries are never overwritten.
   */
  syncOrderOnly?: boolean;
}

export interface SeededTopicsMap {
  byCode: Record<string, Topic>;
  topic10Atom: Topic;
  topic10Bond: Topic;
  topic10Thermo: Topic;
  topic10Kinetics: Topic;
  topic11Equil: Topic;
  topic11Nitro: Topic;
  topic11Carbonyl: Topic;
  topic12Ester: Topic;
  topic12Carb: Topic;
  topic12Amine: Topic;
  topic12Poly: Topic;
  topic12Elec: Topic;
  topic12Metal: Topic;
}

export async function seedTopics(
  prisma: PrismaClient,
  options: SeedTopicsOptions = {}
): Promise<SeededTopicsMap> {
  const { syncOrderOnly = false } = options;
  console.log(
    `📚 Khởi tạo 13 chuyên đề Hóa học GDPT 2018 (orderIndex 1..13, syncOrderOnly=${syncOrderOnly})...`
  );

  const byCode: Record<string, Topic> = {};

  for (const item of CURRICULUM_TOPICS) {
    const iupacTermsJson = JSON.stringify(item.iupacTerms);
    const topic = await prisma.topic.upsert({
      where: { code: item.code },
      update: syncOrderOnly
        ? { orderIndex: item.orderIndex }
        : {
            elementSymbol: item.elementSymbol,
            atomicNumber: item.atomicNumber,
            atomicMass: item.atomicMass,
            title: item.title,
            grade: item.grade,
            textbookSeries: item.textbookSeries,
            colorAccent: item.colorAccent,
            description: item.description,
            iupacTermsJson,
            orderIndex: item.orderIndex,
          },
      create: {
        code: item.code,
        elementSymbol: item.elementSymbol,
        atomicNumber: item.atomicNumber,
        atomicMass: item.atomicMass,
        title: item.title,
        grade: item.grade,
        textbookSeries: item.textbookSeries,
        colorAccent: item.colorAccent,
        description: item.description,
        iupacTermsJson,
        orderIndex: item.orderIndex,
      },
    });
    byCode[item.code] = topic;
  }

  return {
    byCode,
    topic10Atom: byCode["CHEM10-CH1-ATOM"],
    topic10Bond: byCode["CHEM10-CH2-BOND"],
    topic10Thermo: byCode["CHEM10-CH1-THERMO"],
    topic10Kinetics: byCode["CHEM10-CH4-KINETICS"],
    topic11Equil: byCode["CHEM11-CH1-EQUIL"],
    topic11Nitro: byCode["CHEM11-CH2-NITRO"],
    topic11Carbonyl: byCode["CHEM11-CH6-CARBONYL"],
    topic12Ester: byCode["CHEM12-CH1-ESTER"],
    topic12Carb: byCode["CHEM12-CH2-CARB"],
    topic12Amine: byCode["CHEM12-CH3-AMINE"],
    topic12Poly: byCode["CHEM12-CH4-POLY"],
    topic12Elec: byCode["CHEM12-CH5-ELEC"],
    topic12Metal: byCode["CHEM12-CH6-METAL"],
  };
}
