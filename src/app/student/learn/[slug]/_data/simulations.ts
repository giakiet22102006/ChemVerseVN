import { type SimType } from "./types";

export interface SimStepButton {
  step: number;
  label: string;
  activeClass: string;
  compact?: boolean;
}

export interface SimulationMeta {
  title: string;
  explanation: string;
  steps?: SimStepButton[];
}

export const SIMULATION_META: Record<SimType, SimulationMeta> = {
  "ester-prep": {
    title: "Điều chế Ethyl Acetate (Phản ứng Ester hóa)",
    explanation:
      "H₂SO₄ đặc vừa đóng vai trò chất xúc tác cho phản ứng ester hóa, vừa hút nước làm cân bằng dịch chuyển mạnh theo chiều thuận tạo nhiều ethyl acetate hơn. Dung dịch NaCl bão hòa làm tăng tỉ trọng pha nước giúp ester dễ dàng tách lớp nổi lên trên.",
    steps: [
      {
        step: 1,
        label: "1. Cho hỗn hợp C₂H₅OH + CH₃COOH + H₂SO₄ vào ống 1",
        activeClass: "bg-accent-soft border-accent text-accent-ink",
      },
      {
        step: 2,
        label: "2. Bật đèn cồn đun cách thủy (65 - 70°C) dẫn hơi sang ống 2",
        activeClass: "bg-phenol-soft border-phenol text-phenol-ink",
      },
      {
        step: 3,
        label: "3. Quan sát: Lớp Ethyl acetate nổi lên trên dung dịch NaCl",
        activeClass: "bg-success-soft border-success text-success-ink",
      },
    ],
  },
  saponification: {
    title: "Xà phòng hóa chất béo & tách xà phòng bằng NaCl",
    explanation:
      "Dung dịch NaCl bão hòa làm giảm độ tan của muối carboxylate (hiệu ứng ion chung và tăng tỉ trọng), khiến xà phòng bị đông kết thành khối nhẹ xốp nổi lên trên mặt dung dịch để dễ dàng vớt và đổ khuôn.",
    steps: [
      {
        step: 1,
        label: "1. Cho dầu ăn / mỡ lợn + dung dịch NaOH vào bát sứ",
        activeClass: "bg-warning-soft border-warning text-warning-ink",
      },
      {
        step: 2,
        label: "2. Đun sôi nhẹ và khuấy đều (thêm nước cất để giữ thể tích)",
        activeClass: "bg-sodium-soft border-sodium text-sodium-ink",
      },
      {
        step: 3,
        label: "3. Rót dung dịch NaCl bão hòa vào: Xà phòng đóng bánh nổi lên",
        activeClass: "bg-success-soft border-success text-success-ink",
      },
    ],
  },
  "glucose-tollens": {
    title: "Phản ứng tráng bạc của Glucose với thuốc thử Tollens",
    explanation:
      "Nhóm chức aldehyde (-CH=O) của phân tử Glucose khử phức bạc [Ag(NH₃)₂]⁺ thành kim loại bạc Ag tự do. Khi đun nóng nhẹ và giữ yên ống nghiệm, lớp bạc sinh ra bám đều trên bề mặt thủy tinh tạo thành lớp gương sáng.",
    steps: [
      {
        step: 1,
        label: "1. Chuẩn bị dung dịch AgNO₃ + NH₃ + Glucose trong ống nghiệm",
        activeClass: "bg-accent-soft border-accent text-accent-ink",
      },
      {
        step: 2,
        label: "2. Nhúng vào cốc nước nóng 70°C: Bám lớp gương bạc sáng bóng",
        activeClass: "bg-copper-soft border-copper text-copper-ink",
      },
    ],
  },
  "starch-iodine": {
    title: "Phản ứng màu giữa hồ tinh bột & Iodine (Thuận nghịch theo nhiệt độ)",
    explanation:
      "Phân tử amylose có cấu trúc xoắn ốc dạng lò xo. Phân tử I₂ bị giữ chặt trong lòng ống xoắn tạo phức màu xanh tím. Khi đun nóng, chuyển động nhiệt làm đứt gãy cấu trúc xoắn giải phóng I₂ làm mất màu; để nguội thì xoắn lại và xanh tím trở lại.",
    steps: [
      {
        step: 2,
        label: "1. Nhỏ 2 giọt Iodine vào hồ tinh bột: Chuyển màu xanh tím",
        activeClass: "bg-accent-soft border-accent text-accent-ink",
        compact: true,
      },
      {
        step: 3,
        label: "2. Đun nóng trên ngọn đèn cồn: Màu xanh tím biến mất",
        activeClass: "bg-phenol-soft border-phenol text-phenol-ink",
        compact: true,
      },
      {
        step: 4,
        label: "3. Để nguội ống nghiệm: Màu xanh tím xuất hiện trở lại",
        activeClass: "bg-success-soft border-success text-success-ink",
        compact: true,
      },
    ],
  },
  "biuret-protein": {
    title: "Phản ứng màu Biuret của Peptide/Protein với CuSO₄",
    explanation:
      "Hai hay nhiều liên kết peptide (-CO-NH-) ở các chuỗi liền kề nhau phối trí với ion Cu²⁺ trong môi trường kiềm mạnh tạo thành phức chất màu tím đặc trưng. Đây là phản ứng định tính đặc trưng của protein.",
    steps: [
      {
        step: 1,
        label: "1. Lòng trắng trứng (Albumin) + dung dịch NaOH",
        activeClass: "bg-subtle border-line-strong text-ink",
      },
      {
        step: 2,
        label: "2. Nhỏ 2-3 giọt CuSO₄ 2%: Tạo phức chất màu tím đặc trưng",
        activeClass: "bg-accent-soft border-accent text-accent-ink",
      },
    ],
  },
  electrolysis: {
    title: "Bình điện phân dung dịch CuSO₄ (Bám Cu đỏ & sủi khí O₂)",
    explanation:
      "Dưới tác dụng của dòng điện một chiều, ion Cu²⁺ di chuyển về cực âm (Cathode) nhận 2e tạo Cu kim loại bám màu đỏ. Nước tại cực dương (Anode) nhường electron bị oxi hóa tạo khí O₂ bay lên và ion H⁺ làm dung dịch có tính acid mạnh.",
    steps: [
      {
        step: 1,
        label: "1. Ban đầu: Dung dịch CuSO₄ xanh lam đậm (Chưa cấp điện)",
        activeClass: "bg-accent-soft border-accent text-accent-ink",
        compact: true,
      },
      {
        step: 2,
        label: "2. Bật nguồn điện DC: Anode sủi khí O₂ ↑, Cathode bám Cu đỏ",
        activeClass: "bg-warning-soft border-warning text-warning-ink",
        compact: true,
      },
      {
        step: 3,
        label: "3. Cu²⁺ điện phân hết: Dung dịch H₂SO₄ trong suốt không màu",
        activeClass: "bg-success-soft border-success text-success-ink",
        compact: true,
      },
    ],
  },
  galvanic: {
    title: "Pin điện hóa Galvani Zn - Cu (Sức điện động E° = 1.10 V)",
    explanation:
      "Thanh Zn có tính khử mạnh hơn Cu nên nhường 2e tạo Zn²⁺ đi vào dung dịch. Các electron chạy qua dây dẫn làm kim vôn kế lệch 1.10 V sang cực Cu, tại đó Cu²⁺ nhận electron bám thành kim loại Cu đỏ. Cầu muối KCl chuyển ion Cl⁻ sang cốc Zn và K⁺ sang cốc Cu để trung hòa điện tích.",
    steps: [
      {
        step: 1,
        label: "1. Mạch hở: Chưa cắm cầu muối, Vôn kế đo được 0.00 V",
        activeClass: "bg-subtle border-line-strong text-ink",
      },
      {
        step: 2,
        label: "2. Đóng mạch điện qua cầu muối KCl: Sức điện động E° = 1.10 V",
        activeClass: "bg-warning-soft border-warning text-warning-ink",
      },
    ],
  },
  equilibrium: {
    title: "Chuyển dịch cân bằng Le Chatelier: Khí NO₂ (Nâu đỏ) ⇌ N₂O₄ (Không màu)",
    explanation:
      "Phản ứng 2NO₂ (nâu đỏ) ⇌ N₂O₄ (không màu) có ΔᵣH° < 0 (chiều thuận là tỏa nhiệt). Khi hạ nhiệt độ (nước đá), cân bằng dịch chuyển theo chiều tỏa nhiệt để chống lại sự giảm nhiệt ⇒ tạo N₂O₄ không màu. Khi tăng nhiệt độ, cân bằng dịch chuyển theo chiều thu nhiệt ⇒ tạo nhiều NO₂ màu nâu đỏ đậm.",
    steps: [
      {
        step: 1,
        label: "1. Ở 25°C: Khí trong ống nghiệm có màu nâu đỏ vừa phải",
        activeClass: "bg-warning-soft border-warning text-warning-ink",
        compact: true,
      },
      {
        step: 2,
        label: "2. Ngâm nước đá lạnh (0°C): Cân bằng tỏa nhiệt, khí mất màu",
        activeClass: "bg-accent-soft border-accent text-accent-ink",
        compact: true,
      },
      {
        step: 3,
        label: "3. Ngâm nước nóng (80°C): Cân bằng thu nhiệt, màu nâu đỏ đậm",
        activeClass: "bg-phenol-soft border-phenol text-phenol-ink",
        compact: true,
      },
    ],
  },
  general: {
    title: "Mô phỏng ống nghiệm thí nghiệm hóa học",
    explanation:
      "Quan sát sự biến đổi chất, màu sắc dung dịch và tạo sản phẩm mới theo tiến trình phản ứng hóa học.",
  },
};
