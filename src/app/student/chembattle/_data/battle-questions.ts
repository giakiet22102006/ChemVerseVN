export interface ChemQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type BotDifficulty = "easy" | "medium" | "hard";
export type GameMode = "bot" | "pvp";

export interface RoomPlayerSummary {
  id: string;
  name: string;
  avatar: string;
  hp: number;
  score: number;
  combo?: number;
  currentQIndex?: number;
}

export const BOT_CONFIGS: Record<
  BotDifficulty,
  { name: string; speed: number; accuracy: number; avatar: string }
> = {
  easy: { name: "Bot Oxygen (Tân binh)", speed: 10, accuracy: 0.65, avatar: "O₂" },
  medium: { name: "Bot Benzene (Chuyên Hóa)", speed: 7, accuracy: 0.8, avatar: "Bz" },
  hard: { name: "Bot Kim Cương (Bá Chủ QG)", speed: 4, accuracy: 0.95, avatar: "C" },
};

export function didPlayerWin(
  finalPlayerHp: number,
  finalBotHp: number,
  finalPlayerScore: number,
  finalBotScore: number
): boolean {
  if (finalPlayerHp <= 0) return false;
  if (finalBotHp <= 0) return true;
  return (
    finalPlayerScore > finalBotScore ||
    (finalPlayerScore === finalBotScore && finalPlayerHp >= finalBotHp)
  );
}

export const BATTLE_QUESTIONS: ChemQuestion[] = [
  {
    id: 1,
    question: "Dung dịch nào sau đây làm quỳ tím chuyển sang màu hồng/đỏ?",
    options: [
      "$\\ce{CH3COOH}$ (Acetic acid)",
      "$\\ce{C2H5OH}$ (Ethanol)",
      "$\\ce{CH3NH2}$ (Methylamine)",
      "$\\ce{NaCl}$ (Muối ăn)",
    ],
    correctIndex: 0,
    explanation: "$\\ce{CH3COOH}$ là carboxylic acid có tính acid yếu làm quỳ tím hóa đỏ hồng.",
  },
  {
    id: 2,
    question: "Trong pin Galvani $\\ce{Zn - Cu}$, ở cực âm (Anode) xảy ra quá trình nào?",
    options: [
      "Oxi hóa $\\ce{Zn}$: $\\ce{Zn -> Zn^{2+} + 2e}$",
      "Khử $\\ce{Cu^{2+}}$: $\\ce{Cu^{2+} + 2e -> Cu}$",
      "Khử $\\ce{Zn^{2+}}$: $\\ce{Zn^{2+} + 2e -> Zn}$",
      "Oxi hóa $\\ce{Cu}$: $\\ce{Cu -> Cu^{2+} + 2e}$",
    ],
    correctIndex: 0,
    explanation: "Ở cực âm Anode xảy ra quá trình oxi hóa kẽm: $\\ce{Zn -> Zn^{2+} + 2e}$.",
  },
  {
    id: 3,
    question: "Chất nào sau đây tác dụng với $\\ce{Cu(OH)2}$ ở nhiệt độ phòng tạo dung dịch màu xanh lam thẫm?",
    options: [
      "Glucose ($\\ce{C6H12O6}$)",
      "Ethanol ($\\ce{C2H5OH}$)",
      "Formaldehyde ($\\ce{HCHO}$)",
      "Dimethyl ether",
    ],
    correctIndex: 0,
    explanation: "Glucose có nhiều nhóm $-\\ce{OH}$ kề nhau (polyalcohol) hòa tan $\\ce{Cu(OH)2}$ tạo phức xanh lam thẫm.",
  },
  {
    id: 4,
    question: "Khi điện phân dung dịch $\\ce{CuSO4}$ với điện cực trơ, tại Anode (+) sinh ra khí gì?",
    options: ["Khí $\\ce{O2}$", "Khí $\\ce{H2}$", "Khí $\\ce{SO2}$", "Khí $\\ce{Cl2}$"],
    correctIndex: 0,
    explanation: "Tại Anode (+), nước bị oxi hóa trước ion $\\ce{SO4^{2-}}$: $\\ce{2H2O -> O2 ^ + 4H+ + 4e}$.",
  },
  {
    id: 5,
    question: "Thủy phân hoàn toàn chất béo (Triglyceride) trong môi trường kiềm $\\ce{NaOH}$ luôn thu được sản phẩm nào?",
    options: ["Glycerol ($\\ce{C3H5(OH)3}$)", "Ethylene glycol", "Ethanol", "Glucose"],
    correctIndex: 0,
    explanation: "Phản ứng xà phòng hóa chất béo luôn sinh ra muối của acid béo và Glycerol.",
  },
  {
    id: 6,
    question: "Kim loại nào sau đây có khả năng dẫn điện và dẫn nhiệt tốt nhất ở điều kiện thường?",
    options: [
      "Bạc (Silver - $\\ce{Ag}$)",
      "Đồng (Copper - $\\ce{Cu}$)",
      "Vàng (Gold - $\\ce{Au}$)",
      "Nhôm (Aluminium - $\\ce{Al}$)",
    ],
    correctIndex: 0,
    explanation: "Thứ tự dẫn điện giảm dần: $\\ce{Ag > Cu > Au > Al > Fe}$.",
  },
  {
    id: 7,
    question: "Khí nào sau đây là nguyên nhân chính gây ra hiện tượng mưa acid?",
    options: ["$\\ce{SO2}$ và $\\ce{NO2}$", "$\\ce{CO}$ và $\\ce{CO2}$", "$\\ce{CH4}$ và $\\ce{N2}$", "$\\ce{O2}$ và $\\ce{Ar}$"],
    correctIndex: 0,
    explanation: "$\\ce{SO2}$ và $\\ce{NO2}$ bị oxi hóa trong nước mưa tạo thành $\\ce{H2SO4}$ và $\\ce{HNO3}$ gây mưa acid.",
  },
  {
    id: 8,
    question: "Phát biểu nào sau đây ĐÚNG về liên kết trong phân tử Benzene ($\\ce{C6H6}$)?",
    options: [
      "6 electron pi giải tỏa đều trên vòng 6 cạnh",
      "Gồm 3 liên kết đơn và 3 liên kết đôi cô lập",
      "Có dạng hình học tứ diện",
      "Dễ tham gia phản ứng cộng hơn phản ứng thế",
    ],
    correctIndex: 0,
    explanation: "Vòng Benzene rất bền vững do hệ 6 electron pi liên hợp giải tỏa đều.",
  },
  {
    id: 9,
    question: "Ion kim loại nào sau đây có tính oxi hóa mạnh nhất trong dãy điện hóa?",
    options: [
      "$\\ce{Ag+}$ (Silver ion)",
      "$\\ce{Cu^{2+}}$ (Copper(II) ion)",
      "$\\ce{Fe^{2+}}$ (Iron(II) ion)",
      "$\\ce{Zn^{2+}}$ (Zinc ion)",
    ],
    correctIndex: 0,
    explanation: "Theo dãy điện hóa chuẩn: $\\ce{Ag+ > Cu^{2+} > Fe^{2+} > Zn^{2+}}$.",
  },
  {
    id: 10,
    question: "Hợp chất nào sau đây là thành phần chính cấu tạo nên vỏ sò, đá vôi và thạch nhũ?",
    options: [
      "$\\ce{CaCO3}$ (Calcium carbonate)",
      "$\\ce{CaSO4}$ (Thạch cao)",
      "$\\ce{CaCl2}$",
      "$\\ce{Ca(HCO3)2}$",
    ],
    correctIndex: 0,
    explanation: "Đá vôi và vỏ sò có thành phần chính là Calcium carbonate ($\\ce{CaCO3}$).",
  },
  {
    id: 11,
    question: "Tên gọi theo danh pháp IUPAC của ester $\\ce{CH3COOC2H5}$ là gì?",
    options: [
      "Ethyl ethanoate",
      "Methyl propanoate",
      "Methyl ethanoate",
      "Ethyl methanoate",
    ],
    correctIndex: 0,
    explanation: "Gốc alcohol là ethyl ($-\\ce{C2H5}$) và gốc acid là ethanoate ($\\ce{CH3COO-}$) -> Ethyl ethanoate.",
  },
  {
    id: 12,
    question: "Kim loại nào sau đây bị thụ động hóa trong dung dịch $\\ce{HNO3}$ đặc, nguội?",
    options: [
      "$\\ce{Fe}$ và $\\ce{Al}$",
      "$\\ce{Cu}$ và $\\ce{Ag}$",
      "$\\ce{Zn}$ và $\\ce{Mg}$",
      "$\\ce{Na}$ và $\\ce{K}$",
    ],
    correctIndex: 0,
    explanation: "$\\ce{Al, Fe, Cr}$ tạo lớp màng oxide bền bảo vệ nên bị thụ động hóa trong $\\ce{HNO3}$ hoặc $\\ce{H2SO4}$ đặc, nguội.",
  },
  {
    id: 13,
    question: "Polymer nào sau đây được điều chế bằng phản ứng trùng ngưng?",
    options: [
      "Nylon-6,6",
      "Polyethylene (PE)",
      "Poly(vinyl chloride) (PVC)",
      "Polypropylene (PP)",
    ],
    correctIndex: 0,
    explanation: "Nylon-6,6 được tổng hợp bằng phản ứng trùng ngưng giữa hexamethylenediamine và adipic acid.",
  },
  {
    id: 14,
    question: "Dung dịch nào sau đây hòa tan được kết tủa $\\ce{AgCl}$ tạo phức chất tan?",
    options: [
      "Dung dịch $\\ce{NH3}$ dư",
      "Dung dịch $\\ce{HNO3}$ loãng",
      "Dung dịch $\\ce{NaNO3}$",
      "Dung dịch $\\ce{H2SO4}$ loãng",
    ],
    correctIndex: 0,
    explanation: "$\\ce{AgCl}$ tan trong dung dịch $\\ce{NH3}$ do tạo phức diamminesilver(I): $\\ce{[Ag(NH3)2]+}$.",
  },
  {
    id: 15,
    question: "Cho mẩu $\\ce{Na}$ kim loại vào dung dịch $\\ce{CuSO4}$, hiện tượng quan sát được là gì?",
    options: [
      "Sủi bọt khí $\\ce{H2}$ và xuất hiện kết tủa xanh lam $\\ce{Cu(OH)2}$",
      "Kim loại $\\ce{Cu}$ màu đỏ bám vào mẩu $\\ce{Na}$, không có khí",
      "Chỉ có khí màu nâu đỏ thoát ra",
      "Dung dịch chuyển sang màu tím đặc trưng",
    ],
    correctIndex: 0,
    explanation: "$\\ce{Na}$ phản ứng với $\\ce{H2O}$ trước tạo $\\ce{NaOH}$ và khí $\\ce{H2}$, sau đó $\\ce{OH-}$ kết tủa $\\ce{Cu^{2+}}$ thành $\\ce{Cu(OH)2}$.",
  },
  {
    id: 16,
    question: "Amino acid nào sau đây làm quỳ tím hóa xanh?",
    options: [
      "Lysine",
      "Glycine",
      "Alanine",
      "Glutamic acid",
    ],
    correctIndex: 0,
    explanation: "Lysine có 2 nhóm $-\\ce{NH2}$ và 1 nhóm $-\\ce{COOH}$ nên dung dịch có môi trường base, làm quỳ tím hóa xanh.",
  },
  {
    id: 17,
    question: "Ở trạng thái cơ bản, cấu hình electron của nguyên tử Iron ($\\ce{Fe}$, $Z = 26$) là:",
    options: [
      "$\\ce{[Ar]}3d^6 4s^2$",
      "$\\ce{[Ar]}3d^8$",
      "$\\ce{[Ar]}3d^5 4s^3$",
      "$\\ce{[Ar]}3d^7 4s^1$",
    ],
    correctIndex: 0,
    explanation: "Electron điền vào phân lớp $4s^2$ rồi đến $3d^6$, xếp lại theo lớp thành $\\ce{[Ar]}3d^6 4s^2$.",
  },
  {
    id: 18,
    question: "Nước cứng tạm thời chứa nhiều ion $\\ce{Ca^{2+}}$, $\\ce{Mg^{2+}}$ và anion nào?",
    options: [
      "$\\ce{HCO3-}$",
      "$\\ce{Cl-}$",
      "$\\ce{SO4^{2-}}$",
      "$\\ce{NO3-}$",
    ],
    correctIndex: 0,
    explanation: "Tính cứng tạm thời gây ra bởi muối hydrogencarbonate ($\\ce{Ca(HCO3)2, Mg(HCO3)2}$), có thể làm mềm bằng đun sôi.",
  },
  {
    id: 19,
    question: "Thuốc thử dùng để phân biệt Glucose và Fructose trong phòng thí nghiệm là:",
    options: [
      "Nước Bromine ($\\ce{Br2}$)",
      "Thuốc thử Tollens ($\\ce{AgNO3/NH3}$)",
      "Kết tủa $\\ce{Cu(OH)2}$ ở nhiệt độ thường",
      "Kim loại $\\ce{Na}$ khan",
    ],
    correctIndex: 0,
    explanation: "Glucose làm mất màu nước $\\ce{Br2}$ còn Fructose không phản ứng với nước $\\ce{Br2}$.",
  },
  {
    id: 20,
    question: "Phản ứng tỏa nhiệt có biến thiên enthalpy chuẩn ($\\Delta_r H^\\circ_{298}$) thỏa mãn điều kiện nào?",
    options: [
      "$\\Delta_r H^\\circ_{298} < 0$",
      "$\\Delta_r H^\\circ_{298} > 0$",
      "$\\Delta_r H^\\circ_{298} = 0$",
      "Luôn cần đun nóng liên tục",
    ],
    correctIndex: 0,
    explanation: "Phản ứng tỏa nhiệt giải phóng năng lượng ra môi trường nên có $\\Delta_r H^\\circ_{298} < 0$.",
  },
];
