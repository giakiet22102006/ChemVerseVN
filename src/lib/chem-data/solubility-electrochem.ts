export interface CationInfo {
  formula: string;
  name: string;
  iupacName: string;
  charge: number;
}

export interface AnionInfo {
  formula: string;
  name: string;
  iupacName: string;
  charge: number;
}

export type SolubilityStatus = "T" | "K" | "I" | "B";

export interface SolubilityCell {
  status: SolubilityStatus;
  compoundFormula: string;
  precipitateColor?: string; // Tên màu sắc hiển thị
  colorHex?: string; // Mã màu trực quan
  notes?: string;
  netIonicEquation?: string;
}

export const CATIONS: CationInfo[] = [
  { formula: "H+", name: "Hiđro", iupacName: "Hydrogen", charge: 1 },
  { formula: "Na+", name: "Natri", iupacName: "Sodium", charge: 1 },
  { formula: "K+", name: "Kali", iupacName: "Potassium", charge: 1 },
  { formula: "NH4+", name: "Amoni", iupacName: "Ammonium", charge: 1 },
  { formula: "Ba^{2+}", name: "Bari", iupacName: "Barium", charge: 2 },
  { formula: "Ca^{2+}", name: "Canxi", iupacName: "Calcium", charge: 2 },
  { formula: "Mg^{2+}", name: "Magie", iupacName: "Magnesium", charge: 2 },
  { formula: "Al^{3+}", name: "Nhôm", iupacName: "Aluminium", charge: 3 },
  { formula: "Zn^{2+}", name: "Kẽm", iupacName: "Zinc", charge: 2 },
  { formula: "Fe^{2+}", name: "Sắt(II)", iupacName: "Iron(II)", charge: 2 },
  { formula: "Fe^{3+}", name: "Sắt(III)", iupacName: "Iron(III)", charge: 3 },
  { formula: "Cu^{2+}", name: "Đồng(II)", iupacName: "Copper(II)", charge: 2 },
  { formula: "Ag+", name: "Bạc", iupacName: "Silver", charge: 1 },
  { formula: "Pb^{2+}", name: "Chì(II)", iupacName: "Lead(II)", charge: 2 },
];

export const ANIONS: AnionInfo[] = [
  { formula: "OH-", name: "Hiđroxit", iupacName: "Hydroxide", charge: -1 },
  { formula: "Cl-", name: "Clorua", iupacName: "Chloride", charge: -1 },
  { formula: "Br-", name: "Bromua", iupacName: "Bromide", charge: -1 },
  { formula: "I-", name: "Iotua", iupacName: "Iodide", charge: -1 },
  { formula: "NO3-", name: "Nitrat", iupacName: "Nitrate", charge: -1 },
  { formula: "SO4^{2-}", name: "Sunfat", iupacName: "Sulfate", charge: -2 },
  { formula: "CO3^{2-}", name: "Cacbonat", iupacName: "Carbonate", charge: -2 },
  { formula: "SO3^{2-}", name: "Sunfit", iupacName: "Sulfite", charge: -2 },
  { formula: "PO4^{3-}", name: "Photphat", iupacName: "Phosphate", charge: -3 },
  { formula: "S^{2-}", name: "Sunfua", iupacName: "Sulfide", charge: -2 },
  { formula: "CH3COO-", name: "Axetat", iupacName: "Acetate", charge: -1 },
];

// Tra cứu: key = `${cationFormula}_${anionFormula}`
export const SOLUBILITY_DATABASE: Record<string, SolubilityCell> = {
  // --- H+ (Acid & nước) ---
  "H+_OH-": { status: "T", compoundFormula: "\\ce{H2O}", notes: "Nước nguyên chất, chất điện li rất yếu" },
  "H+_Cl-": { status: "T", compoundFormula: "\\ce{HCl}", notes: "Hydrochloric acid (HCl) là acid mạnh, tan rất tốt và điện li hoàn toàn trong nước." },
  "H+_Br-": { status: "T", compoundFormula: "\\ce{HBr}", notes: "Hydrobromic acid (HBr) là acid mạnh, tan hoàn toàn trong nước." },
  "H+_I-": { status: "T", compoundFormula: "\\ce{HI}", notes: "Hydroiodic acid (HI) là acid rất mạnh, tan hoàn toàn trong nước." },
  "H+_NO3-": { status: "T", compoundFormula: "\\ce{HNO3}", notes: "Nitric acid (HNO₃) là acid mạnh có tính oxi hóa mạnh, tan vô hạn trong nước." },
  "H+_SO4^{2-}": { status: "T", compoundFormula: "\\ce{H2SO4}", notes: "Sulfuric acid (H₂SO₄) là acid mạnh hai nấc, tan vô hạn trong nước và tỏa nhiệt mạnh khi pha loãng." },
  "H+_CO3^{2-}": {
    status: "B",
    compoundFormula: "\\ce{H2CO3 -> H2O + CO2 ^}",
    precipitateColor: "Acid yếu không bền, phân hủy sủi bọt khí CO₂",
    colorHex: "#E0F2FE",
    notes: "Carbonic acid (H₂CO₃) không bền, tự phân hủy ngay thành nước và khí CO₂ thoát ra.",
    netIonicEquation: "\\ce{2H+ + CO3^{2-} -> H2O + CO2 ^}",
  },
  "H+_SO3^{2-}": {
    status: "B",
    compoundFormula: "\\ce{H2SO3 -> H2O + SO2 ^}",
    precipitateColor: "Acid yếu không bền, sủi bọt khí SO₂ mùi hắc",
    colorHex: "#FEF9C3",
    notes: "Sulfurous acid (H₂SO₃) không bền, phân hủy thành nước và khí SO₂ có mùi hắc.",
    netIonicEquation: "\\ce{2H+ + SO3^{2-} -> H2O + SO2 ^}",
  },
  "H+_PO4^{3-}": {
    status: "T",
    compoundFormula: "\\ce{H3PO4}",
    notes: "Phosphoric acid (H₃PO₄) là acid trung bình, tan tốt trong nước tạo dung dịch không màu.",
  },
  "H+_S^{2-}": {
    status: "T",
    compoundFormula: "\\ce{H2S ^}",
    notes: "Hydrogen sulfide (H₂S) tan ít trong nước tạo dung dịch acid rất yếu, có mùi trứng thối đặc trưng.",
    netIonicEquation: "\\ce{2H+ + S^{2-} -> H2S ^}",
  },
  "H+_CH3COO-": {
    status: "T",
    compoundFormula: "\\ce{CH3COOH}",
    notes: "Acetic acid / Ethanoic acid (CH₃COOH) là acid hữu cơ yếu, tan vô hạn trong nước.",
  },

  // --- OH- ---
  "Na+_OH-": { status: "T", compoundFormula: "\\ce{NaOH}", notes: "Dung dịch kiềm mạnh, không màu" },
  "K+_OH-": { status: "T", compoundFormula: "\\ce{KOH}", notes: "Dung dịch kiềm mạnh, không màu" },
  "NH4+_OH-": { status: "T", compoundFormula: "\\ce{NH3.H2O}", notes: "Dung dịch ammonia, mùi khai xốc, phân hủy thành NH3^ + H2O" },
  "Ba^{2+}_OH-": { status: "T", compoundFormula: "\\ce{Ba(OH)2}", notes: "Dung dịch base mạnh, không màu" },
  "Ca^{2+}_OH-": { status: "I", compoundFormula: "\\ce{Ca(OH)2}", precipitateColor: "Vẩn đục trắng (vôi tôi)", colorHex: "#E2E8F0", notes: "Dung dịch nước vôi trong ít tan, tạo vẩn đục khi nồng độ cao" },
  "Mg^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Mg(OH)2 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong dung dịch acid và muối ammonium mạnh", netIonicEquation: "\\ce{Mg^{2+} + 2OH- -> Mg(OH)2 v}" },
  "Al^{3+}_OH-": { status: "K", compoundFormula: "\\ce{Al(OH)3 v}", precipitateColor: "Kết tủa keo trắng (lưỡng tính)", colorHex: "#E0E7FF", notes: "Lưỡng tính: tan trong cả dung dịch acid và kiềm dư", netIonicEquation: "\\ce{Al^{3+} + 3OH- -> Al(OH)3 v}; \\ce{Al(OH)3 + OH- -> [Al(OH)4]-}" },
  "Zn^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Zn(OH)2 v}", precipitateColor: "Kết tủa keo trắng (lưỡng tính)", colorHex: "#F1F5F9", notes: "Lưỡng tính: tan trong acid, dung dịch kiềm dư và dung dịch NH3 dư (tạo phức)", netIonicEquation: "\\ce{Zn^{2+} + 2OH- -> Zn(OH)2 v}" },
  "Fe^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Fe(OH)2 v}", precipitateColor: "Kết tủa trắng xanh, để ngoài KK hóa nâu đỏ", colorHex: "#A7F3D0", notes: "Dễ bị oxi hóa trong không khí: 4Fe(OH)2 + O2 + 2H2O -> 4Fe(OH)3 (nâu đỏ)", netIonicEquation: "\\ce{Fe^{2+} + 2OH- -> Fe(OH)2 v}" },
  "Fe^{3+}_OH-": { status: "K", compoundFormula: "\\ce{Fe(OH)3 v}", precipitateColor: "Kết tủa nâu đỏ đặc trưng", colorHex: "#B45309", notes: "Không tan trong kiềm, tan dễ dàng trong acid tạo dung dịch vàng nâu", netIonicEquation: "\\ce{Fe^{3+} + 3OH- -> Fe(OH)3 v}" },
  "Cu^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Cu(OH)2 v}", precipitateColor: "Kết tủa xanh lam (xanh gelatin)", colorHex: "#0EA5E9", notes: "Tan trong dung dịch NH3 dư tạo phức chất màu xanh lam thẫm [Cu(NH3)4]2+; hòa tan polyalcohol cho dung dịch xanh lam đậm", netIonicEquation: "\\ce{Cu^{2+} + 2OH- -> Cu(OH)2 v}" },
  "Ag+_OH-": { status: "B", compoundFormula: "\\ce{Ag2O v}", precipitateColor: "Phân hủy ngay thành Ag2O màu đen nâu", colorHex: "#451A03", notes: "AgOH không bền ở nhiệt độ phòng, lập tức phân hủy thành Ag2O + H2O", netIonicEquation: "\\ce{2Ag+ + 2OH- -> Ag2O v + H2O}" },
  "Pb^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Pb(OH)2 v}", precipitateColor: "Kết tủa trắng (lưỡng tính)", colorHex: "#F8FAFC", notes: "Tan trong kiềm dư tạo ion plumbite", netIonicEquation: "\\ce{Pb^{2+} + 2OH- -> Pb(OH)2 v}" },

  // --- Cl- ---
  "Ag+_Cl-": { status: "K", compoundFormula: "\\ce{AgCl v}", precipitateColor: "Kết tủa trắng, hóa xám ngoài ánh sáng", colorHex: "#FFFFFF", notes: "Không tan trong acid vô cơ mạnh HNO3, tan trong dung dịch NH3 đặc tạo phức [Ag(NH3)2]+", netIonicEquation: "\\ce{Ag+ + Cl- -> AgCl v}" },
  "Pb^{2+}_Cl-": { status: "I", compoundFormula: "\\ce{PbCl2}", precipitateColor: "Ít tan trong nước lạnh, tan trong nước sôi", colorHex: "#CBD5E1", notes: "Khi để nguội kết tinh lại thành các tinh thể hình kim lấp lánh", netIonicEquation: "\\ce{Pb^{2+} + 2Cl- -> PbCl2 v}" },

  // --- Br- ---
  "Ag+_Br-": { status: "K", compoundFormula: "\\ce{AgBr v}", precipitateColor: "Kết tủa vàng nhạt", colorHex: "#FEF08A", notes: "Không tan trong HNO3, nhạy cảm với ánh sáng (dùng trong phim ảnh)", netIonicEquation: "\\ce{Ag+ + Br- -> AgBr v}" },
  "Pb^{2+}_Br-": { status: "I", compoundFormula: "\\ce{PbBr2}", precipitateColor: "Ít tan, kết tủa trắng vàng", colorHex: "#FEF9C3", notes: "Tan tốt hơn trong nước nóng" },

  // --- I- ---
  "Ag+_I-": { status: "K", compoundFormula: "\\ce{AgI v}", precipitateColor: "Kết tủa vàng đậm", colorHex: "#FACC15", notes: "Không tan trong cả dung dịch HNO3 và dung dịch NH3", netIonicEquation: "\\ce{Ag+ + I- -> AgI v}" },
  "Pb^{2+}_I-": { status: "K", compoundFormula: "\\ce{PbI2 v}", precipitateColor: "Kết tủa vàng óng ánh (vảy vàng)", colorHex: "#EAB308", notes: "Rất đẹp khi hòa tan trong nước sôi và để nguội, tinh thể lấp lánh như vảy vàng", netIonicEquation: "\\ce{Pb^{2+} + 2I- -> PbI2 v}" },
  "Cu^{2+}_I-": { status: "B", compoundFormula: "\\ce{CuI v + I2}", precipitateColor: "Oxi hóa khử sinh CuI trắng và I2 tím nâu", colorHex: "#713F12", notes: "Cu2+ có tính oxi hóa, I- có tính khử mạnh: 2Cu2+ + 4I- -> 2CuI v + I2", netIonicEquation: "\\ce{2Cu^{2+} + 4I- -> 2CuI v + I2}" },
  "Fe^{3+}_I-": { status: "B", compoundFormula: "\\ce{Fe^{2+} + I2}", notes: "Fe3+ oxi hóa I- thành I2: 2Fe3+ + 2I- -> 2Fe2+ + I2" },

  // --- SO4^{2-} ---
  "Ba^{2+}_SO4^{2-}": { status: "K", compoundFormula: "\\ce{BaSO4 v}", precipitateColor: "Kết tủa trắng mịn, rất bền", colorHex: "#FFFFFF", notes: "Không tan trong tất cả các acid mạnh, dùng để nhận biết ion SO4^{2-} và cản quang X-quang", netIonicEquation: "\\ce{Ba^{2+} + SO4^{2-} -> BaSO4 v}" },
  "Ca^{2+}_SO4^{2-}": { status: "I", compoundFormula: "\\ce{CaSO4}", precipitateColor: "Ít tan (thạch cao)", colorHex: "#E2E8F0", notes: "CaSO4.2H2O thạch cao sống, nung ở 160°C ra thạch cao nung CaSO4.0.5H2O bó bột" },
  "Pb^{2+}_SO4^{2-}": { status: "K", compoundFormula: "\\ce{PbSO4 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Không tan trong acid loãng, tan trong ammonium acetate hoặc dung dịch kiềm đặc", netIonicEquation: "\\ce{Pb^{2+} + SO4^{2-} -> PbSO4 v}" },
  "Ag+_SO4^{2-}": { status: "I", compoundFormula: "\\ce{Ag2SO4}", precipitateColor: "Ít tan, kết tinh trắng", colorHex: "#F1F5F9" },

  // --- CO3^{2-} ---
  "Ba^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{BaCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong dung dịch acid sủi bọt khí CO2^", netIonicEquation: "\\ce{Ba^{2+} + CO3^{2-} -> BaCO3 v}" },
  "Ca^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{CaCO3 v}", precipitateColor: "Kết tủa trắng (đá vôi)", colorHex: "#FFFFFF", notes: "Tan trong nước có hòa tan khí CO2 tạo muối tan Ca(HCO3)2 (hiện tượng xâm thực núi đá vôi)", netIonicEquation: "\\ce{Ca^{2+} + CO3^{2-} -> CaCO3 v}" },
  "Mg^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{MgCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid sủi bọt khí CO2", netIonicEquation: "\\ce{Mg^{2+} + CO3^{2-} -> MgCO3 v}" },
  "Fe^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{FeCO3 v}", precipitateColor: "Kết tủa trắng xám (quặng siderite)", colorHex: "#CBD5E1", notes: "Tan trong dung dịch acid giải phóng khí CO2", netIonicEquation: "\\ce{Fe^{2+} + CO3^{2-} -> FeCO3 v}" },
  "Cu^{2+}_CO3^{2-}": { status: "B", compoundFormula: "\\ce{Cu2(OH)2CO3 v}", precipitateColor: "Muối base màu xanh lục (gỉ đồng)", colorHex: "#059669", notes: "Bị thủy phân tạo muối malachite Cu2(OH)2CO3 màu xanh lục" },
  "Al^{3+}_CO3^{2-}": { status: "B", compoundFormula: "\\ce{Al(OH)3 v + CO2 ^}", precipitateColor: "Thủy phân hoàn toàn thành Al(OH)3 keo trắng và CO2^", colorHex: "#E0E7FF", notes: "Không tồn tại trong dung dịch, phản ứng thủy phân tương hỗ tạo bọt khí và kết tủa keo trắng", netIonicEquation: "\\ce{2Al^{3+} + 3CO3^{2-} + 3H2O -> 2Al(OH)3 v + 3CO2 ^}" },
  "Fe^{3+}_CO3^{2-}": { status: "B", compoundFormula: "\\ce{Fe(OH)3 v + CO2 ^}", precipitateColor: "Thủy phân hoàn toàn thành Fe(OH)3 nâu đỏ và CO2^", colorHex: "#B45309", notes: "Thủy phân tương hỗ hoàn toàn: 2Fe3+ + 3CO3^{2-} + 3H2O -> 2Fe(OH)3 v + 3CO2 ^" },
  "Ag+_CO3^{2-}": { status: "K", compoundFormula: "\\ce{Ag2CO3 v}", precipitateColor: "Kết tủa vàng nhạt, không bền", colorHex: "#FEF08A", notes: "Dễ bị phân hủy bởi ánh sáng hoặc nhiệt độ thành Ag2O màu đen", netIonicEquation: "\\ce{2Ag+ + CO3^{2-} -> Ag2CO3 v}" },
  "Pb^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{PbCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid giải phóng khí CO2", netIonicEquation: "\\ce{Pb^{2+} + CO3^{2-} -> PbCO3 v}" },
  "Zn^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{ZnCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid và kiềm mạnh", netIonicEquation: "\\ce{Zn^{2+} + CO3^{2-} -> ZnCO3 v}" },

  // --- S^{2-} ---
  "Cu^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{CuS v}", precipitateColor: "Kết tủa đen tuyền", colorHex: "#0F172A", notes: "Rất bền, không tan trong nước và cả dung dịch acid loãng HCl, H2SO4", netIonicEquation: "\\ce{Cu^{2+} + H2S -> CuS v + 2H+}" },
  "Pb^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{PbS v}", precipitateColor: "Kết tủa đen bóng", colorHex: "#020617", notes: "Không tan trong HCl, dùng giấy tẩm muối Pb(CH3COO)2 nhận biết khí H2S độc hại", netIonicEquation: "\\ce{Pb^{2+} + S^{2-} -> PbS v}" },
  "Ag+_S^{2-}": { status: "K", compoundFormula: "\\ce{Ag2S v}", precipitateColor: "Kết tủa đen kịt", colorHex: "#000000", notes: "Bạc bị xỉn màu trong không khí có lẫn vết H2S tạo thành Ag2S", netIonicEquation: "\\ce{4Ag + 2H2S + O2 -> 2Ag2S v + 2H2O}" },
  "Fe^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{FeS v}", precipitateColor: "Kết tủa đen", colorHex: "#1E293B", notes: "Tan được trong dung dịch acid mạnh như HCl giải phóng khí H2S mùi trứng thối", netIonicEquation: "\\ce{FeS + 2HCl -> FeCl2 + H2S ^}" },
  "Zn^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{ZnS v}", precipitateColor: "Kết tủa trắng duy nhất trong các muối sulfide kim loại nặng", colorHex: "#F8FAFC", notes: "Tan được trong acid vô cơ mạnh giải phóng H2S, dùng làm bột huỳnh quang", netIonicEquation: "\\ce{Zn^{2+} + S^{2-} -> ZnS v}" },
  "Al^{3+}_S^{2-}": { status: "B", compoundFormula: "\\ce{Al(OH)3 v + H2S ^}", precipitateColor: "Thủy phân hoàn toàn thành Al(OH)3 keo trắng và H2S^", colorHex: "#E0E7FF", notes: "Thủy phân tương hỗ hoàn toàn trong nước: 2Al3+ + 3S2- + 6H2O -> 2Al(OH)3 v + 3H2S ^" },
  "Fe^{3+}_S^{2-}": { status: "B", compoundFormula: "\\ce{FeS v + S v}", precipitateColor: "Phản ứng oxi hóa khử tạo FeS đen và lưu huỳnh S vàng", colorHex: "#334155", notes: "2Fe3+ + 3S2- -> 2FeS v + S v" },

  // --- PO4^{3-} ---
  "Ag+_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Ag3PO4 v}", precipitateColor: "Kết tủa vàng tươi đặc trưng", colorHex: "#FACC15", notes: "Tan trong acid vô cơ mạnh HNO3 (khác với AgI không tan trong acid)", netIonicEquation: "\\ce{3Ag+ + PO4^{3-} -> Ag3PO4 v}" },
  "Ca^{2+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Ca3(PO4)2 v}", precipitateColor: "Kết tủa trắng (thành phần xương)", colorHex: "#FFFFFF", notes: "Tan trong acid mạnh tạo muối phosphate acid tan", netIonicEquation: "\\ce{3Ca^{2+} + 2PO4^{3-} -> Ca3(PO4)2 v}" },
  "Ba^{2+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Ba3(PO4)2 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid mạnh", netIonicEquation: "\\ce{3Ba^{2+} + 2PO4^{3-} -> Ba3(PO4)2 v}" },
  "Fe^{3+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{FePO4 v}", precipitateColor: "Kết tủa trắng ngà vàng", colorHex: "#FEF3C7", notes: "Tan trong acid mạnh", netIonicEquation: "\\ce{Fe^{3+} + PO4^{3-} -> FePO4 v}" },
};

const POLYATOMIC_IONS = new Set(["NH4", "OH", "NO3", "SO4", "CO3", "SO3", "PO4"]);

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function stripIonCharge(ionFormula: string): string {
  return ionFormula.replace(/(?:\^\{\d*[+-]\}|[+-])$/, "");
}

function formatIonWithCount(base: string, count: number): string {
  if (count <= 1) return base;
  const wrapped = POLYATOMIC_IONS.has(base) ? `(${base})` : base;
  return `${wrapped}${count}`;
}

/**
 * Ghép công thức hóa học cân bằng điện tích từ cation và anion theo quy ước IUPAC/hữu cơ.
 */
export function buildSaltFormula(cation: CationInfo, anion: AnionInfo): string {
  const cCharge = Math.abs(cation.charge) || 1;
  const aCharge = Math.abs(anion.charge) || 1;
  const divisor = gcd(cCharge, aCharge);
  const cationCount = aCharge / divisor;
  const anionCount = cCharge / divisor;

  const cationBase = stripIonCharge(cation.formula);
  const anionBase = stripIonCharge(anion.formula);

  // Muối carboxylate hữu cơ (acetate) đặt gốc CH3COO- trước cation kim loại/amoni
  if (anionBase === "CH3COO") {
    const acetatePart = anionCount > 1 ? `(CH3COO)${anionCount}` : "CH3COO";
    return `${acetatePart}${formatIonWithCount(cationBase, cationCount)}`;
  }

  return `${formatIonWithCount(cationBase, cationCount)}${formatIonWithCount(anionBase, anionCount)}`;
}

/**
 * Tạo phương trình ion rút gọn chuẩn KaTeX (\ce{...}) cho phản ứng tạo kết tủa.
 */
export function buildNetIonicEquation(
  cation: CationInfo,
  anion: AnionInfo,
  formula: string
): string {
  const cCharge = Math.abs(cation.charge) || 1;
  const aCharge = Math.abs(anion.charge) || 1;
  const divisor = gcd(cCharge, aCharge);
  const cationCoeff = aCharge / divisor;
  const anionCoeff = cCharge / divisor;

  const cleanFormula = formula
    .replace(/^\\ce\{/, "")
    .replace(/\}$/, "")
    .replace(/\s+v$/, "")
    .trim();

  const cPrefix = cationCoeff > 1 ? String(cationCoeff) : "";
  const aPrefix = anionCoeff > 1 ? String(anionCoeff) : "";

  return `\\ce{${cPrefix}${cation.formula} + ${aPrefix}${anion.formula} -> ${cleanFormula} v}`;
}

// Hàm lấy thông tin tính tan của giao điểm
export function getSolubility(cation: CationInfo, anion: AnionInfo): SolubilityCell {
  const key = `${cation.formula}_${anion.formula}`;
  if (SOLUBILITY_DATABASE[key]) {
    return SOLUBILITY_DATABASE[key];
  }

  const formula = buildSaltFormula(cation, anion);

  // Quy tắc tổng quát Hóa học THPT:
  // 1. Tất cả muối Na+, K+, NH4+, NO3-, CH3COO- đều TAN (trừ một vài ngoại lệ cực hiếm không trong chương trình)
  if (
    cation.formula === "Na+" ||
    cation.formula === "K+" ||
    cation.formula === "NH4+" ||
    anion.formula === "NO3-" ||
    anion.formula === "CH3COO-"
  ) {
    return {
      status: "T",
      compoundFormula: `\\ce{${formula}}`,
      notes: "Hầu hết các muối của kim loại kiềm, ammonium, nitrate và acetate đều tan hoàn toàn trong nước.",
    };
  }

  // 2. Halogen Cl-, Br-, I- đa số tan, trừ Ag+ (kết tủa), Pb2+ (ít tan)
  if (["Cl-", "Br-", "I-"].includes(anion.formula)) {
    return {
      status: "T",
      compoundFormula: `\\ce{${formula}}`,
      notes: "Muối tan tốt trong nước tạo dung dịch không màu hoặc có màu của cation.",
    };
  }

  // 3. SO4^{2-} đa số tan, trừ BaSO4, PbSO4 (không tan), CaSO4, Ag2SO4 (ít tan)
  if (anion.formula === "SO4^{2-}") {
    return {
      status: "T",
      compoundFormula: `\\ce{${formula}}`,
      notes: "Đa số các muối sulfate kim loại tan tốt trong nước.",
    };
  }

  // 4. CO3^{2-}, SO3^{2-}, PO4^{3-}: chỉ tan với Na+, K+, NH4+; còn lại đa số kết tủa trắng
  if (["CO3^{2-}", "SO3^{2-}", "PO4^{3-}"].includes(anion.formula)) {
    return {
      status: "K",
      compoundFormula: `\\ce{${formula} v}`,
      precipitateColor: "Kết tủa trắng",
      colorHex: "#FFFFFF",
      notes: "Không tan trong nước nhưng tan trong dung dịch acid mạnh giải phóng khí.",
      netIonicEquation: buildNetIonicEquation(cation, anion, formula),
    };
  }

  // Mặc định
  return {
    status: "T",
    compoundFormula: `\\ce{${formula}}`,
    notes: "Tan tốt trong nước ở điều kiện chuẩn 25°C.",
  };
}

// -------------------------------------------------------------
// DÃY THẾ ĐIỆN CỰC CHUẨN CỦA KIM LOẠI (E° M^{n+}/M) & QUY TẮC ALPHA
// -------------------------------------------------------------
export interface RedoxCouple {
  id: string;
  oxidizedForm: string; // Cation oxi hóa (Dạng oxh)
  reducedForm: string; // Kim loại khử (Dạng khử)
  standardPotential: number; // Thế điện cực chuẩn (V)
  electronCount: number;
  displayName: string;
}

function formatStandardPotential(v: number): string {
  return `${v > 0 ? "+" : ""}${v.toFixed(2)}V`;
}

export const REDOX_SERIES: RedoxCouple[] = [
  { id: "K", oxidizedForm: "K+", reducedForm: "K", standardPotential: -2.92, electronCount: 1, displayName: "K⁺/K" },
  { id: "Ca", oxidizedForm: "Ca^{2+}", reducedForm: "Ca", standardPotential: -2.87, electronCount: 2, displayName: "Ca²⁺/Ca" },
  { id: "Na", oxidizedForm: "Na+", reducedForm: "Na", standardPotential: -2.71, electronCount: 1, displayName: "Na⁺/Na" },
  { id: "Mg", oxidizedForm: "Mg^{2+}", reducedForm: "Mg", standardPotential: -2.37, electronCount: 2, displayName: "Mg²⁺/Mg" },
  { id: "Al", oxidizedForm: "Al^{3+}", reducedForm: "Al", standardPotential: -1.66, electronCount: 3, displayName: "Al³⁺/Al" },
  { id: "Zn", oxidizedForm: "Zn^{2+}", reducedForm: "Zn", standardPotential: -0.76, electronCount: 2, displayName: "Zn²⁺/Zn" },
  { id: "Cr", oxidizedForm: "Cr^{3+}", reducedForm: "Cr", standardPotential: -0.74, electronCount: 3, displayName: "Cr³⁺/Cr" },
  { id: "Fe2", oxidizedForm: "Fe^{2+}", reducedForm: "Fe", standardPotential: -0.44, electronCount: 2, displayName: "Fe²⁺/Fe" },
  { id: "Ni", oxidizedForm: "Ni^{2+}", reducedForm: "Ni", standardPotential: -0.26, electronCount: 2, displayName: "Ni²⁺/Ni" },
  { id: "Sn", oxidizedForm: "Sn^{2+}", reducedForm: "Sn", standardPotential: -0.14, electronCount: 2, displayName: "Sn²⁺/Sn" },
  { id: "Pb", oxidizedForm: "Pb^{2+}", reducedForm: "Pb", standardPotential: -0.13, electronCount: 2, displayName: "Pb²⁺/Pb" },
  { id: "H2", oxidizedForm: "2H+", reducedForm: "H2", standardPotential: 0.00, electronCount: 2, displayName: "2H⁺/H₂ (Chuẩn 0V)" },
  { id: "Cu", oxidizedForm: "Cu^{2+}", reducedForm: "Cu", standardPotential: 0.34, electronCount: 2, displayName: "Cu²⁺/Cu" },
  { id: "Fe3_Fe2", oxidizedForm: "Fe^{3+}", reducedForm: "Fe^{2+}", standardPotential: 0.77, electronCount: 1, displayName: "Fe³⁺/Fe²⁺" },
  { id: "Ag", oxidizedForm: "Ag+", reducedForm: "Ag", standardPotential: 0.80, electronCount: 1, displayName: "Ag⁺/Ag" },
  { id: "Hg", oxidizedForm: "Hg^{2+}", reducedForm: "Hg", standardPotential: 0.85, electronCount: 2, displayName: "Hg²⁺/Hg" },
  { id: "Pt", oxidizedForm: "Pt^{2+}", reducedForm: "Pt", standardPotential: 1.20, electronCount: 2, displayName: "Pt²⁺/Pt" },
  { id: "Au", oxidizedForm: "Au^{3+}", reducedForm: "Au", standardPotential: 1.50, electronCount: 3, displayName: "Au³⁺/Au" },
];

/**
 * Tính toán phản ứng theo Quy tắc Alpha (α) giữa 2 cặp oxi hóa khử:
 * Sắp xếp theo thế điện cực chuẩn: E°1 < E°2
 * Cặp 1: Ox1 / Red1 (thế thấp hơn -> Red1 là chất khử mạnh hơn)
 * Cặp 2: Ox2 / Red2 (thế cao hơn -> Ox2 là chất oxi hóa mạnh hơn)
 * Quy tắc Alpha: Ox2 (chất OXH mạnh) + Red1 (chất khử mạnh) -> Ox1 (chất OXH yếu) + Red2 (chất khử yếu)
 */
export function simulateAlphaRule(coupleA: RedoxCouple, coupleB: RedoxCouple) {
  if (coupleA.id === coupleB.id) {
    return {
      canReact: false,
      message: "Vui lòng chọn 2 cặp oxi hóa - khử khác nhau để mô phỏng phản ứng.",
      equation: "",
      eStandardCell: 0,
      oxidizingAgent: "",
      reducingAgent: "",
    };
  }

  const [lowerCouple, higherCouple] = coupleA.standardPotential < coupleB.standardPotential
    ? [coupleA, coupleB]
    : [coupleB, coupleA];

  const deltaE = higherCouple.standardPotential - lowerCouple.standardPotential;

  // Xây dựng phương trình KaTeX
  // Cation chất OXH mạnh hơn: higherCouple.oxidizedForm
  // Kim loại chất khử mạnh hơn: lowerCouple.reducedForm
  // Sinh ra: lowerCouple.oxidizedForm + higherCouple.reducedForm
  let equation = `\\ce{${higherCouple.oxidizedForm} + ${lowerCouple.reducedForm} -> ${lowerCouple.oxidizedForm} + ${higherCouple.reducedForm}}`;

  // Các trường hợp cân bằng hệ số electron kinh điển
  if (lowerCouple.id === "Fe2" && higherCouple.id === "Cu") {
    equation = "$$\\ce{Fe + Cu^{2+} -> Fe^{2+} + Cu v}$$";
  } else if (lowerCouple.id === "Zn" && higherCouple.id === "Cu") {
    equation = "$$\\ce{Zn + Cu^{2+} -> Zn^{2+} + Cu v}$$";
  } else if (lowerCouple.id === "Cu" && higherCouple.id === "Ag") {
    equation = "$$\\ce{Cu + 2Ag+ -> Cu^{2+} + 2Ag v}$$";
  } else if (lowerCouple.id === "Cu" && higherCouple.id === "Fe3_Fe2") {
    equation = "$$\\ce{Cu + 2Fe^{3+} -> Cu^{2+} + 2Fe^{2+}}$$";
  } else if (lowerCouple.id === "Fe2" && higherCouple.id === "Fe3_Fe2") {
    equation = "$$\\ce{Fe + 2Fe^{3+} -> 3Fe^{2+}}$$";
  } else if (lowerCouple.id === "Fe2" && higherCouple.id === "Ag") {
    equation = "$$\\ce{Fe + 2Ag+ -> Fe^{2+} + 2Ag v}$$";
  } else if (lowerCouple.id === "Fe3_Fe2" && higherCouple.id === "Ag") {
    equation = "$$\\ce{Fe^{2+} + Ag+ -> Fe^{3+} + Ag v}$$";
  } else if (lowerCouple.id === "Al" && higherCouple.id === "H2") {
    equation = "$$\\ce{2Al + 6H+ -> 2Al^{3+} + 3H2 ^}$$";
  } else if (lowerCouple.id === "Fe2" && higherCouple.id === "H2") {
    equation = "$$\\ce{Fe + 2H+ -> Fe^{2+} + H2 ^}$$";
  } else {
    equation = `$$\\ce{${higherCouple.oxidizedForm} + ${lowerCouple.reducedForm} -> ${lowerCouple.oxidizedForm} + ${higherCouple.reducedForm}}$$`;
  }

  return {
    canReact: true,
    deltaE: Number(deltaE.toFixed(2)),
    oxidizingAgent: higherCouple.oxidizedForm,
    reducingAgent: lowerCouple.reducedForm,
    productOxidized: lowerCouple.oxidizedForm,
    productReduced: higherCouple.reducedForm,
    equation,
    lowerCouple,
    higherCouple,
    explanation: `Chất oxi hóa mạnh hơn ($\\ce{${higherCouple.oxidizedForm}}$, E° = ${formatStandardPotential(higherCouple.standardPotential)}) tác dụng với chất khử mạnh hơn ($\\ce{${lowerCouple.reducedForm}}$, E° = ${formatStandardPotential(lowerCouple.standardPotential)}) tạo thành chất oxi hóa yếu hơn ($\\ce{${lowerCouple.oxidizedForm}}$) và chất khử yếu hơn ($\\ce{${higherCouple.reducedForm}}$). Sức điện động chuẩn: ΔE° = ${deltaE.toFixed(2)}V > 0 (Phản ứng tự diễn biến trong điều kiện chuẩn).`,
  };
}

/**
 * Tính toán Sức điện động chuẩn của Pin Galvani:
 * Anode (Cực âm - Oxi hóa): E°anode thấp hơn
 * Cathode (Cực dương - Khử): E°cathode cao hơn
 * E°pin = E°cathode - E°anode > 0
 */
export function calculateGalvanicCell(anodeCouple: RedoxCouple, cathodeCouple: RedoxCouple) {
  const ePin = cathodeCouple.standardPotential - anodeCouple.standardPotential;
  const isValid = ePin > 0;

  return {
    isValid,
    ePin: Number(ePin.toFixed(2)),
    anodeReaction: `\\ce{${anodeCouple.reducedForm} -> ${anodeCouple.oxidizedForm} + ${anodeCouple.electronCount}e}`,
    cathodeReaction: `\\ce{${cathodeCouple.oxidizedForm} + ${cathodeCouple.electronCount}e -> ${cathodeCouple.reducedForm}}`,
    cellDiagram: `${anodeCouple.reducedForm} | ${anodeCouple.oxidizedForm} (1M) || ${cathodeCouple.oxidizedForm} (1M) | ${cathodeCouple.reducedForm}`,
    cellDiagramTex: `\\ce{${anodeCouple.reducedForm} | ${anodeCouple.oxidizedForm} (1M) || ${cathodeCouple.oxidizedForm} (1M) | ${cathodeCouple.reducedForm}}`,
    message: isValid
      ? `Sức điện động chuẩn của pin: E°pin = E°(Cathode) - E°(Anode) = ${formatStandardPotential(cathodeCouple.standardPotential)} - (${formatStandardPotential(anodeCouple.standardPotential)}) = ${ePin.toFixed(2)} V.`
      : "Lưu ý: Để tạo thành pin Galvani phát điện tự phát, thế điện cực chuẩn của Cathode (cực dương) phải lớn hơn Anode (cực âm).",
  };
}
