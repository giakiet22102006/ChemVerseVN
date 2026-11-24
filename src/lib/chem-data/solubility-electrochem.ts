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
  "H+_OH-": { status: "T", compoundFormula: "\\ce{H2O}", notes: "Nước nguyên chất, chất điện li rất yếu." },
  "H+_Cl-": { status: "T", compoundFormula: "\\ce{HCl}", notes: "Hydrochloric acid ($\\ce{HCl}$) là acid mạnh, tan rất tốt và điện li hoàn toàn trong nước." },
  "H+_Br-": { status: "T", compoundFormula: "\\ce{HBr}", notes: "Hydrobromic acid ($\\ce{HBr}$) là acid mạnh, tan hoàn toàn trong nước." },
  "H+_I-": { status: "T", compoundFormula: "\\ce{HI}", notes: "Hydroiodic acid ($\\ce{HI}$) là acid rất mạnh, tan hoàn toàn trong nước." },
  "H+_NO3-": { status: "T", compoundFormula: "\\ce{HNO3}", notes: "Nitric acid ($\\ce{HNO3}$) là acid mạnh có tính oxi hóa mạnh, tan vô hạn trong nước." },
  "H+_SO4^{2-}": { status: "T", compoundFormula: "\\ce{H2SO4}", notes: "Sulfuric acid ($\\ce{H2SO4}$) là acid mạnh hai nấc, tan vô hạn trong nước và tỏa nhiệt mạnh khi pha loãng." },
  "H+_CO3^{2-}": {
    status: "B",
    compoundFormula: "\\ce{H2CO3 -> H2O + CO2 ^}",
    precipitateColor: "Acid yếu không bền, phân hủy sủi bọt khí $\\ce{CO2}$",
    colorHex: "#E0F2FE",
    notes: "Carbonic acid ($\\ce{H2CO3}$) không bền, tự phân hủy ngay thành nước và khí $\\ce{CO2}$ thoát ra.",
    netIonicEquation: "\\ce{2H+ + CO3^{2-} -> H2O + CO2 ^}",
  },
  "H+_SO3^{2-}": {
    status: "B",
    compoundFormula: "\\ce{H2SO3 -> H2O + SO2 ^}",
    precipitateColor: "Acid yếu không bền, sủi bọt khí $\\ce{SO2}$ mùi hắc",
    colorHex: "#FEF9C3",
    notes: "Sulfurous acid ($\\ce{H2SO3}$) không bền, phân hủy thành nước và khí $\\ce{SO2}$ có mùi hắc.",
    netIonicEquation: "\\ce{2H+ + SO3^{2-} -> H2O + SO2 ^}",
  },
  "H+_PO4^{3-}": {
    status: "T",
    compoundFormula: "\\ce{H3PO4}",
    notes: "Phosphoric acid ($\\ce{H3PO4}$) là acid trung bình, tan tốt trong nước tạo dung dịch không màu.",
  },
  "H+_S^{2-}": {
    status: "T",
    compoundFormula: "\\ce{H2S ^}",
    notes: "Hydrogen sulfide ($\\ce{H2S}$) tan ít trong nước tạo dung dịch acid rất yếu, có mùi trứng thối đặc trưng.",
    netIonicEquation: "\\ce{2H+ + S^{2-} -> H2S ^}",
  },
  "H+_CH3COO-": {
    status: "T",
    compoundFormula: "\\ce{CH3COOH}",
    notes: "Acetic acid / Ethanoic acid ($\\ce{CH3COOH}$) là acid hữu cơ yếu, tan vô hạn trong nước.",
  },

  // --- OH- ---
  "Na+_OH-": { status: "T", compoundFormula: "\\ce{NaOH}", notes: "Dung dịch kiềm mạnh, không màu." },
  "K+_OH-": { status: "T", compoundFormula: "\\ce{KOH}", notes: "Dung dịch kiềm mạnh, không màu." },
  "NH4+_OH-": { status: "T", compoundFormula: "\\ce{NH3.H2O}", notes: "Dung dịch ammonia, mùi khai xốc, phân hủy một phần thành $\\ce{NH3 ^ + H2O}$." },
  "Ba^{2+}_OH-": { status: "T", compoundFormula: "\\ce{Ba(OH)2}", notes: "Dung dịch base mạnh, không màu." },
  "Ca^{2+}_OH-": { status: "I", compoundFormula: "\\ce{Ca(OH)2}", precipitateColor: "Vẩn đục trắng (vôi tôi)", colorHex: "#E2E8F0", notes: "Dung dịch nước vôi trong ít tan, tạo vẩn đục khi nồng độ cao." },
  "Mg^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Mg(OH)2 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong dung dịch acid và muối ammonium mạnh.", netIonicEquation: "\\ce{Mg^{2+} + 2OH- -> Mg(OH)2 v}" },
  "Al^{3+}_OH-": { status: "K", compoundFormula: "\\ce{Al(OH)3 v}", precipitateColor: "Kết tủa keo trắng (lưỡng tính)", colorHex: "#E0E7FF", notes: "Lưỡng tính: tan trong cả dung dịch acid và kiềm dư ($\\ce{Al(OH)3 + OH- -> [Al(OH)4]-}$).", netIonicEquation: "\\ce{Al^{3+} + 3OH- -> Al(OH)3 v}" },
  "Zn^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Zn(OH)2 v}", precipitateColor: "Kết tủa keo trắng (lưỡng tính)", colorHex: "#F1F5F9", notes: "Lưỡng tính: tan trong acid, dung dịch kiềm dư và dung dịch $\\ce{NH3}$ dư (tạo phức).", netIonicEquation: "\\ce{Zn^{2+} + 2OH- -> Zn(OH)2 v}" },
  "Fe^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Fe(OH)2 v}", precipitateColor: "Kết tủa trắng xanh, để ngoài không khí hóa nâu đỏ", colorHex: "#A7F3D0", notes: "Dễ bị oxi hóa trong không khí: $\\ce{4Fe(OH)2 + O2 + 2H2O -> 4Fe(OH)3 v}$ (nâu đỏ).", netIonicEquation: "\\ce{Fe^{2+} + 2OH- -> Fe(OH)2 v}" },
  "Fe^{3+}_OH-": { status: "K", compoundFormula: "\\ce{Fe(OH)3 v}", precipitateColor: "Kết tủa nâu đỏ đặc trưng", colorHex: "#B45309", notes: "Không tan trong kiềm, tan dễ dàng trong acid tạo dung dịch vàng nâu.", netIonicEquation: "\\ce{Fe^{3+} + 3OH- -> Fe(OH)3 v}" },
  "Cu^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Cu(OH)2 v}", precipitateColor: "Kết tủa xanh lam (xanh gelatin)", colorHex: "#0EA5E9", notes: "Tan trong dung dịch $\\ce{NH3}$ dư tạo phức chất màu xanh lam thẫm $\\ce{[Cu(NH3)4]^{2+}}$; hòa tan polyalcohol cho dung dịch xanh lam đậm.", netIonicEquation: "\\ce{Cu^{2+} + 2OH- -> Cu(OH)2 v}" },
  "Ag+_OH-": { status: "B", compoundFormula: "\\ce{Ag2O v}", precipitateColor: "Phân hủy ngay thành $\\ce{Ag2O}$ màu đen nâu", colorHex: "#451A03", notes: "$\\ce{AgOH}$ không bền ở nhiệt độ phòng, lập tức phân hủy thành $\\ce{Ag2O v + H2O}$.", netIonicEquation: "\\ce{2Ag+ + 2OH- -> Ag2O v + H2O}" },
  "Pb^{2+}_OH-": { status: "K", compoundFormula: "\\ce{Pb(OH)2 v}", precipitateColor: "Kết tủa trắng (lưỡng tính)", colorHex: "#F8FAFC", notes: "Tan trong kiềm dư tạo ion plumbite.", netIonicEquation: "\\ce{Pb^{2+} + 2OH- -> Pb(OH)2 v}" },

  // --- Cl- ---
  "Ag+_Cl-": { status: "K", compoundFormula: "\\ce{AgCl v}", precipitateColor: "Kết tủa trắng, hóa xám ngoài ánh sáng", colorHex: "#FFFFFF", notes: "Không tan trong acid vô cơ mạnh $\\ce{HNO3}$, tan trong dung dịch $\\ce{NH3}$ đặc tạo phức $\\ce{[Ag(NH3)2]+}$.", netIonicEquation: "\\ce{Ag+ + Cl- -> AgCl v}" },
  "Pb^{2+}_Cl-": { status: "I", compoundFormula: "\\ce{PbCl2}", precipitateColor: "Ít tan trong nước lạnh, tan trong nước sôi", colorHex: "#CBD5E1", notes: "Khi để nguội kết tinh lại thành các tinh thể hình kim lấp lánh.", netIonicEquation: "\\ce{Pb^{2+} + 2Cl- -> PbCl2 v}" },

  // --- Br- ---
  "Ag+_Br-": { status: "K", compoundFormula: "\\ce{AgBr v}", precipitateColor: "Kết tủa vàng nhạt", colorHex: "#FEF08A", notes: "Không tan trong $\\ce{HNO3}$, nhạy cảm với ánh sáng (dùng trong phim ảnh).", netIonicEquation: "\\ce{Ag+ + Br- -> AgBr v}" },
  "Pb^{2+}_Br-": { status: "I", compoundFormula: "\\ce{PbBr2}", precipitateColor: "Ít tan, kết tủa trắng vàng", colorHex: "#FEF9C3", notes: "Tan tốt hơn trong nước nóng." },

  // --- I- ---
  "Ag+_I-": { status: "K", compoundFormula: "\\ce{AgI v}", precipitateColor: "Kết tủa vàng đậm", colorHex: "#FACC15", notes: "Không tan trong cả dung dịch $\\ce{HNO3}$ và dung dịch $\\ce{NH3}$.", netIonicEquation: "\\ce{Ag+ + I- -> AgI v}" },
  "Pb^{2+}_I-": { status: "K", compoundFormula: "\\ce{PbI2 v}", precipitateColor: "Kết tủa vàng óng ánh (vảy vàng)", colorHex: "#EAB308", notes: "Rất đẹp khi hòa tan trong nước sôi và để nguội, tinh thể lấp lánh như vảy vàng.", netIonicEquation: "\\ce{Pb^{2+} + 2I- -> PbI2 v}" },
  "Cu^{2+}_I-": { status: "B", compoundFormula: "\\ce{CuI v + I2}", precipitateColor: "Oxi hóa - khử sinh $\\ce{CuI}$ trắng và $\\ce{I2}$ tím nâu", colorHex: "#713F12", notes: "$\\ce{Cu^{2+}}$ có tính oxi hóa, $\\ce{I-}$ có tính khử mạnh: $\\ce{2Cu^{2+} + 4I- -> 2CuI v + I2}$.", netIonicEquation: "\\ce{2Cu^{2+} + 4I- -> 2CuI v + I2}" },
  "Fe^{3+}_I-": { status: "B", compoundFormula: "\\ce{Fe^{2+} + I2}", precipitateColor: "Không bền (phản ứng oxi hóa - khử tạo $\\ce{I2}$)", colorHex: "#78350F", notes: "$\\ce{Fe^{3+}}$ oxi hóa $\\ce{I-}$ thành $\\ce{I2}$: $\\ce{2Fe^{3+} + 2I- -> 2Fe^{2+} + I2}$.", netIonicEquation: "\\ce{2Fe^{3+} + 2I- -> 2Fe^{2+} + I2}" },

  // --- SO4^{2-} ---
  "Ba^{2+}_SO4^{2-}": { status: "K", compoundFormula: "\\ce{BaSO4 v}", precipitateColor: "Kết tủa trắng mịn, rất bền", colorHex: "#FFFFFF", notes: "Không tan trong tất cả các acid mạnh, dùng để nhận biết ion $\\ce{SO4^{2-}}$ và cản quang X-quang.", netIonicEquation: "\\ce{Ba^{2+} + SO4^{2-} -> BaSO4 v}" },
  "Ca^{2+}_SO4^{2-}": { status: "I", compoundFormula: "\\ce{CaSO4}", precipitateColor: "Ít tan (thạch cao)", colorHex: "#E2E8F0", notes: "$\\ce{CaSO4.2H2O}$ thạch cao sống, nung ở 160°C ra thạch cao nung $\\ce{CaSO4.0,5H2O}$ dùng bó bột." },
  "Pb^{2+}_SO4^{2-}": { status: "K", compoundFormula: "\\ce{PbSO4 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Không tan trong acid loãng, tan trong ammonium acetate hoặc dung dịch kiềm đặc.", netIonicEquation: "\\ce{Pb^{2+} + SO4^{2-} -> PbSO4 v}" },
  "Ag+_SO4^{2-}": { status: "I", compoundFormula: "\\ce{Ag2SO4}", precipitateColor: "Ít tan, kết tinh trắng", colorHex: "#F1F5F9" },

  // --- CO3^{2-} ---
  "Ba^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{BaCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong dung dịch acid sủi bọt khí $\\ce{CO2}$.", netIonicEquation: "\\ce{Ba^{2+} + CO3^{2-} -> BaCO3 v}" },
  "Ca^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{CaCO3 v}", precipitateColor: "Kết tủa trắng (đá vôi)", colorHex: "#FFFFFF", notes: "Tan trong nước có hòa tan khí $\\ce{CO2}$ tạo muối tan $\\ce{Ca(HCO3)2}$ (hiện tượng xâm thực núi đá vôi).", netIonicEquation: "\\ce{Ca^{2+} + CO3^{2-} -> CaCO3 v}" },
  "Mg^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{MgCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid sủi bọt khí $\\ce{CO2}$.", netIonicEquation: "\\ce{Mg^{2+} + CO3^{2-} -> MgCO3 v}" },
  "Fe^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{FeCO3 v}", precipitateColor: "Kết tủa trắng xám (quặng siderite)", colorHex: "#CBD5E1", notes: "Tan trong dung dịch acid giải phóng khí $\\ce{CO2}$.", netIonicEquation: "\\ce{Fe^{2+} + CO3^{2-} -> FeCO3 v}" },
  "Cu^{2+}_CO3^{2-}": { status: "B", compoundFormula: "\\ce{Cu2(OH)2CO3 v}", precipitateColor: "Muối base màu xanh lục (gỉ đồng)", colorHex: "#059669", notes: "Bị thủy phân tạo muối malachite $\\ce{Cu2(OH)2CO3}$ màu xanh lục." },
  "Al^{3+}_CO3^{2-}": { status: "B", compoundFormula: "\\ce{Al(OH)3 v + CO2 ^}", precipitateColor: "Thủy phân hoàn toàn thành $\\ce{Al(OH)3}$ keo trắng và $\\ce{CO2 ^}$", colorHex: "#E0E7FF", notes: "Không tồn tại trong dung dịch, phản ứng thủy phân tương hỗ tạo bọt khí $\\ce{CO2}$ và kết tủa keo trắng.", netIonicEquation: "\\ce{2Al^{3+} + 3CO3^{2-} + 3H2O -> 2Al(OH)3 v + 3CO2 ^}" },
  "Fe^{3+}_CO3^{2-}": { status: "B", compoundFormula: "\\ce{Fe(OH)3 v + CO2 ^}", precipitateColor: "Thủy phân hoàn toàn thành $\\ce{Fe(OH)3}$ nâu đỏ và $\\ce{CO2 ^}$", colorHex: "#B45309", notes: "Thủy phân tương hỗ hoàn toàn: $\\ce{2Fe^{3+} + 3CO3^{2-} + 3H2O -> 2Fe(OH)3 v + 3CO2 ^}$.", netIonicEquation: "\\ce{2Fe^{3+} + 3CO3^{2-} + 3H2O -> 2Fe(OH)3 v + 3CO2 ^}" },
  "Ag+_CO3^{2-}": { status: "K", compoundFormula: "\\ce{Ag2CO3 v}", precipitateColor: "Kết tủa vàng nhạt, không bền", colorHex: "#FEF08A", notes: "Dễ bị phân hủy bởi ánh sáng hoặc nhiệt độ thành $\\ce{Ag2O}$ màu đen.", netIonicEquation: "\\ce{2Ag+ + CO3^{2-} -> Ag2CO3 v}" },
  "Pb^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{PbCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid giải phóng khí $\\ce{CO2}$.", netIonicEquation: "\\ce{Pb^{2+} + CO3^{2-} -> PbCO3 v}" },
  "Zn^{2+}_CO3^{2-}": { status: "K", compoundFormula: "\\ce{ZnCO3 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid và kiềm mạnh.", netIonicEquation: "\\ce{Zn^{2+} + CO3^{2-} -> ZnCO3 v}" },

  // --- SO3^{2-} ---
  "Al^{3+}_SO3^{2-}": {
    status: "B",
    compoundFormula: "\\ce{Al(OH)3 v + SO2 ^}",
    precipitateColor: "Thủy phân hoàn toàn thành $\\ce{Al(OH)3}$ keo trắng và khí $\\ce{SO2}$",
    colorHex: "#E0E7FF",
    notes: "Không tồn tại trong dung dịch nước do thủy phân tương hỗ hoàn toàn: $\\ce{2Al^{3+} + 3SO3^{2-} + 3H2O -> 2Al(OH)3 v + 3SO2 ^}$.",
    netIonicEquation: "\\ce{2Al^{3+} + 3SO3^{2-} + 3H2O -> 2Al(OH)3 v + 3SO2 ^}",
  },
  "Fe^{3+}_SO3^{2-}": {
    status: "B",
    compoundFormula: "\\ce{Fe(OH)3 v + SO2 ^}",
    precipitateColor: "Không bền (thủy phân / oxi hóa - khử tạo $\\ce{Fe(OH)3}$ và $\\ce{SO2}$)",
    colorHex: "#B45309",
    notes: "Không tồn tại trong dung dịch nước do thủy phân tương hỗ và phản ứng oxi hóa - khử giữa $\\ce{Fe^{3+}}$ và $\\ce{SO3^{2-}}$.",
    netIonicEquation: "\\ce{2Fe^{3+} + 3SO3^{2-} + 3H2O -> 2Fe(OH)3 v + 3SO2 ^}",
  },

  // --- S^{2-} ---
  "Mg^{2+}_S^{2-}": {
    status: "B",
    compoundFormula: "\\ce{Mg(OH)2 v + H2S ^}",
    precipitateColor: "Thủy phân tạo kết tủa trắng $\\ce{Mg(OH)2}$ và khí $\\ce{H2S}$",
    colorHex: "#F8FAFC",
    notes: "Muối sulfide của Magnesium bị thủy phân hoàn toàn trong nước: $\\ce{MgS + 2H2O -> Mg(OH)2 v + H2S ^}$.",
    netIonicEquation: "\\ce{Mg^{2+} + S^{2-} + 2H2O -> Mg(OH)2 v + H2S ^}",
  },
  "Cu^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{CuS v}", precipitateColor: "Kết tủa đen tuyền", colorHex: "#0F172A", notes: "Rất bền, không tan trong nước và cả dung dịch acid loãng $\\ce{HCl, H2SO4}$.", netIonicEquation: "\\ce{Cu^{2+} + H2S -> CuS v + 2H+}" },
  "Pb^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{PbS v}", precipitateColor: "Kết tủa đen bóng", colorHex: "#020617", notes: "Không tan trong $\\ce{HCl}$, dùng giấy tẩm muối $\\ce{Pb(CH3COO)2}$ nhận biết khí $\\ce{H2S}$ độc hại.", netIonicEquation: "\\ce{Pb^{2+} + S^{2-} -> PbS v}" },
  "Ag+_S^{2-}": { status: "K", compoundFormula: "\\ce{Ag2S v}", precipitateColor: "Kết tủa đen kịt", colorHex: "#000000", notes: "Bạc bị xỉn màu trong không khí có lẫn vết $\\ce{H2S}$ tạo thành $\\ce{Ag2S}$.", netIonicEquation: "\\ce{4Ag + 2H2S + O2 -> 2Ag2S v + 2H2O}" },
  "Fe^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{FeS v}", precipitateColor: "Kết tủa đen", colorHex: "#1E293B", notes: "Tan được trong dung dịch acid mạnh như $\\ce{HCl}$ giải phóng khí $\\ce{H2S}$ mùi trứng thối.", netIonicEquation: "\\ce{FeS + 2HCl -> FeCl2 + H2S ^}" },
  "Zn^{2+}_S^{2-}": { status: "K", compoundFormula: "\\ce{ZnS v}", precipitateColor: "Kết tủa trắng duy nhất trong các muối sulfide kim loại nặng", colorHex: "#F8FAFC", notes: "Tan được trong acid vô cơ mạnh giải phóng $\\ce{H2S}$, dùng làm bột huỳnh quang.", netIonicEquation: "\\ce{Zn^{2+} + S^{2-} -> ZnS v}" },
  "Al^{3+}_S^{2-}": { status: "B", compoundFormula: "\\ce{Al(OH)3 v + H2S ^}", precipitateColor: "Thủy phân hoàn toàn thành $\\ce{Al(OH)3}$ keo trắng và $\\ce{H2S ^}$", colorHex: "#E0E7FF", notes: "Thủy phân tương hỗ hoàn toàn trong nước: $\\ce{2Al^{3+} + 3S^{2-} + 6H2O -> 2Al(OH)3 v + 3H2S ^}$.", netIonicEquation: "\\ce{2Al^{3+} + 3S^{2-} + 6H2O -> 2Al(OH)3 v + 3H2S ^}" },
  "Fe^{3+}_S^{2-}": { status: "B", compoundFormula: "\\ce{FeS v + S v}", precipitateColor: "Phản ứng oxi hóa - khử tạo $\\ce{FeS}$ đen và lưu huỳnh $\\ce{S}$ vàng", colorHex: "#334155", notes: "$\\ce{2Fe^{3+} + 3S^{2-} -> 2FeS v + S v}$ (hoặc $\\ce{Fe2S3}$ không bền phân hủy ngay).", netIonicEquation: "\\ce{2Fe^{3+} + 3S^{2-} -> 2FeS v + S v}" },

  // --- PO4^{3-} ---
  "Ag+_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Ag3PO4 v}", precipitateColor: "Kết tủa vàng tươi đặc trưng", colorHex: "#FACC15", notes: "Tan trong acid vô cơ mạnh $\\ce{HNO3}$ (khác với $\\ce{AgI}$ không tan trong acid).", netIonicEquation: "\\ce{3Ag+ + PO4^{3-} -> Ag3PO4 v}" },
  "Ca^{2+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Ca3(PO4)2 v}", precipitateColor: "Kết tủa trắng (thành phần xương)", colorHex: "#FFFFFF", notes: "Tan trong acid mạnh tạo muối phosphate acid tan.", netIonicEquation: "\\ce{3Ca^{2+} + 2PO4^{3-} -> Ca3(PO4)2 v}" },
  "Ba^{2+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Ba3(PO4)2 v}", precipitateColor: "Kết tủa trắng", colorHex: "#FFFFFF", notes: "Tan trong acid mạnh.", netIonicEquation: "\\ce{3Ba^{2+} + 2PO4^{3-} -> Ba3(PO4)2 v}" },
  "Fe^{3+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{FePO4 v}", precipitateColor: "Kết tủa trắng ngà vàng", colorHex: "#FEF3C7", notes: "Tan trong acid mạnh.", netIonicEquation: "\\ce{Fe^{3+} + PO4^{3-} -> FePO4 v}" },
  "Cu^{2+}_PO4^{3-}": { status: "K", compoundFormula: "\\ce{Cu3(PO4)2 v}", precipitateColor: "Kết tủa xanh lam nhạt", colorHex: "#38BDF8", notes: "Muối $\\ce{Cu3(PO4)2}$ không tan trong nước, tan được trong dung dịch acid mạnh hoặc $\\ce{NH3}$ dư.", netIonicEquation: "\\ce{3Cu^{2+} + 2PO4^{3-} -> Cu3(PO4)2 v}" },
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

function lcm(a: number, b: number): number {
  return Math.round(Math.abs(a * b) / gcd(a, b));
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

  // 1. Tất cả muối Na+, K+, NH4+, NO3-, CH3COO- đều TAN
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

const WATER_REACTIVE_METAL_IDS = new Set(["K", "Na", "Ca", "Ba"]);
const AQUEOUS_ONLY_COUPLE_IDS = new Set(["Fe3_Fe2", "H2"]);

function formatCoeffTerm(coeff: number, formula: string, suffix = ""): string {
  const prefix = coeff > 1 ? String(coeff) : "";
  return `${prefix}${formula}${suffix}`;
}

/**
 * Tính toán phản ứng theo Quy tắc Alpha (α) giữa 2 cặp oxi hóa khử:
 * Sắp xếp theo thế điện cực chuẩn: E°1 < E°2.
 * Xử lý đặc biệt cho kim loại kiềm/kiềm thổ (K, Na, Ba, Ca) trong dung dịch nước (tác dụng H2O trước!)
 * và tính hệ số BCNN (n1, n2) chính xác cho mọi cặp còn lại để luôn bảo toàn điện tích và nguyên tố.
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

  const [lowerCouple, higherCouple] =
    coupleA.standardPotential < coupleB.standardPotential
      ? [coupleA, coupleB]
      : [coupleB, coupleA];

  const deltaE = higherCouple.standardPotential - lowerCouple.standardPotential;

  // Trường hợp đặc biệt: Kim loại kiềm / kiềm thổ (K, Na, Ba, Ca) trong dung dịch nước
  if (WATER_REACTIVE_METAL_IDS.has(lowerCouple.id)) {
    const metal = lowerCouple.reducedForm;
    const metalCharge = lowerCouple.electronCount;

    // Nếu cặp còn lại là 2H+/H2 (dung dịch acid): phản ứng mạnh giải phóng H2
    if (higherCouple.id === "H2") {
      const lcmE = lcm(metalCharge, 2);
      const mCoeff = lcmE / metalCharge;
      const hCoeff = lcmE; // 2 * (lcmE / 2)
      const h2Coeff = lcmE / 2;
      const eq = `$$\\ce{${formatCoeffTerm(hCoeff, "H+")} + ${formatCoeffTerm(mCoeff, metal)} -> ${formatCoeffTerm(mCoeff, lowerCouple.oxidizedForm)} + ${formatCoeffTerm(h2Coeff, "H2", " ^")}}$$`;
      return {
        canReact: true,
        deltaE: Number(deltaE.toFixed(2)),
        oxidizingAgent: higherCouple.oxidizedForm,
        reducingAgent: metal,
        productOxidized: lowerCouple.oxidizedForm,
        productReduced: higherCouple.reducedForm,
        equation: eq,
        lowerCouple,
        higherCouple,
        explanation: `Kim loại hoạt động mạnh $\\ce{${metal}}$ ($E^\\circ = ${formatStandardPotential(lowerCouple.standardPotential)}$) khử trực tiếp ion $\\ce{H+}$ trong dung dịch acid (và phản ứng mãnh liệt với $\\ce{H2O}$ nếu acid hết) giải phóng khí $\\ce{H2 ^}$.`,
      };
    }

    // Với dung dịch muối của cation kim loại khác: K, Na, Ba, Ca khử H2O trước tạo kiềm + H2!
    const waterStep =
      metalCharge === 1
        ? `\\ce{2${metal} + 2H2O -> 2${metal}OH + H2 ^}`
        : `\\ce{${metal} + 2H2O -> ${metal}(OH)2 + H2 ^}`;

    let step2 = "";
    if (WATER_REACTIVE_METAL_IDS.has(higherCouple.id)) {
      step2 = "";
    } else if (higherCouple.id === "Ag") {
      step2 = `\\ce{2Ag+ + 2OH- -> Ag2O v + H2O}`;
    } else if (higherCouple.id === "Fe3_Fe2") {
      step2 = `\\ce{Fe^{3+} + 3OH- -> Fe(OH)3 v}`;
    } else {
      const catBase = stripIonCharge(higherCouple.oxidizedForm);
      const nCat = higherCouple.electronCount;
      const ohTerm = nCat > 1 ? `${nCat}OH-` : "OH-";
      const precipFormula = nCat > 1 ? `${catBase}(OH)${nCat}` : `${catBase}OH`;
      step2 = `\\ce{${higherCouple.oxidizedForm} + ${ohTerm} -> ${precipFormula} v}`;
    }

    const equation = step2
      ? `$$${waterStep};\\quad ${step2}$$`
      : `$$${waterStep}$$`;

    const explanation = step2
      ? `Lưu ý bẫy dung dịch nước: Kim loại kiềm/kiềm thổ $\\ce{${metal}}$ ($E^\\circ = ${formatStandardPotential(lowerCouple.standardPotential)}$) phản ứng mãnh liệt với $\\ce{H2O}$ trước tạo dung dịch kiềm $\\ce{OH-}$ và khí $\\ce{H2 ^}$, sau đó $\\ce{OH-}$ kết tủa cation $\\ce{${higherCouple.oxidizedForm}}$ (KHÔNG đẩy trực tiếp $\\ce{${higherCouple.reducedForm}}$ ra khỏi dung dịch muối).`
      : `Kim loại $\\ce{${metal}}$ phản ứng trực tiếp với dung dịch nước ($\\ce{H2O}$) tạo kiềm và giải phóng khí $\\ce{H2 ^}$, không xảy ra phản ứng đẩy cation $\\ce{${higherCouple.oxidizedForm}}$.`;

    return {
      canReact: true,
      deltaE: Number(deltaE.toFixed(2)),
      oxidizingAgent: "H2O",
      reducingAgent: metal,
      productOxidized: lowerCouple.oxidizedForm,
      productReduced: "H2",
      equation,
      lowerCouple,
      higherCouple,
      explanation,
    };
  }

  // Tính hệ số thăng bằng electron chính xác (BCNN) cho mọi cặp Alpha
  const e1 = lowerCouple.electronCount;
  const e2 = higherCouple.electronCount;
  const lcmE = lcm(e1, e2);
  const n1 = lcmE / e1; // hệ số của lowerCouple (chất khử)
  const n2 = lcmE / e2; // hệ số của higherCouple (chất oxi hóa)

  const ox2Reactant =
    higherCouple.id === "H2"
      ? formatCoeffTerm(2 * n2, "H+")
      : formatCoeffTerm(n2, higherCouple.oxidizedForm);

  const red1Reactant = formatCoeffTerm(n1, lowerCouple.reducedForm);

  const ox1ProductCount = lowerCouple.id === "H2" ? 2 * n1 : n1;
  const ox1ProductFormula = lowerCouple.id === "H2" ? "H+" : lowerCouple.oxidizedForm;

  const red2ProductCount = n2;
  const red2ProductFormula = higherCouple.reducedForm;

  let productsPart = "";
  if (ox1ProductFormula === red2ProductFormula) {
    // Trường hợp Fe + 2Fe^{3+} -> 3Fe^{2+}
    productsPart = formatCoeffTerm(ox1ProductCount + red2ProductCount, ox1ProductFormula);
  } else {
    const ox1Part = formatCoeffTerm(ox1ProductCount, ox1ProductFormula);
    const red2Suffix =
      higherCouple.id === "H2"
        ? " ^"
        : higherCouple.id === "Fe3_Fe2" || higherCouple.id === "Hg"
        ? ""
        : " v";
    const red2Part = formatCoeffTerm(red2ProductCount, red2ProductFormula, red2Suffix);
    productsPart = `${ox1Part} + ${red2Part}`;
  }

  const equation = `$$\\ce{${ox2Reactant} + ${red1Reactant} -> ${productsPart}}$$`;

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
    explanation: `Chất oxi hóa mạnh hơn ($\\ce{${higherCouple.oxidizedForm}}$, $E^\\circ = ${formatStandardPotential(higherCouple.standardPotential)}$) tác dụng với chất khử mạnh hơn ($\\ce{${lowerCouple.reducedForm}}$, $E^\\circ = ${formatStandardPotential(lowerCouple.standardPotential)}$) theo tỉ lệ mol electron trao đổi BCNN = ${lcmE} tạo $\\ce{${ox1ProductFormula}}$ và $\\ce{${red2ProductFormula}}$. Sức điện động chuẩn: $\\Delta E^\\circ = ${deltaE.toFixed(2)}\\text{ V} > 0$.`,
  };
}

function formatGalvanicAnodeSide(couple: RedoxCouple): string {
  if (couple.id === "Fe3_Fe2") {
    return "Pt | Fe^{2+} (1M), Fe^{3+} (1M)";
  }
  if (couple.id === "H2") {
    return "Pt | H2(g) | H+ (1M)";
  }
  return `${couple.reducedForm} | ${couple.oxidizedForm} (1M)`;
}

function formatGalvanicCathodeSide(couple: RedoxCouple): string {
  if (couple.id === "Fe3_Fe2") {
    return "Fe^{3+} (1M), Fe^{2+} (1M) | Pt";
  }
  if (couple.id === "H2") {
    return "H+ (1M) | H2(g) | Pt";
  }
  return `${couple.oxidizedForm} (1M) | ${couple.reducedForm}`;
}

/**
 * Tính toán Sức điện động chuẩn của Pin Galvani:
 * Anode (Cực âm - Oxi hóa): E°anode thấp hơn
 * Cathode (Cực dương - Khử): E°cathode cao hơn
 * E°pin = E°cathode - E°anode > 0
 * Tự động chèn điện cực trơ Pt khi bán pin không có kim loại rắn (Fe3+/Fe2+, 2H+/H2).
 */
export function calculateGalvanicCell(anodeCouple: RedoxCouple, cathodeCouple: RedoxCouple) {
  const ePin = cathodeCouple.standardPotential - anodeCouple.standardPotential;
  const isValid = ePin > 0;
  const diagram = `${formatGalvanicAnodeSide(anodeCouple)} || ${formatGalvanicCathodeSide(cathodeCouple)}`;
  const usesPt =
    AQUEOUS_ONLY_COUPLE_IDS.has(anodeCouple.id) || AQUEOUS_ONLY_COUPLE_IDS.has(cathodeCouple.id);

  return {
    isValid,
    ePin: Number(ePin.toFixed(2)),
    anodeReaction: `\\ce{${anodeCouple.reducedForm} -> ${anodeCouple.oxidizedForm} + ${anodeCouple.electronCount}e}`,
    cathodeReaction: `\\ce{${cathodeCouple.oxidizedForm} + ${cathodeCouple.electronCount}e -> ${cathodeCouple.reducedForm}}`,
    cellDiagram: diagram,
    cellDiagramTex: `\\ce{${diagram}}`,
    message: isValid
      ? `Sức điện động chuẩn của pin: $E^\\circ_{\\text{pin}} = E^\\circ(\\text{Cathode}) - E^\\circ(\\text{Anode}) = ${formatStandardPotential(cathodeCouple.standardPotential)} - (${formatStandardPotential(anodeCouple.standardPotential)}) = ${ePin.toFixed(2)}\\text{ V}$.${usesPt ? " (Đã bổ sung điện cực trơ $\\ce{Pt}$ cho bán pin không chứa kim loại rắn)." : ""}`
      : "Lưu ý: Để tạo thành pin Galvani phát điện tự phát, thế điện cực chuẩn của Cathode (cực dương) phải lớn hơn Anode (cực âm).",
  };
}
