import { PrismaClient, TextbookSeries } from "@prisma/client";

export async function seedTopics(prisma: PrismaClient) {
  console.log("📚 Khởi tạo chuyên đề Hóa học GDPT 2018 (Lớp 10, 11, 12)...");

  // 1. LỚP 10
  const topic10Atom = await prisma.topic.upsert({
    where: { code: "CHEM10-CH1-ATOM" },
    update: {},
    create: {
      code: "CHEM10-CH1-ATOM",
      elementSymbol: "At",
      atomicNumber: 1,
      atomicMass: "1.008 u",
      title: "Cấu tạo nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
      grade: 10,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#00F5D4",
      description: "Thành phần nguyên tử, hạt proton, neutron, electron; lớp vỏ electron và quy luật biến đổi tuần hoàn tính kim loại - phi kim.",
      iupacTermsJson: JSON.stringify([
        { symbol: "p, n, e", oldName: "Hạt mang điện", iupacName: "Subatomic particles: Proton, Neutron, Electron" },
        { symbol: "Z", oldName: "Số hiệu nguyên tử", iupacName: "Atomic Number" },
        { symbol: "Na", oldName: "Natri", iupacName: "Sodium" },
        { symbol: "Cl", oldName: "Clo", iupacName: "Chlorine" },
      ]),
      orderIndex: 1,
    },
  });

  const topic10Bond = await prisma.topic.upsert({
    where: { code: "CHEM10-CH2-BOND" },
    update: {},
    create: {
      code: "CHEM10-CH2-BOND",
      elementSymbol: "Bd",
      atomicNumber: 2,
      atomicMass: "14.01 u",
      title: "Liên kết hóa học (Liên kết Ion, Cộng hóa trị & Hydrogen)",
      grade: 10,
      textbookSeries: TextbookSeries.CTST,
      colorAccent: "#38BDF8",
      description: "Quy tắc Octet, liên kết ion, liên kết cộng hóa trị có cực và không cực, liên kết hydrogen và tương tác van der Waals.",
      iupacTermsJson: JSON.stringify([
        { symbol: "NaCl", oldName: "Muối ăn", iupacName: "Sodium chloride" },
        { symbol: "H2O", oldName: "Nước", iupacName: "Water / Hydrogen bond" },
      ]),
      orderIndex: 2,
    },
  });

  const topic10Thermo = await prisma.topic.upsert({
    where: { code: "CHEM10-CH1-THERMO" },
    update: {},
    create: {
      code: "CHEM10-CH1-THERMO",
      elementSymbol: "En",
      atomicNumber: 3,
      atomicMass: "298.15 K",
      title: "Năng lượng Hóa học & Biến thiên Enthalpy",
      grade: 10,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#F59E0B",
      description: "Phản ứng tỏa nhiệt, thu nhiệt, biến thiên Enthalpy chuẩn ΔrH°298 và tính toán theo năng lượng liên kết Eb.",
      iupacTermsJson: JSON.stringify([
        { symbol: "ΔrH°298", oldName: "Nhiệt phản ứng", iupacName: "Enthalpy change" },
        { symbol: "Al", oldName: "Nhôm", iupacName: "Aluminium" },
      ]),
      orderIndex: 3,
    },
  });

  const topic10Kinetics = await prisma.topic.upsert({
    where: { code: "CHEM10-CH4-KINETICS" },
    update: {},
    create: {
      code: "CHEM10-CH4-KINETICS",
      elementSymbol: "Vt",
      atomicNumber: 4,
      atomicMass: "55.85 u",
      title: "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
      grade: 10,
      textbookSeries: TextbookSeries.CD,
      colorAccent: "#FF2A85",
      description: "Định luật tác dụng khối lượng, các yếu tố ảnh hưởng đến tốc độ phản ứng (nồng độ, nhiệt độ, chất xúc tác) và phương pháp thăng bằng electron.",
      iupacTermsJson: JSON.stringify([
        { symbol: "v", oldName: "Tốc độ phản ứng", iupacName: "Reaction Rate" },
        { symbol: "k", oldName: "Hằng số tốc độ", iupacName: "Rate Constant" },
      ]),
      orderIndex: 4,
    },
  });

  // 2. LỚP 11
  const topic11Equil = await prisma.topic.upsert({
    where: { code: "CHEM11-CH1-EQUIL" },
    update: {},
    create: {
      code: "CHEM11-CH1-EQUIL",
      elementSymbol: "Cb",
      atomicNumber: 5,
      atomicMass: "18.02 u",
      title: "Cân bằng hóa học & Thuyết Acid - Base Bronsted - Lowry",
      grade: 11,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#10B981",
      description: "Phản ứng thuận nghịch, hằng số cân bằng Kc, nguyên lý chuyển dịch cân bằng Le Chatelier và thang pH.",
      iupacTermsJson: JSON.stringify([
        { symbol: "Kc", oldName: "Hằng số cân bằng", iupacName: "Equilibrium constant" },
        { symbol: "pH", oldName: "Độ chua", iupacName: "pH scale" },
      ]),
      orderIndex: 5,
    },
  });

  const topic11Nitro = await prisma.topic.upsert({
    where: { code: "CHEM11-CH2-NITRO" },
    update: {},
    create: {
      code: "CHEM11-CH2-NITRO",
      elementSymbol: "Ns",
      atomicNumber: 6,
      atomicMass: "32.06 u",
      title: "Nitrogen, Sulfur và Hiện tượng Mưa acid",
      grade: 11,
      textbookSeries: TextbookSeries.CTST,
      colorAccent: "#8B5CF6",
      description: "Đơn chất và hợp chất của Nitrogen (NH3, HNO3), Sulfur (SO2, H2SO4), tính oxi hóa mạnh và tác động môi trường.",
      iupacTermsJson: JSON.stringify([
        { symbol: "NH3", oldName: "Amoniac", iupacName: "Ammonia" },
        { symbol: "HNO3", oldName: "Axit nitric", iupacName: "Nitric acid" },
        { symbol: "H2SO4", oldName: "Axit sunfuric", iupacName: "Sulfuric acid" },
      ]),
      orderIndex: 6,
    },
  });

  const topic11Carbonyl = await prisma.topic.upsert({
    where: { code: "CHEM11-CH6-CARBONYL" },
    update: {},
    create: {
      code: "CHEM11-CH6-CARBONYL",
      elementSymbol: "Ca",
      atomicNumber: 7,
      atomicMass: "60.05 u",
      title: "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid",
      grade: 11,
      textbookSeries: TextbookSeries.CTST,
      colorAccent: "#8B5CF6",
      description: "Danh pháp thay thế IUPAC, phản ứng tráng bạc với thuốc thử Tollens, phản ứng tạo iodoform và tính chất acid của RCOOH.",
      iupacTermsJson: JSON.stringify([
        { symbol: "CH3CHO", oldName: "Anđehit axetic", iupacName: "Ethanal" },
        { symbol: "CH3COOH", oldName: "Axit axetic", iupacName: "Ethanoic acid" },
        { symbol: "CH3COCH3", oldName: "Axeton", iupacName: "Propanone" },
      ]),
      orderIndex: 7,
    },
  });

  // 3. LỚP 12
  const topic12Ester = await prisma.topic.upsert({
    where: { code: "CHEM12-CH1-ESTER" },
    update: {},
    create: {
      code: "CHEM12-CH1-ESTER",
      elementSymbol: "Es",
      atomicNumber: 8,
      atomicMass: "88.11 u",
      title: "Ester — Lipid. Xà phòng và Chất giặt rửa",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#00F5D4",
      description: "Cấu tạo nhóm ester, phản ứng xà phòng hóa triglyceride, chỉ số xà phòng và phương pháp bảo toàn khối lượng.",
      iupacTermsJson: JSON.stringify([
        { symbol: "CH3COOC2H5", oldName: "Etyl axetat", iupacName: "Ethyl ethanoate" },
        { symbol: "C17H35COOH", oldName: "Axit stearic", iupacName: "Octadecanoic acid / Stearic acid" },
      ]),
      orderIndex: 8,
    },
  });

  const topic12Carb = await prisma.topic.upsert({
    where: { code: "CHEM12-CH2-CARB" },
    update: {},
    create: {
      code: "CHEM12-CH2-CARB",
      elementSymbol: "Gl",
      atomicNumber: 9,
      atomicMass: "180.16 u",
      title: "Carbohydrate (Glucose, Fructose, Sucrose, Tinh bột, Cellulose)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#38BDF8",
      description: "Cấu trúc dạng vòng và mạch hở của monosaccharide, disaccharide và polysaccharide; phản ứng tráng bạc và thủy phân xúc tác acid/enzyme.",
      iupacTermsJson: JSON.stringify([
        { symbol: "C6H12O6", oldName: "Glucozơ", iupacName: "Glucose" },
        { symbol: "C12H22O11", oldName: "Saccarozơ", iupacName: "Sucrose" },
        { symbol: "(C6H10O5)n", oldName: "Xenlulozơ", iupacName: "Cellulose" },
      ]),
      orderIndex: 9,
    },
  });

  const topic12Amine = await prisma.topic.upsert({
    where: { code: "CHEM12-CH3-AMINE" },
    update: {},
    create: {
      code: "CHEM12-CH3-AMINE",
      elementSymbol: "Am",
      atomicNumber: 10,
      atomicMass: "75.07 u",
      title: "Amine — Amino Acid — Peptide — Protein",
      grade: 12,
      textbookSeries: TextbookSeries.CTST,
      colorAccent: "#EC4899",
      description: "Bậc của amine, tính lưỡng tính của amino acid, liên kết peptide, phản ứng màu biuret và điểm đẳng điện pI.",
      iupacTermsJson: JSON.stringify([
        { symbol: "CH3NH2", oldName: "Metylamin", iupacName: "Methanamine" },
        { symbol: "C6H5NH2", oldName: "Anilin", iupacName: "Aniline / Benzenamine" },
        { symbol: "H2N-CH2-COOH", oldName: "Glyxin", iupacName: "Glycine / 2-aminoethanoic acid" },
      ]),
      orderIndex: 10,
    },
  });

  const topic12Poly = await prisma.topic.upsert({
    where: { code: "CHEM12-CH4-POLY" },
    update: {},
    create: {
      code: "CHEM12-CH4-POLY",
      elementSymbol: "Po",
      atomicNumber: 11,
      atomicMass: "28.05 u",
      title: "Polymer và Vật liệu Polymer",
      grade: 12,
      textbookSeries: TextbookSeries.CD,
      colorAccent: "#F59E0B",
      description: "Phản ứng trùng hợp và trùng ngưng, chất dẻo, cao su tự nhiên và cao su tổng hợp, tơ sợi và keo dán sinh học.",
      iupacTermsJson: JSON.stringify([
        { symbol: "-(CH2-CH2)n-", oldName: "Nhựa PE", iupacName: "Polyethylene" },
        { symbol: "Nylon-6,6", oldName: "Tơ nilon", iupacName: "Poly(hexamethylene adipamide)" },
      ]),
      orderIndex: 11,
    },
  });

  const topic12Elec = await prisma.topic.upsert({
    where: { code: "CHEM12-CH5-ELEC" },
    update: {},
    create: {
      code: "CHEM12-CH5-ELEC",
      elementSymbol: "Ep",
      atomicNumber: 12,
      atomicMass: "63.55 u",
      title: "Pin điện hóa & Điện phân (Galvanic & Electrolytic Cells)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#10B981",
      description: "Cơ chế hoạt động của pin Galvani, sức điện động chuẩn, định luật Faraday trong điện phân dung dịch và ăn mòn kim loại.",
      iupacTermsJson: JSON.stringify([
        { symbol: "E°pin", oldName: "Sức điện động", iupacName: "Standard cell potential" },
        { symbol: "CuSO4", oldName: "Đồng sunfat", iupacName: "Copper(II) sulfate" },
      ]),
      orderIndex: 12,
    },
  });

  const topic12Metal = await prisma.topic.upsert({
    where: { code: "CHEM12-CH6-METAL" },
    update: {},
    create: {
      code: "CHEM12-CH6-METAL",
      elementSymbol: "Fe",
      atomicNumber: 13,
      atomicMass: "55.85 u",
      title: "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#00F5D4",
      description: "Dãy điện hóa kim loại, phản ứng nhiệt nhôm, khử oxide kim loại bằng CO/H2 và các hợp chất phức của kim loại chuyển tiếp.",
      iupacTermsJson: JSON.stringify([
        { symbol: "Fe", oldName: "Sắt", iupacName: "Iron" },
        { symbol: "Cu", oldName: "Đồng", iupacName: "Copper" },
        { symbol: "Al", oldName: "Nhôm", iupacName: "Aluminium" },
      ]),
      orderIndex: 13,
    },
  });

  return {
    topic10Atom,
    topic10Bond,
    topic10Thermo,
    topic10Kinetics,
    topic11Equil,
    topic11Nitro,
    topic11Carbonyl,
    topic12Ester,
    topic12Carb,
    topic12Amine,
    topic12Poly,
    topic12Elec,
    topic12Metal,
  };
}
