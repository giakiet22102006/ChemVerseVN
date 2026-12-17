import { PrismaClient, QuestionType, Topic } from "@prisma/client";

export interface LessonGlossaryItem {
  old: string;
  iupac: string;
  pronunciation: string;
}

export interface LessonSeedInput {
  topicCode: string;
  title: string;
  slug: string;
  summary: string;
  contentMarkdown: string;
  keyEquations: string[];
  iupacGlossary: LessonGlossaryItem[];
  conservationTips: string[];
  durationMinutes: number;
  orderIndex: number;
}

export interface StandaloneMcqSeedInput {
  topicCode: string;
  orderIndex: number;
  cognitiveLevel: "NHAN_BIET" | "THONG_HIEU" | "VAN_DUNG";
  stem: string;
  options: { A: string; B: string; C: string; D: string };
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  conservationMethod: string;
  commonMisconception: string;
}

/**
 * 9 bài giảng chuẩn GDPT 2018 + Danh pháp IUPAC mới cho 9 chuyên đề chưa có bài giảng,
 * với slug khớp chuẩn hàm `resolveSimType()` trong `src/app/student/learn/[slug]/_data/types.ts`.
 */
export const NEW_CURRICULUM_LESSONS: readonly LessonSeedInput[] = [
  {
    topicCode: "CHEM10-CH1-ATOM",
    title: "Bài 1: Cấu tạo nguyên tử, Orbital nguyên tử (AO) & Quy luật Bảng tuần hoàn",
    slug: "cau-tao-nguyen-tu-orbital-va-bang-tuan-hoan-lop-10",
    summary:
      "Nắm vững thành phần hạt nhân (p, n, e), hình dạng orbital s/p, quy tắc viết cấu hình electron và xu hướng biến đổi tuần hoàn bán kính, độ âm điện, tính kim loại - phi kim.",
    contentMarkdown: `### 1. Thành phần nguyên tử và Đồng vị (Isotopes)
- Nguyên tử gồm **hạt nhân** mang điện tích dương (chứa **proton** $p$ mang điện $+1$ và **neutron** $n$ không mang điện) và **vỏ nguyên tử** chứa **electron** ($e$) mang điện $-1$.
- Trong nguyên tử trung hòa về điện: $Z = P = E$, số khối $A = Z + N$. Kí hiệu nguyên tử: $\\ce{^{A}_{Z}X}$.
- **Nguyên tử khối trung bình** của nguyên tố có nhiều đồng vị:
  $$\\overline{A} = \\frac{A_1 \\cdot x_1 + A_2 \\cdot x_2 + \\dots + A_k \\cdot x_k}{100}$$
  Ví dụ với Chlorine ($75,77\\%\\;\\ce{^{35}_{17}Cl}$ và $24,23\\%\\;\\ce{^{37}_{17}Cl}$): $\\overline{A}_{\\ce{Cl}} \\approx 35,48\\text{ u}$.

### 2. Orbital nguyên tử (AO) và Cấu hình Electron
- **Orbital nguyên tử (AO)** là khu vực không gian xung quanh hạt nhân mà tại đó xác suất có mặt electron là lớn nhất (khoảng $90\\%$).
  + AO $s$ có dạng hình cầu; các AO $p_x, p_y, p_z$ có dạng hình số $8$ nổi định hướng theo 3 trục tọa độ.
- **Nguyên lí vững bền & Quy tắc Hund**: Electron điền vào các phân lớp theo thứ tự mức năng lượng tăng dần ($1s \\to 2s \\to 2p \\to 3s \\to 3p \\to 4s \\to 3d \\dots$), tối đa $2$ electron ghép đôi ngược chiều spin trong mỗi AO.
  + Ví dụ cấu hình electron của **Iron ($Z = 26$)**: $\\ce{1s^2 2s^2 2p^6 3s^2 3p^6 3d^6 4s^2}$ (viết gọn: $[\\ce{Ar}]3d^6 4s^2$).
  + Khi tạo ion $\\ce{Fe^{2+}}$ và $\\ce{Fe^{3+}}$, nguyên tử nhường electron ở phân lớp ngoài cùng $4s$ trước:
    $$\\ce{Fe([Ar]3d^6 4s^2) -> Fe^{2+}([Ar]3d^6) + 2e} \\quad ; \\quad \\ce{Fe^{2+}([Ar]3d^6) -> Fe^{3+}([Ar]3d^5) + 1e}$$

### 3. Quy luật biến đổi tuần hoàn trong Bảng tuần hoàn
- **Trong một chu kì** (từ trái sang phải, $Z$ tăng): số lớp electron không đổi, lực hút hạt nhân tăng $\\Rightarrow$ **bán kính nguyên tử giảm**, **độ âm điện và tính phi kim tăng**, **tính kim loại giảm**.
- **Trong một nhóm A** (từ trên xuống dưới, $Z$ tăng): số lớp electron tăng $\\Rightarrow$ **bán kính nguyên tử tăng**, **tính kim loại tăng**, **độ âm điện và tính phi kim giảm**.
- Công thức oxide cao nhất của nguyên tố nhóm $n\\text{A}$ là $\\ce{R2O_n}$ (với $n$ lẻ) hoặc $\\ce{RO_{n/2}}$ (với $n$ chẵn); tính acid của oxide và hydroxide tương ứng tăng dần từ trái sang phải trong chu kì:
  $$\\ce{NaOH} \\text{ (base mạnh)} \\to \\ce{Mg(OH)2} \\to \\ce{Al(OH)3} \\text{ (lưỡng tính)} \\to \\ce{H2SiO3} \\to \\ce{H3PO4} \\to \\ce{H2SO4} \\to \\ce{HClO4} \\text{ (acid mạnh nhất)}$$`,
    keyEquations: [
      "\\ce{^{A}_{Z}X}: A = Z + N,\\; P = E = Z",
      "\\ce{Fe([Ar]3d^6 4s^2) -> Fe^{2+}([Ar]3d^6) + 2e}",
      "\\ce{Fe([Ar]3d^6 4s^2) -> Fe^{3+}([Ar]3d^5) + 3e}",
      "\\ce{Na2O + H2O -> 2NaOH}",
      "\\ce{Cl2O7 + H2O -> 2HClO4}",
    ],
    iupacGlossary: [
      { old: "Natri", iupac: "Sodium (Na)", pronunciation: "/ˈsoʊdiəm/" },
      { old: "Clo", iupac: "Chlorine (Cl)", pronunciation: "/ˈklɔːriːn/" },
      { old: "Đồng vị", iupac: "Isotope", pronunciation: "/ˈaɪsətoʊp/" },
      { old: "Obitan nguyên tử", iupac: "Atomic Orbital (AO)", pronunciation: "/əˈtɒmɪk ˈɔːrbɪtəl/" },
    ],
    conservationTips: [
      "Tổng số hạt trong nguyên tử: S = 2Z + N. Với các nguyên tố bền (Z <= 82), luôn có bất đẳng thức vàng: 1 <= N/Z <= 1,5 => S/3,5 <= Z <= S/3.",
      "Khi viết cấu hình electron của nguyên tử d (như Fe, Cu, Cr), luôn điền 4s trước 3d nhưng khi viết cấu hình theo lớp và khi tách electron tạo cation thì 4s nằm ngoài nên mất trước!",
    ],
    durationMinutes: 45,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM10-CH2-BOND",
    title: "Bài 1: Liên kết Ion, Liên kết Cộng hóa trị, Liên kết Hydrogen & Tương tác van der Waals",
    slug: "lien-ket-ion-cong-hoa-tri-va-lien-ket-hydrogen-lop-10",
    summary:
      "Áp dụng quy tắc Octet, phân loại liên kết dựa vào hiệu độ âm điện, phân biệt liên kết σ và π, giải thích nhiệt độ sôi cao bất thường nhờ liên kết hydrogen.",
    contentMarkdown: `### 1. Quy tắc Octet và Liên kết Ion
- **Quy tắc Octet**: Trong phản ứng hóa học, các nguyên tử nguyên tố nhóm A có xu hướng đạt cấu hình electron bền vững của khí hiếm gần nhất ($8$ electron lớp ngoài cùng, riêng Helium là $2$).
- **Liên kết ion** hình thành do lực hút tĩnh điện giữa các ion mang điện tích trái dấu (thường giữa kim loại điển hình và phi kim điển hình, hiệu độ âm điện $\\Delta \\chi \\ge 1,7$).
  $$\\ce{Na -> Na+ + 1e} \\quad ; \\quad \\ce{Cl + 1e -> Cl-} \\quad \\Rightarrow \\quad \\ce{Na+ + Cl- -> NaCl}$$
- Hợp chất ion tồn tại dạng **tinh thể ion**, có nhiệt độ nóng chảy và nhiệt độ sôi cao, dẫn điện khi nóng chảy hoặc tan trong nước.

### 2. Liên kết Cộng hóa trị (Covalent Bond)
- Hình thành giữa các nguyên tử phi kim bằng sự góp chung một hay nhiều cặp electron:
  + $0 \\le \\Delta \\chi < 0,4$: **Liên kết cộng hóa trị không cực** (ví dụ: $\\ce{H2}$, $\\ce{Cl2}$, $\\ce{N2}$, $\\ce{CH4}$).
  + $0,4 \\le \\Delta \\chi < 1,7$: **Liên kết cộng hóa trị có cực** (ví dụ: $\\ce{HCl}$, $\\ce{H2O}$, $\\ce{NH3}$).
- **Liên kết $\\sigma$ (xen phủ trục)** bền hơn **liên kết $\\pi$ (xen phủ bên)**:
  + Liên kết đơn gồm $1\\sigma$; liên kết đôi gồm $1\\sigma + 1\\pi$; liên kết ba (như trong $\\ce{N#N}$) gồm $1\\sigma + 2\\pi$.
- **Liên kết cho - nhận** là trường hợp đặc biệt của liên kết cộng hóa trị mà cặp electron chung chỉ do một nguyên tử đóng góp (ví dụ ion ammonium $\\ce{NH4+}$: $\\ce{NH3 + H+ -> NH4+}$).

### 3. Liên kết Hydrogen và Tương tác van der Waals
- **Liên kết hydrogen** là lực hút tĩnh điện yếu giữa nguyên tử H linh động (gắn trực tiếp với nguyên tử có độ âm điện lớn và bán kính nhỏ là $\\ce{F, O, N}$) với cặp electron hóa trị riêng của nguyên tử $\\ce{F, O, N}$ ở phân tử khác:
  $$\\ce{H-O-H ... OH2} \\quad ; \\quad \\ce{C2H5-O-H ... OH2}$$
- Nhờ có liên kết hydrogen liên phân tử nên $\\ce{H2O}$, $\\ce{HF}$, $\\ce{NH3}$, ethanol ($\\ce{C2H5OH}$) và ethanoic acid ($\\ce{CH3COOH}$) có **nhiệt độ sôi cao bất thường** và tan tốt trong nước.
- **Tương tác van der Waals** tồn tại giữa mọi phân tử, tăng khi phân tử khối và kích thước phân tử tăng (giải thích nhiệt độ sôi tăng dần từ $\\ce{F2 < Cl2 < Br2 < I2}$).`,
    keyEquations: [
      "\\ce{2Na(s) + Cl2(g) -> 2NaCl(s)}",
      "\\ce{NH3 + H+ -> NH4+}",
      "\\ce{H2O + H+ -> H3O+}",
      "\\ce{H-F ... H-F ... H-F}",
    ],
    iupacGlossary: [
      { old: "Muối ăn / Natri clorua", iupac: "Sodium chloride (NaCl)", pronunciation: "/ˈsoʊdiəm ˈklɔːraɪd/" },
      { old: "Liên kết hiđro", iupac: "Hydrogen bond", pronunciation: "/ˈhaɪdrədʒən bɒnd/" },
      { old: "Hiđro clorua", iupac: "Hydrogen chloride (HCl)", pronunciation: "/ˈhaɪdrədʒən ˈklɔːraɪd/" },
      { old: "Quy tắc bát tử", iupac: "Octet rule", pronunciation: "/ɒkˈtɛt ruːl/" },
    ],
    conservationTips: [
      "Mẹo so sánh nhanh nhiệt độ sôi các chất hữu cơ cùng phân tử khối xấp xỉ: Carboxylic acid > Alcohol > Aldehyde/Ketone/Ester > Hydrocarbon (do độ bền liên kết hydrogen).",
      "Phân tử có liên kết phân cực NHƯNG cấu trúc đối xứng hoàn toàn (như CO2 thẳng, CH4 tứ diện đều, BF3 tam giác đều) thì cả phân tử KHÔNG phân cực!",
    ],
    durationMinutes: 45,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM10-CH4-KINETICS",
    title: "Bài 1: Tốc độ phản ứng hóa học, Hệ số Van't Hoff & Thăng bằng Electron Oxi hóa - Khử",
    slug: "toc-do-phan-ung-va-thang-bang-oxi-hoa-khu-lop-10",
    summary:
      "Vận dụng định luật tác dụng khối lượng, quy tắc Van't Hoff, 5 yếu tố ảnh hưởng đến tốc độ phản ứng và 4 bước lập phương trình oxi hóa - khử bằng phương pháp thăng bằng electron.",
    contentMarkdown: `### 1. Tốc độ phản ứng và Định luật Tác dụng Khối lượng
- **Tốc độ trung bình** của phản ứng $\\ce{aA + bB -> cC + dD}$:
  $$\\bar{v} = -\\frac{1}{a}\\frac{\\Delta C_A}{\\Delta t} = -\\frac{1}{b}\\frac{\\Delta C_B}{\\Delta t} = \\frac{1}{c}\\frac{\\Delta C_C}{\\Delta t} = \\frac{1}{d}\\frac{\\Delta C_D}{\\Delta t}$$
- **Định luật tác dụng khối lượng** (cho phản ứng sơ cấp/đơn giản):
  $$v = k \\cdot C_A^a \\cdot C_B^b$$
  Trong đó $k$ là **hằng số tốc độ phản ứng**, chỉ phụ thuộc vào **bản chất chất phản ứng** và **nhiệt độ** (không phụ thuộc nồng độ).

### 2. Năm yếu tố ảnh hưởng đến Tốc độ phản ứng & Quy tắc Van't Hoff
1. **Nồng độ**: Tăng nồng độ $\\Rightarrow$ tăng số va chạm hiệu quả $\\Rightarrow$ tốc độ tăng.
2. **Áp suất** (đối với chất khí): Tăng áp suất làm tăng nồng độ khí $\\Rightarrow$ tốc độ tăng.
3. **Nhiệt độ**: Theo **quy tắc Van't Hoff**, khi tăng nhiệt độ thêm $10^\\circ\\text{C}$, tốc độ phản ứng tăng lên $\\gamma$ lần ($\\gamma \\in [2; 4]$):
   $$\\frac{v_{t_2}}{v_{t_1}} = \\gamma^{\\frac{t_2 - t_1}{10}}$$
4. **Diện tích bề mặt tiếp xúc**: Nghiền nhỏ chất rắn (ví dụ $\\ce{CaCO3}$ dạng bột phản ứng với $\\ce{HCl}$ nhanh hơn dạng viên) $\\Rightarrow$ tăng tốc độ.
5. **Chất xúc tác**: Làm **giảm năng lượng hoạt hóa ($E_a$)** của phản ứng nên tăng tốc độ mạnh mẽ, nhưng không bị tiêu hao sau phản ứng (ví dụ $\\ce{MnO2}$ xúc tác phân hủy $\\ce{H2O2}$):
   $$\\ce{2H2O2 ->[MnO2] 2H2O + O2 ^}$$

### 3. Phản ứng Oxi hóa - Khử & Phương pháp Thăng bằng Electron
- **Khử cho — O nhận**: Chất khử nhường electron (số oxi hóa tăng), chất oxi hóa nhận electron (số oxi hóa giảm).
- **Bảo toàn electron**: Tổng số mol electron chất khử nhường luôn bằng tổng số mol electron chất oxi hóa nhận:
  $$\\sum n_{e\\text{ nhường}} = \\sum n_{e\\text{ nhận}}$$
- Ví dụ cân bằng phản ứng giữa Copper và dung dịch Nitric acid loãng:
  $$\\ce{3Cu + 8HNO3(loãng) -> 3Cu(NO3)2 + 2NO ^ + 4H2O}$$
  Hoặc phản ứng chuẩn độ Iron(II) sulfate bằng Potassium permanganate trong môi trường Sulfuric acid:
  $$\\ce{10FeSO4 + 2KMnO4 + 8H2SO4 -> 5Fe2(SO4)3 + K2SO4 + 2MnSO4 + 8H2O}$$`,
    keyEquations: [
      "\\ce{CaCO3(s) + 2HCl(aq) -> CaCl2(aq) + CO2(g) ^ + H2O(l)}",
      "\\ce{2H2O2(aq) ->[MnO2] 2H2O(l) + O2(g) ^}",
      "\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}",
      "\\ce{10FeSO4 + 2KMnO4 + 8H2SO4 -> 5Fe2(SO4)3 + K2SO4 + 2MnSO4 + 8H2O}",
    ],
    iupacGlossary: [
      { old: "Mangan đioxit", iupac: "Manganese(IV) oxide (MnO2)", pronunciation: "/ˈmæŋɡəniːz fɔːr ˈɒksaɪd/" },
      { old: "Kali pemanganat", iupac: "Potassium permanganate (KMnO4)", pronunciation: "/pəˈtæsiəm pərˈmæŋɡəneɪt/" },
      { old: "Nước oxi già", iupac: "Hydrogen peroxide (H2O2)", pronunciation: "/ˈhaɪdrədʒən pəˈrɒksaɪd/" },
      { old: "Năng lượng hoạt hóa", iupac: "Activation energy (Ea)", pronunciation: "/ˌæktɪˈveɪʃən ˈɛnərdʒi/" },
    ],
    conservationTips: [
      "Với quy tắc Van't Hoff, chú ý đề hỏi TỐC ĐỘ phản ứng tăng lên γ^((t2-t1)/10) lần, còn THỜI GIAN hoàn thành phản ứng lại GIẢM đi đúng bấy nhiêu lần!",
      "Khi tính tốc độ trung bình từ đồ thị nồng độ - thời gian, đừng quên chia cho hệ số tỉ lượng (a, b, c, d) trong phương trình hóa học.",
    ],
    durationMinutes: 50,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM11-CH1-EQUIL",
    title: "Bài 1: Cân bằng hóa học, Nguyên lý Le Chatelier & Thuyết Acid - Base Bronsted - Lowry",
    slug: "can-bang-hoa-hoc-le-chatelier-va-acid-base-lop-11",
    summary:
      "Viết biểu thức hằng số cân bằng Kc, dự đoán chiều chuyển dịch cân bằng theo Le Chatelier, xác định cặp acid - base liên hợp và tính pH dung dịch acid/base mạnh.",
    contentMarkdown: `### 1. Phản ứng thuận nghịch và Hằng số cân bằng $K_c$
- **Cân bằng hóa học** là trạng thái của phản ứng thuận nghịch khi **tốc độ phản ứng thuận bằng tốc độ phản ứng nghịch** ($v_t = v_n \\ne 0$). Đây là một **cân bằng động**.
- Với phản ứng thuận nghịch: $\\ce{aA + bB <=> cC + dD}$:
  $$K_c = \\frac{[\\ce{C}]^c [\\ce{D}]^d}{[\\ce{A}]^a [\\ce{B}]^b}$$
  *(Chú ý: Không đưa nồng độ chất rắn vào biểu thức $K_c$; $K_c$ chỉ phụ thuộc vào bản chất phản ứng và **nhiệt độ**).*

### 2. Nguyên lý chuyển dịch cân bằng Le Chatelier
Khi một hệ đang ở trạng thái cân bằng chịu tác động từ bên ngoài (biến đổi **nồng độ**, **nhiệt độ**, **áp suất**), cân bằng sẽ chuyển dịch theo chiều **làm giảm tác động bên ngoài đó**:
- **Tăng nhiệt độ** $\\Rightarrow$ chuyển dịch theo chiều **thu nhiệt** ($\\Delta_r H > 0$); **Hạ nhiệt độ** $\\Rightarrow$ chiều **tỏa nhiệt** ($\\Delta_r H < 0$).
- **Tăng áp suất chung** $\\Rightarrow$ chuyển dịch theo chiều **giảm tổng số mol khí**.
- **Chất xúc tác** làm tăng đồng thời tốc độ thuận và nghịch như nhau nên **KHÔNG làm chuyển dịch cân bằng** (chỉ giúp hệ nhanh đạt cân bằng hơn).
- Ví dụ quy trình Haber - Bosch tổng hợp Ammonia:
  $$\\ce{N2(g) + 3H2(g) <=>[Fe, t^\\circ, p] 2NH3(g)} \\quad \\Delta_r H^\\circ_{298} = -91,8\\text{ kJ}$$

### 3. Thuyết Acid - Base Bronsted - Lowry và Thang pH
- **Acid** là chất (hoặc ion) **nhường proton ($\\ce{H+}$)**; **Base** là chất (hoặc ion) **nhận proton ($\\ce{H+}$)**.
  $$\\ce{CH3COOH + H2O <=> CH3COO- + H3O+} \\quad ; \\quad \\ce{NH3 + H2O <=> NH4+ + OH-}$$
  Ion $\\ce{HCO3-}$ và phân tử $\\ce{H2O}$ là các chất **lưỡng tính** vì vừa có thể nhường vừa có thể nhận $\\ce{H+}$.
- Ở $25^\\circ\\text{C}$, tích số ion của nước $K_w = [\\ce{H+}][\\ce{OH-}] = 10^{-14}$:
  $$\\text{pH} = -\\log[\\ce{H+}] \\quad ; \\quad \\text{pOH} = -\\log[\\ce{OH-}] \\quad ; \\quad \\text{pH} + \\text{pOH} = 14$$
  + Môi trường acid: $\\text{pH} < 7$; Trung tính: $\\text{pH} = 7$; Kiềm (base): $\\text{pH} > 7$.`,
    keyEquations: [
      "\\ce{N2(g) + 3H2(g) <=>[Fe, t^\\circ, p] 2NH3(g)}",
      "\\ce{2NO2(g) <=> N2O4(g)}",
      "\\ce{CH3COOH + H2O <=> CH3COO- + H3O+}",
      "\\ce{NH3 + H2O <=> NH4+ + OH-}",
      "\\ce{H+ + OH- -> H2O}",
    ],
    iupacGlossary: [
      { old: "Hằng số cân bằng", iupac: "Equilibrium constant (Kc)", pronunciation: "/ˌiːkwɪˈlɪbriəm ˈkɒnstənt/" },
      { old: "Ion hiđroni", iupac: "Hydronium ion (H3O+)", pronunciation: "/haɪˈdroʊniəm ˈaɪən/" },
      { old: "Chuẩn độ axit - bazơ", iupac: "Acid - base titration", pronunciation: "/ˈæsɪd beɪs taɪˈtreɪʃən/" },
      { old: "Phenolphtalein", iupac: "Phenolphthalein", pronunciation: "/ˌfiːnɒlˈθæliːn/" },
    ],
    conservationTips: [
      "Khi tính pH của dung dịch sau khi trộn acid mạnh và base mạnh: luôn đổi về mol H+ và mol OH-, trừ phần phản ứng (H+ + OH- -> H2O), rồi chia cho TỔNG thể tích dung dịch sau trộn (V1 + V2).",
      "Mẹo chuẩn độ: Tại điểm tương đương giữa acid mạnh đơn chức (HCl) và base mạnh đơn chức (NaOH): C_acid * V_acid = C_base * V_base.",
    ],
    durationMinutes: 50,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM11-CH2-NITRO",
    title: "Bài 1: Nitrogen, Ammonia, Sulfur, Sulfuric Acid & Hiện tượng Mưa acid",
    slug: "nitrogen-ammonia-sulfur-va-hien-tuong-mua-acid-lop-11",
    summary:
      "Giải thích tính trơ của N2, tính base - tính khử của NH3, tính háo nước và oxi hóa mạnh của H2SO4 đặc, cùng cơ chế hình thành mưa acid (SO2, NOx) và hiện tượng phú dưỡng.",
    contentMarkdown: `### 1. Đơn chất Nitrogen ($\\ce{N2}$), Ammonia ($\\ce{NH3}$) & Nitric Acid ($\\ce{HNO3}$)
- Phân tử **Nitrogen ($\\ce{N#N}$)** có liên kết ba rất bền ($E_b = 945\\text{ kJ/mol}$) nên khá trơ về mặt hóa học ở nhiệt độ thường. Khi có tia lửa điện (sấm sét) ở $3000^\\circ\\text{C}$:
  $$\\ce{N2(g) + O2(g) <=>[3000^\\circ\\text{C}] 2NO(g)} \\quad ; \\quad \\ce{2NO(g) + O2(g) -> 2NO2(g)}$$
- **Ammonia ($\\ce{NH3}$)** có cấu trúc chóp tam giác, tan rất tốt trong nước nhờ liên kết hydrogen, có **tính base yếu** (làm quỳ tím ẩm hóa xanh) và **tính khử mạnh**:
  $$\\ce{4NH3 + 5O2 ->[Pt, 850^\\circ\\text{C}] 4NO + 6H2O}$$
- **Nitric acid ($\\ce{HNO3}$)** là acid mạnh và chất oxi hóa rất mạnh; nồng độ ion nitrate ($\\ce{NO3-}$) và phosphate ($\\ce{PO4^{3-}}$) dư thừa từ phân bón gây ra **hiện tượng phú dưỡng (Eutrophication)** ở ao hồ.

### 2. Sulfur ($\\ce{S}$), Sulfur dioxide ($\\ce{SO2}$) & Sulfuric Acid ($\\ce{H2SO4}$)
- **Sulfur dioxide ($\\ce{SO2}$)** có số oxi hóa trung gian $+4$, vừa thể hiện tính oxi hóa (tác dụng $\\ce{H2S}$ tạo $\\ce{S}$ kết tủa vàng) vừa thể hiện tính khử (làm mất màu nước bromine và dung dịch $\\ce{KMnO4}$):
  $$\\ce{SO2 + Br2 + 2H2O -> H2SO4 + 2HBr}$$
- **Sulfuric acid ($\\ce{H2SO4}$)** được sản xuất bằng **phương pháp tiếp xúc** gồm 3 giai đoạn:
  $$\\ce{FeS2 ->[O2, t^\\circ] SO2 ->[O2, V2O5, 450^\\circ\\text{C}] SO3 ->[H2SO4 đặc] H2SO4.nSO3 (oleum) ->[H2O] H2SO4}$$
- **An toàn pha loãng $\\ce{H2SO4}$ đặc**: Luôn rót **từ từ acid đặc vào nước** và khuấy nhẹ (tuyệt đối không làm ngược lại vì acid háo nước, tỏa nhiệt mạnh gây bắn tung tóe).
- Nhận biết ion sulfate ($\\ce{SO4^{2-}}$) bằng dung dịch $\\ce{BaCl2}$ hoặc $\\ce{Ba(OH)2}$ tạo kết tủa trắng $\\ce{BaSO4}$ bền vững không tan trong acid mạnh.

### 3. Hiện tượng Mưa acid (Acid Rain)
- Nước mưa bình thường có $\\text{pH} \\approx 5,6$ do hòa tan $\\ce{CO2}$. Khi khí thải công nghiệp chứa $\\ce{SO2}$ và $\\ce{NO_x}$ bị oxi hóa trong khí quyển rồi hòa tan vào nước mưa sẽ tạo thành $\\ce{H2SO4}$ và $\\ce{HNO3}$, kéo $\\text{pH} < 5,6$, ăn mòn công trình đá vôi ($\\ce{CaCO3}$), kim loại và hủy hoại hệ sinh thái.`,
    keyEquations: [
      "\\ce{N2 + O2 <=>[3000^\\circ\\text{C}] 2NO}",
      "\\ce{4NH3 + 5O2 ->[Pt, t^\\circ] 4NO + 6H2O}",
      "\\ce{4FeS2 + 11O2 ->[t^\\circ] 2Fe2O3 + 8SO2 ^}",
      "\\ce{2SO2 + O2 <=>[V2O5, 450^\\circ\\text{C}] 2SO3}",
      "\\ce{Cu + 2H2SO4(đặc) ->[t^\\circ] CuSO4 + SO2 ^ + 2H2O}",
      "\\ce{Ba^{2+} + SO4^{2-} -> BaSO4 v}",
    ],
    iupacGlossary: [
      { old: "Amoniac", iupac: "Ammonia (NH3)", pronunciation: "/əˈmoʊniə/" },
      { old: "Lưu huỳnh đioxit", iupac: "Sulfur dioxide (SO2)", pronunciation: "/ˈsʌlfər daɪˈɒksaɪd/" },
      { old: "Axit sunfuric", iupac: "Sulfuric acid (H2SO4)", pronunciation: "/sʌlˈfjʊərɪk ˈæsɪd/" },
      { old: "Hiện tượng phú dưỡng", iupac: "Eutrophication", pronunciation: "/juːˌtrɒfɪˈkeɪʃən/" },
    ],
    conservationTips: [
      "Trong chuỗi sản xuất H2SO4 từ quặng pyrite (FeS2): dùng ngay Bảo toàn nguyên tố Sulfur: 1 mol FeS2 -> 2 mol SO2 -> 2 mol H2SO4, không cần viết hết cả 3 phương trình!",
      "Kim loại Fe, Al, Cr bị THỤ ĐỘNG HÓA trong HNO3 đặc nguội và H2SO4 đặc nguội (dùng bồn thép/nhôm chở acid đặc nguội).",
    ],
    durationMinutes: 50,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM12-CH2-CARB",
    title: "Bài 1: Carbohydrate — Glucose, Fructose, Sucrose, Tinh bột & Cellulose",
    slug: "carbohydrate-glucose-fructose-tinh-bot-cellulose-lop-12",
    summary:
      "Phân biệt cấu trúc mạch hở - mạch vòng của monosaccharide, disaccharide, polysaccharide; nắm vững phản ứng tráng bạc Tollens, Cu(OH)2, nước bromine, hồ tinh bột - iodine và lên men rượu.",
    contentMarkdown: `### 1. Phân loại Carbohydrate theo chương trình GDPT 2018
1. **Monosaccharide** (không bị thủy phân): **Glucose** và **Fructose** (đều có CTPT $\\ce{C6H12O6}$, là đồng phân cấu tạo của nhau).
   - Glucose ở dạng mạch hở có $5$ nhóm $-\\ce{OH}$ liền kề và $1$ nhóm aldehyde ($-\\ce{CHO}$); trong dung dịch tồn tại chủ yếu ở dạng vòng 6 cạnh $\\alpha$-glucose và $\\beta$-glucose có nhóm **$-\\ce{OH}$ hemiacetal**.
   - Fructose ở dạng mạch hở là polyhydroxy ketone ($5$ nhóm $-\\ce{OH}$ và $1$ nhóm $\\ce{>C=O}$), trong dung dịch tồn tại dạng vòng 5 hoặc 6 cạnh có nhóm $-\\ce{OH}$ hemiketal.
2. **Disaccharide** (thủy phân tạo 2 monosaccharide): **Sucrose** và **Maltose** ($\\ce{C12H22O11}$).
   - Sucrose tạo từ 1 đơn vị $\\alpha$-glucose và 1 đơn vị $\\beta$-fructose qua liên kết $\\alpha$-1,2-glycoside $\\Rightarrow$ **KHÔNG còn nhóm $-\\ce{OH}$ hemiacetal** nên không mở vòng và **không tráng bạc**.
3. **Polysaccharide**: **Tinh bột** (gồm *amylose* mạch không phân nhánh xoắn lò xo và *amylopectin* mạch phân nhánh, liên kết $\\alpha$-glycoside) và **Cellulose** (mạch không phân nhánh, đơn vị $\\beta$-glucose, mỗi mắt xích có 3 nhóm $-\\ce{OH}$ tự do: $\\ce{[C6H7O2(OH)3]_n}$).

### 2. Các phản ứng đặc trưng hay ra thi THPT 2025
- **Hòa tan $\\ce{Cu(OH)2}$ ở nhiệt độ thường tạo dung dịch phức màu xanh lam**: Glucose, Fructose, Sucrose, Maltose (do có nhiều nhóm $-\\ce{OH}$ liền kề).
- **Phản ứng với thuốc thử Tollens (tráng bạc)**: Glucose, Fructose *(trong môi trường kiềm fructose chuyển hóa thành glucose)* và Maltose đều cho tỉ lệ $1\\text{ mol} \\to 2\\text{ mol }\\ce{Ag}$:
  $$\\ce{HOCH2(CHOH)4CHO + 2[Ag(NH3)2]OH ->[t^\\circ] HOCH2(CHOH)4COONH4 + 2Ag v + 3NH3 + H2O}$$
- **Phân biệt Glucose và Fructose bằng nước Bromine ($\\ce{Br2}$)**: **Chỉ Glucose** làm mất màu nước bromine (vì môi trường trung tính/acid nhẹ không chuyển hóa fructose thành glucose!):
  $$\\ce{HOCH2(CHOH)4CHO + Br2 + H2O -> HOCH2(CHOH)4COOH + 2HBr}$$
- **Lên men rượu Glucose & Thủy phân Polysaccharide**:
  $$\\ce{C6H12O6 ->[enzyme] 2C2H5OH + 2CO2 ^}$$
  $$\\ce{(C6H10O5)_n + nH2O ->[H+ / enzyme] nC6H12O6}$$
- **Nhận biết Hồ tinh bột**: Tạo phức **màu xanh tím** với dung dịch $\\ce{I2}$; khi đun nóng mất màu, để nguội màu xanh tím xuất hiện trở lại.`,
    keyEquations: [
      "\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] C5H11O5COONH4 + 2Ag v + 3NH3 + H2O}",
      "\\ce{C6H12O6 + Br2 + H2O -> C6H12O7 + 2HBr}",
      "\\ce{C6H12O6 ->[enzyme] 2C2H5OH + 2CO2 ^}",
      "\\ce{C12H22O11(sucrose) + H2O ->[H+, t^\\circ] C6H12O6(glucose) + C6H12O6(fructose)}",
      "\\ce{[C6H7O2(OH)3]_n + 3nHNO3 ->[H2SO4 đặc, t^\\circ] [C6H7O2(ONO2)3]_n + 3nH2O}",
    ],
    iupacGlossary: [
      { old: "Glucozơ", iupac: "Glucose (C6H12O6)", pronunciation: "/ˈɡluːkoʊs/" },
      { old: "Fructozơ", iupac: "Fructose (C6H12O6)", pronunciation: "/ˈfrʌktoʊs/" },
      { old: "Saccarozơ", iupac: "Sucrose (C12H22O11)", pronunciation: "/ˈsuːkroʊs/" },
      { old: "Xenlulozơ trinitrat", iupac: "Cellulose trinitrate", pronunciation: "/ˈsɛljʊloʊs traɪˈnaɪtreɪt/" },
    ],
    conservationTips: [
      "BẪY KINH ĐIỂN: Fructose CÓ tráng bạc (trong môi trường kiềm Tollens) nhưng KHÔNG làm mất màu nước Bromine! Luôn dùng dung dịch Br2 để phân biệt Glucose và Fructose.",
      "Sơ đồ nhanh thủy phân Sucrose rồi tráng bạc: 1 mol Sucrose -> 1 mol Glucose + 1 mol Fructose -> 4 mol Ag (dù bản thân Sucrose không tráng bạc trực tiếp).",
    ],
    durationMinutes: 50,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM12-CH3-AMINE",
    title: "Bài 1: Amine, Amino Acid, Peptide & Phản ứng màu Biuret của Protein",
    slug: "amine-amino-acid-peptide-va-phan-ung-biuret-protein-lop-12",
    summary:
      "Gọi tên IUPAC các amine và amino acid, so sánh lực base, giải thích tính lưỡng tính - điện di, viết phản ứng thủy phân peptide và nhận biết protein bằng phản ứng màu biuret.",
    contentMarkdown: `### 1. Amine — Bậc Amine, Danh pháp IUPAC và Lực Base
- **Bậc của amine** bằng số nguyên tử H trong phân tử $\\ce{NH3}$ bị thay thế bởi gốc hydrocarbon:
  + Bậc 1: $\\ce{CH3NH2}$ (**Methanamine** / Methylamine), $\\ce{C6H5NH2}$ (**Benzenamine** / Aniline).
  + Bậc 2: $\\ce{CH3-NH-CH3}$ (**N-methylmethanamine** / Dimethylamine).
  + Bậc 3: $\\ce{(CH3)3N}$ (**N,N-dimethylmethanamine** / Trimethylamine).
- **So sánh lực base**: Các alkylamine có lực base mạnh hơn $\\ce{NH3}$ (làm quỳ tím hóa xanh), còn **Aniline** có lực base rất yếu do cặp electron trên N liên hợp vào vòng benzene (không làm đổi màu quỳ tím):
  $$\\ce{(CH3)2NH > CH3NH2 > NH3 > C6H5NH2}$$
- **Phản ứng đặc trưng của Aniline** với nước bromine tạo kết tủa trắng **2,4,6-tribromoaniline**:
  $$\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v + 3HBr}$$

### 2. Amino Acid — Ion lưỡng cực & Tính lưỡng tính
- Amino acid là hợp chất hữu cơ tạp chức chứa đồng thời nhóm **amino ($-\\ce{NH2}$)** và **carboxyl ($-\\ce{COOH}$)**.
- Ở trạng thái rắn và trong dung dịch trung tính, amino acid tồn tại chủ yếu ở dạng **ion lưỡng cực** ($\\ce{H3N+-CH2-COO-}$) nên là chất rắn kết tinh, nhiệt độ nóng chảy cao, dễ tan trong nước.
- **Đổi màu quỳ tím**:
  + $n_{\\ce{NH2}} = n_{\\ce{COOH}}$ (**Glycine**, **Alanine**, **Valine**): không đổi màu quỳ tím.
  + $n_{\\ce{COOH}} > n_{\\ce{NH2}}$ (**Glutamic acid**, $M = 147$): làm quỳ tím hóa **đỏ nhạt**.
  + $n_{\\ce{NH2}} > n_{\\ce{COOH}}$ (**Lysine**, $M = 146$): làm quỳ tím hóa **xanh**.
- **Tính điện di**: Trong điện trường ở $\\text{pH}$ thích hợp, cation amino acid (trong môi trường acid mạnh) di chuyển về cực âm (cathode), còn anion (trong môi trường kiềm mạnh) di chuyển về cực dương (anode).

### 3. Peptide, Protein & Phản ứng màu Biuret
- **Liên kết peptide** là liên kết $-\\ce{CO-NH}-$ nối hai đơn vị $\\alpha$-amino acid. Một $k$-peptide mạch hở có $k$ gốc $\\alpha$-amino acid và $(k - 1)$ liên kết peptide.
- **Phản ứng màu Biuret**: Các peptide từ **tripeptide trở lên** (có ít nhất $2$ liên kết peptide) và **protein** hòa tan $\\ce{Cu(OH)2}$ trong môi trường kiềm tạo phức **màu tím đặc trưng** *(dipeptide như Gly-Ala KHÔNG có phản ứng màu biuret!)*.
- **Thủy phân $k$-peptide mạch hở** tạo từ các $\\alpha$-amino acid có 1 nhóm $-\\ce{NH2}$ và 1 nhóm $-\\ce{COOH}$ trong $\\ce{NaOH}$:
  $$\\ce{k\\text{-peptide} + k NaOH -> k \\text{ muối Na} + 1 H2O}$$`,
    keyEquations: [
      "\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v + 3HBr}",
      "\\ce{H2N-CH2-COOH + HCl -> ClH3N-CH2-COOH}",
      "\\ce{H2N-CH2-COOH + NaOH -> H2N-CH2-COONa + H2O}",
      "\\ce{Gly-Ala + 2NaOH ->[t^\\circ] Gly-Na + Ala-Na + H2O}",
      "\\ce{Gly-Ala-Val + 2H2O + 3HCl ->[t^\\circ] Gly-HCl + Ala-HCl + Val-HCl}",
    ],
    iupacGlossary: [
      { old: "Metylamin", iupac: "Methanamine / Methylamine (CH3NH2)", pronunciation: "/mɛˈθænəmiːn/" },
      { old: "Anilin", iupac: "Aniline / Benzenamine (C6H5NH2)", pronunciation: "/ˈænɪlɪn/" },
      { old: "Glyxin", iupac: "Glycine / 2-aminoethanoic acid", pronunciation: "/ˈɡlaɪsiːn/" },
      { old: "Alanin", iupac: "Alanine / 2-aminopropanoic acid", pronunciation: "/ˈæləniːn/" },
    ],
    conservationTips: [
      "Bảo toàn khối lượng thủy phân k-peptide (tạo từ các α-amino acid 1 NH2, 1 COOH) bằng NaOH vừa đủ: m_muối = m_peptide + m_NaOH - m_H2O, trong đó n_NaOH = k * n_peptide và n_H2O = 1 * n_peptide!",
      "Mẹo nhớ nhanh phân tử khối 5 α-amino acid trọng tâm: Gly = 75, Ala = 89, Val = 117, Lys = 146, Glu = 147.",
    ],
    durationMinutes: 50,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM12-CH4-POLY",
    title: "Bài 1: Polymer — Phản ứng Trùng hợp, Trùng ngưng & Vật liệu Polymer",
    slug: "polymer-trung-hop-trung-ngung-va-vat-lieu-lop-12",
    summary:
      "Phân biệt cơ chế trùng hợp và trùng ngưng, tính hệ số polymer hóa n, phân loại chất dẻo, vật liệu composite, tơ sợi, cao su và các biện pháp giảm thiểu rác thải nhựa.",
    contentMarkdown: `### 1. Khái niệm và Phương pháp tổng hợp Polymer
- **Polymer** là những hợp chất có phân tử khối rất lớn do nhiều đơn vị nhỏ (**mắt xích**) liên kết với nhau tạo nên. Số mắt xích $n$ gọi là **hệ số polymer hóa** ($n = \\frac{M_{\\text{polymer}}}{M_{\\text{mắt xích}}}$).
- **Phản ứng trùng hợp**: Kết hợp nhiều monomer có liên kết bội ($\\ce{C=C}$) hoặc vòng kém bền (như caprolactam) thành polymer **không giải phóng phân tử nhỏ**:
  $$\\ce{nCH2=CH2 ->[t^\\circ, p, xt] -(CH2-CH2)_n-} \\quad (\\text{Polyethylene - PE})$$
  $$\\ce{nCH2=CHCl ->[t^\\circ, p, xt] -(CH2-CHCl)_n-} \\quad (\\text{Poly(vinyl chloride) - PVC})$$
  $$\\ce{nCH2=CH-CH=CH2 ->[t^\\circ, p, xt] -(CH2-CH=CH-CH2)_n-} \\quad (\\text{Cao su buna})$$
- **Phản ứng trùng ngưng**: Kết hợp các monomer có ít nhất $2$ nhóm chức có khả năng phản ứng tạo polymer **đồng thời giải phóng phân tử nhỏ** (thường là $\\ce{H2O}$):
  $$\\ce{nH2N-(CH2)6-NH2 + nHOOC-(CH2)4-COOH ->[t^\\circ] -(HN-(CH2)6-NH-CO-(CH2)4-CO)_n- + 2nH2O}$$
  *(Sản phẩm là **Poly(hexamethylene adipamide)** — tơ **Nylon-6,6**).*

### 2. Phân loại Vật liệu Polymer trọng tâm
1. **Chất dẻo & Vật liệu Composite**:
   - **PE, PP, PVC, PS, PPF, PMMA (thủy tinh hữu cơ)** được ứng dụng rộng rãi trong bao bì, ống dẫn nước, kính máy bay.
   - **Vật liệu composite** gồm vật liệu nền (polymer) kết hợp với vật liệu cốt (sợi thủy tinh, sợi carbon...) giúp tăng độ bền cơ học và chịu nhiệt.
2. **Tơ sợi**:
   - **Tơ thiên nhiên**: bông, len, tơ tằm.
   - **Tơ bán tổng hợp (nhân tạo)**: **tơ visco**, **tơ cellulose acetate** (chế hóa hóa học từ cellulose tự nhiên).
   - **Tơ tổng hợp**: tơ polyamide (**Nylon-6**, **Nylon-6,6**, **Capron**), tơ polyester (**Lapsan**), tơ **Nitron (Olon)** điều chế bằng trùng hợp acrylonitrile $\\ce{CH2=CH-CN}$.
3. **Cao su**:
   - **Cao su thiên nhiên**: polymer của isoprene (cis-polyisoprene), có tính đàn hồi nhờ cấu trúc mạch xoắn; **lưu hóa cao su** tạo cầu nối disulfide ($-\\ce{S-S}-$) chuyển sang cấu trúc mạng không gian bền nhiệt và đàn hồi hơn.
   - **Cao su tổng hợp**: cao su buna, cao su buna-S (đồng trùng hợp buta-1,3-diene và styrene), cao su buna-N, cao su chloroprene.`,
    keyEquations: [
      "\\ce{nCH2=CH2 ->[t^\\circ, p, xt] -(CH2-CH2)_n-}",
      "\\ce{nCH2=CHCl ->[t^\\circ, p, xt] -(CH2-CHCl)_n-}",
      "\\ce{nCH2=C(CH3)-COOCH3 ->[t^\\circ, p, xt] -(CH2-C(CH3)(COOCH3))_n-}",
      "\\ce{nH2N-(CH2)5-COOH ->[t^\\circ] -(HN-(CH2)5-CO)_n- + nH2O}",
      "\\ce{nCH2=CH-CN ->[t^\\circ, p, xt] -(CH2-CH(CN))_n-}",
    ],
    iupacGlossary: [
      { old: "Polietilen (PE)", iupac: "Polyethylene", pronunciation: "/ˌpɒliˈɛθɪliːn/" },
      { old: "Poli(vinyl clorua) (PVC)", iupac: "Poly(vinyl chloride)", pronunciation: "/ˌpɒli ˈvaɪnəl ˈklɔːraɪd/" },
      { old: "Tơ nilon-6,6", iupac: "Poly(hexamethylene adipamide)", pronunciation: "/ˌpɒli ˌhɛksəˈmɛθɪliːn əˈdɪpəmaɪd/" },
      { old: "Cao su lưu hóa", iupac: "Vulcanized rubber", pronunciation: "/ˈvʌlkənaɪzd ˈrʌbər/" },
    ],
    conservationTips: [
      "BẪY ĐÚNG/SAI: Tơ Nylon-6 có thể điều chế bằng cả TRÙNG NGƯNG (từ ε-aminocaproic acid) lẫn TRÙNG HỢP mở vòng (từ caprolactam); còn tơ Nylon-6,6 và Lapsan chỉ điều chế bằng trùng ngưng!",
      "Chỉ có 2 polymer mạch mạng không gian hay gặp trong đề thi là: Nhựa bakelite (nhựa rezit) và Cao su lưu hóa.",
    ],
    durationMinutes: 45,
    orderIndex: 1,
  },
  {
    topicCode: "CHEM12-CH5-ELEC",
    title: "Bài 1: Pin điện hóa Galvani, Điện phân dung dịch & Định luật Faraday",
    slug: "pin-galvani-va-dien-phan-dung-dich-faraday-lop-12",
    summary:
      "Phân biệt cực Anode/Cathode trong Pin điện hóa và Bình điện phân, tính sức điện động chuẩn E°pin, xác định thứ tự điện phân dung dịch và áp dụng định luật Faraday tính khối lượng chất thoát ra.",
    contentMarkdown: `### 1. Pin điện hóa Galvani (Chuyển hóa năng thành điện năng)
- **Anode (cực âm $-$)**: chứa kim loại có thế điện cực chuẩn $E^\\circ$ **nhỏ hơn** (tính khử mạnh hơn), xảy ra **quá trình oxi hóa** ($\\ce{M -> M^{n+} + ne}$).
- **Cathode (cực dương $+$)**: chứa cặp oxi hóa - khử có $E^\\circ$ **lớn hơn**, xảy ra **quá trình khử** ($\\ce{M^{m+} + me -> M}$).
- **Dòng electron** ở mạch ngoài chạy từ **Anode ($-$) $\\to$ Cathode ($+$)**. **Cầu muối** (chứa $\\ce{KCl}$ hoặc $\\ce{KNO3}$ bão hòa) giúp khép kín mạch điện và trung hòa điện tích hai dung dịch.
- **Sức điện động chuẩn**:
  $$E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} > 0$$

### 2. Điện phân nóng chảy & Điện phân dung dịch (Chuyển điện năng thành hóa năng)
- Trong bình điện phân, dấu điện cực **ngược** với pin Galvani, nhưng bản chất phản ứng **không đổi**:
  + **Cathode (cực âm $-$)** luôn xảy ra **quá trình khử** (ion dương có tính oxi hóa mạnh hơn bị khử trước: $\\ce{Ag+ > Fe^{3+} > Cu^{2+} > H+ > H2O}$; các cation kim loại mạnh từ $\\ce{Al^{3+}}$ trở về trước không bị khử trong dung dịch nước, thay vào đó nước bị khử: $\\ce{2H2O + 2e -> H2 ^ + 2OH-}$).
  + **Anode (cực dương $+$)** luôn xảy ra **quá trình oxi hóa** (anion gốc halide không chứa O bị oxi hóa trước nước: $\\ce{I- > Br- > Cl- > H2O}$; các gốc acid chứa oxygen như $\\ce{SO4^{2-}, NO3-}$ không bị oxi hóa, nước bị oxi hóa: $\\ce{2H2O -> O2 ^ + 4H+ + 4e}$).
- Hai phương trình điện phân kinh điển:
  $$\\ce{2NaCl + 2H2O ->[dpdd, có màng ngăn] 2NaOH + H2 ^ + Cl2 ^}$$
  $$\\ce{2CuSO4 + 2H2O ->[dpdd] 2Cu v + O2 ^ + 2H2SO4}$$

### 3. Định luật Faraday tính lượng chất giải phóng ở điện cực
Số mol electron trao đổi qua bình điện phân trong thời gian $t$ (giây) với cường độ dòng điện không đổi $I$ (Ampe) và hằng số Faraday $F = 96500\\text{ C/mol}$:
$$n_e = \\frac{I \\cdot t}{F} \\quad \\Rightarrow \\quad m = \\frac{A \\cdot I \\cdot t}{n \\cdot F}$$`,
    keyEquations: [
      "\\ce{Zn(s) + Cu^{2+}(aq) -> Zn^{2+}(aq) + Cu(s)}",
      "\\ce{2Al2O3(l) ->[dpnc, Na3AlF6] 4Al(l) + 3O2(g) ^}",
      "\\ce{2NaCl + 2H2O ->[dpdd, màng ngăn] 2NaOH + H2 ^ + Cl2 ^}",
      "\\ce{2CuSO4 + 2H2O ->[dpdd] 2Cu v + O2 ^ + 2H2SO4}",
      "\\ce{2H2O + 2e -> H2 ^ + 2OH-} \\quad ; \\quad \\ce{2H2O -> O2 ^ + 4H+ + 4e}",
    ],
    iupacGlossary: [
      { old: "Pin điện hóa Galvani", iupac: "Galvanic cell / Voltaic cell", pronunciation: "/ɡælˈvænɪk sɛl/" },
      { old: "Bình điện phân", iupac: "Electrolytic cell", pronunciation: "/ɪˌlɛktrəˈlɪtɪk sɛl/" },
      { old: "Sức điện động chuẩn", iupac: "Standard electromotive force (E°cell)", pronunciation: "/ˈstændərd sɛl pəˈtɛnʃəl/" },
      { old: "Đồng(II) sunfat", iupac: "Copper(II) sulfate (CuSO4)", pronunciation: "/ˈkɒpər tuː ˈsʌlfeɪt/" },
    ],
    conservationTips: [
      "Mẹo bất biến nhớ điện cực cho cả Pin lẫn Điện phân: AN-OX (Anode luôn Oxi hóa) và CAT-RED (Cathode luôn Khử). Chỉ có dấu (+/-) là đảo ngược giữa Pin và Điện phân!",
      "Khi điện phân dung dịch CuSO4: dung dịch sinh ra H2SO4 nên pH GIẢM dần; còn khi điện phân dung dịch NaCl có màng ngăn: dung dịch sinh ra NaOH nên pH TĂNG dần.",
    ],
    durationMinutes: 50,
    orderIndex: 1,
  },
] as const;

/**
 * Ngân hàng 52 câu hỏi MCQ luyện tập độc lập (examId = null) phủ đều 13/13 chuyên đề
 * (4 câu / chuyên đề) phục vụ trực tiếp cho tab Kiểm tra nhanh (LessonQuizTab).
 */
export const STANDALONE_TOPIC_MCQS: readonly StandaloneMcqSeedInput[] = [
  // ================= 1. CHEM10-CH1-ATOM (4 câu) =================
  {
    topicCode: "CHEM10-CH1-ATOM",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Nguyên tử **Sodium** ($\\ce{^{23}_{11}Na}$) có số hạt proton, neutron và electron lần lượt là:",
    options: {
      A: "$11$, $12$, $11$",
      B: "$11$, $11$, $12$",
      C: "$12$, $11$, $11$",
      D: "$11$, $23$, $11$",
    },
    correctOption: "A",
    explanation: "Với kí hiệu $\\ce{^{23}_{11}Na}$, ta có $Z = P = E = 11$ và số neutron $N = A - Z = 23 - 11 = 12$.",
    conservationMethod: "Hệ thức cấu tạo nguyên tử: A = Z + N, P = E = Z.",
    commonMisconception: "Nhầm số khối A = 23 là số hạt neutron.",
  },
  {
    topicCode: "CHEM10-CH1-ATOM",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Cấu hình electron ở trạng thái cơ bản của ion $\\ce{Fe^{2+}}$ (biết $Z_{\\ce{Fe}} = 26$) là:",
    options: {
      A: "$[\\ce{Ar}]3d^4 4s^2$",
      B: "$[\\ce{Ar}]3d^6$",
      C: "$[\\ce{Ar}]3d^5$",
      D: "$[\\ce{Ar}]3d^5 4s^1$",
    },
    correctOption: "B",
    explanation: "Nguyên tử $\\ce{Fe}$ ($Z=26$) có cấu hình $[\\ce{Ar}]3d^6 4s^2$. Khi nhường 2 electron tạo $\\ce{Fe^{2+}}$, electron ở phân lớp ngoài cùng $4s^2$ bị tách ra trước $\\Rightarrow [\\ce{Ar}]3d^6$.",
    conservationMethod: "Quy tắc tách electron lớp ngoài cùng trước khi tạo cation kim loại chuyển tiếp.",
    commonMisconception: "Tách nhầm 2 electron ở phân lớp 3d tạo thành [Ar]3d4 4s2.",
  },
  {
    topicCode: "CHEM10-CH1-ATOM",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong cùng một chu kì của Bảng tuần hoàn các nguyên tố hóa học (đi từ trái sang phải theo chiều tăng điện tích hạt nhân), đại lượng nào sau đây **giảm dần**?",
    options: {
      A: "Độ âm điện",
      B: "Tính phi kim",
      C: "Bán kính nguyên tử",
      D: "Hóa trị cao nhất với oxygen của nhóm A",
    },
    correctOption: "C",
    explanation: "Trong cùng một chu kì, các nguyên tố có cùng số lớp electron nhưng điện tích hạt nhân tăng dần, hút vỏ electron mạnh hơn nên **bán kính nguyên tử giảm dần**.",
    conservationMethod: "Quy luật biến đổi tuần hoàn bán kính và độ âm điện theo chu kì.",
    commonMisconception: "Nghĩ rằng Z tăng làm số electron tăng nên bán kính nguyên tử phải tăng.",
  },
  {
    topicCode: "CHEM10-CH1-ATOM",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Trong tự nhiên, nguyên tố **Chlorine** ($\\ce{Cl}$) có hai đồng vị bền là $\\ce{^{35}Cl}$ chiếm $75\\%$ và $\\ce{^{37}Cl}$ chiếm $25\\%$ số nguyên tử. Nguyên tử khối trung bình của Chlorine là:",
    options: {
      A: "$35,50$",
      B: "$36,00$",
      C: "$35,25$",
      D: "$36,50$",
    },
    correctOption: "A",
    explanation: "Áp dụng công thức nguyên tử khối trung bình: $\\overline{A} = \\frac{35 \\times 75 + 37 \\times 25}{100} = \\frac{2625 + 925}{100} = 35,50$.",
    conservationMethod: "Công thức bình quân gia quyền các đồng vị tự nhiên.",
    commonMisconception: "Lấy trung bình cộng giản đơn (35 + 37)/2 = 36 mà bỏ qua tỉ lệ phần trăm đồng vị.",
  },

  // ================= 2. CHEM10-CH2-BOND (4 câu) =================
  {
    topicCode: "CHEM10-CH2-BOND",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Liên kết hóa học trong tinh thể muối ăn **Sodium chloride** ($\\ce{NaCl}$) thuộc loại nào sau đây?",
    options: {
      A: "Liên kết ion",
      B: "Liên kết cộng hóa trị không cực",
      C: "Liên kết cộng hóa trị có cực",
      D: "Liên kết kim loại",
    },
    correctOption: "A",
    explanation: "Hiệu độ âm điện $\\Delta \\chi = 3,16 - 0,93 = 2,23 \\ge 1,7$. Ion $\\ce{Na+}$ và $\\ce{Cl-}$ hút nhau bằng lực tĩnh điện tạo **liên kết ion**.",
    conservationMethod: "Phân loại liên kết bằng bản chất kim loại - phi kim và hiệu độ âm điện.",
    commonMisconception: "Nhầm hợp chất tạo bởi 2 nguyên tố khác nhau luôn là liên kết cộng hóa trị có cực.",
  },
  {
    topicCode: "CHEM10-CH2-BOND",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong phân tử khí **Nitrogen** ($\\ce{N2}$, công thức cấu tạo $\\ce{N#N}$), số liên kết $\\sigma$ và số liên kết $\\pi$ lần lượt là:",
    options: {
      A: "$1$ liên kết $\\sigma$ và $2$ liên kết $\\pi$",
      B: "$2$ liên kết $\\sigma$ và $1$ liên kết $\\pi$",
      C: "$3$ liên kết $\\sigma$ và $0$ liên kết $\\pi$",
      D: "$0$ liên kết $\\sigma$ và $3$ liên kết $\\pi$",
    },
    correctOption: "A",
    explanation: "Một liên kết ba luôn gồm **$1$ liên kết $\\sigma$** (xen phủ trục) và **$2$ liên kết $\\pi$** (xen phủ bên).",
    conservationMethod: "Cấu tạo liên kết đơn (1σ), đôi (1σ + 1π), ba (1σ + 2π).",
    commonMisconception: "Nhầm liên kết ba gồm 3 liên kết π.",
  },
  {
    topicCode: "CHEM10-CH2-BOND",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Ở áp suất $1\\text{ bar}$, nhiệt độ sôi của nước ($\\ce{H2O}$, $100^\\circ\\text{C}$) cao hơn rất nhiều so với $\\ce{H2S}$ ($-60^\\circ\\text{C}$) chủ yếu là do nguyên nhân nào sau đây?",
    options: {
      A: "Phân tử khối của $\\ce{H2O}$ lớn hơn phân tử khối của $\\ce{H2S}$",
      B: "Giữa các phân tử $\\ce{H2O}$ hình thành **liên kết hydrogen** liên phân tử bền vững",
      C: "Trong phân tử $\\ce{H2O}$ có liên kết ion rất bền",
      D: "Tương tác van der Waals của $\\ce{H2O}$ mạnh hơn của $\\ce{H2S}$",
    },
    correctOption: "B",
    explanation: "Oxygen có độ âm điện lớn ($3,44$) và bán kính nhỏ, nên giữa các phân tử $\\ce{H2O}$ tạo mạng lưới **liên kết hydrogen** liên phân tử, làm tăng vọt nhiệt độ sôi.",
    conservationMethod: "Điều kiện hình thành liên kết hydrogen: H gắn với F, O hoặc N.",
    commonMisconception: "Cho rằng liên kết hydrogen là liên kết O-H bên trong phân tử nước.",
  },
  {
    topicCode: "CHEM10-CH2-BOND",
    orderIndex: 4,
    cognitiveLevel: "THONG_HIEU",
    stem: "Phân tử nào sau đây có các liên kết cộng hóa trị phân cực nhưng bản thân **cả phân tử không phân cực** do cấu trúc đối xứng?",
    options: {
      A: "$\\ce{H2O}$",
      B: "$\\ce{NH3}$",
      C: "$\\ce{CO2}$",
      D: "$\\ce{HCl}$",
    },
    correctOption: "C",
    explanation: "Phân tử $\\ce{CO2}$ ($\\ce{O=C=O}$) có cấu trúc đường thẳng đối xứng nên hai vector moment lưỡng cực $\\ce{C=O}$ ngược chiều nhau triệt tiêu hoàn toàn.",
    conservationMethod: "Phân tích hình học phân tử và tổng hợp vector lưỡng cực.",
    commonMisconception: "Thấy liên kết C=O phân cực nên kết luận ngay phân tử CO2 phân cực.",
  },

  // ================= 3. CHEM10-CH1-THERMO (4 câu) =================
  {
    topicCode: "CHEM10-CH1-THERMO",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Giá trị Enthalpy tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$) của đơn chất nào sau đây bằng $0\\text{ kJ/mol}$ ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}$)?",
    options: {
      A: "$\\ce{O2(g)}$",
      B: "$\\ce{O3(g)}$",
      C: "$\\ce{CO2(g)}$",
      D: "$\\ce{H2O(l)}$",
    },
    correctOption: "A",
    explanation: "Đơn chất ở dạng thù hình bền nhất tại điều kiện chuẩn như $\\ce{O2(g)}$, $\\ce{H2(g)}$, $\\ce{C(graphite)}$ luôn có $\\Delta_f H^\\circ_{298} = 0\\text{ kJ/mol}$.",
    conservationMethod: "Quy ước chuẩn về Enthalpy tạo thành chuẩn của đơn chất bền.",
    commonMisconception: "Cho rằng mọi đơn chất (kể cả O3 hay C kim cương) đều có ΔfH°298 = 0.",
  },
  {
    topicCode: "CHEM10-CH1-THERMO",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Phản ứng nhiệt phân đá vôi $\\ce{CaCO3(s) ->[t^\\circ] CaO(s) + CO2(g)}$ có $\\Delta_r H^\\circ_{298} = +178,2\\text{ kJ}$. Kết luận nào sau đây là đúng?",
    options: {
      A: "Phản ứng thu nhiệt; nếu ngừng cung cấp nhiệt thì phản ứng dừng lại",
      B: "Phản ứng tỏa nhiệt mạnh ra môi trường xung quanh",
      C: "Tổng enthalpy của sản phẩm nhỏ hơn tổng enthalpy của chất đầu",
      D: "Phản ứng tự diễn biến mạnh ở nhiệt độ phòng",
    },
    correctOption: "A",
    explanation: "Vì $\\Delta_r H^\\circ_{298} > 0$ nên đây là **phản ứng thu nhiệt**, cần cung cấp nhiệt liên tục để duy trì quá trình nung vôi.",
    conservationMethod: "Dấu biến thiên Enthalpy ΔrH°298 > 0 (thu nhiệt) và < 0 (tỏa nhiệt).",
    commonMisconception: "Nhầm dấu + là tỏa thêm nhiệt ra ngoài.",
  },
  {
    topicCode: "CHEM10-CH1-THERMO",
    orderIndex: 3,
    cognitiveLevel: "VAN_DUNG",
    stem: "Cho $\\Delta_f H^\\circ_{298}$ của $\\ce{CO2(g)} = -393,5\\text{ kJ/mol}$, $\\ce{CaO(s)} = -635,1\\text{ kJ/mol}$, $\\ce{CaCO3(s)} = -1206,9\\text{ kJ/mol}$. Biến thiên enthalpy chuẩn của phản ứng $\\ce{CaO(s) + CO2(g) -> CaCO3(s)}$ là:",
    options: {
      A: "$-178,3\\text{ kJ}$",
      B: "$+178,3\\text{ kJ}$",
      C: "$-1028,6\\text{ kJ}$",
      D: "$+1028,6\\text{ kJ}$",
    },
    correctOption: "A",
    explanation: "$\\Delta_r H^\\circ_{298} = \\Delta_f H^\\circ(\\ce{CaCO3}) - [\\Delta_f H^\\circ(\\ce{CaO}) + \\Delta_f H^\\circ(\\ce{CO2})] = -1206,9 - (-635,1 - 393,5) = -1206,9 + 1028,6 = -178,3\\text{ kJ}$.",
    conservationMethod: "Định luật Hess: ΔrH° = ΣΔfH°(sản phẩm) - ΣΔfH°(chất đầu).",
    commonMisconception: "Trừ ngược chiều lấy chất đầu trừ sản phẩm dẫn đến sai dấu.",
  },
  {
    topicCode: "CHEM10-CH1-THERMO",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Biết năng lượng liên kết $E_{\\ce{H-H}} = 436\\text{ kJ/mol}$, $E_{\\ce{I-I}} = 151\\text{ kJ/mol}$, $E_{\\ce{H-I}} = 299\\text{ kJ/mol}$. Biến thiên enthalpy chuẩn của phản ứng $\\ce{H2(g) + I2(g) -> 2HI(g)}$ là:",
    options: {
      A: "$-11\\text{ kJ}$",
      B: "$+11\\text{ kJ}$",
      C: "$-288\\text{ kJ}$",
      D: "$+288\\text{ kJ}$",
    },
    correctOption: "A",
    explanation: "$\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{chất đầu}) - \\sum E_b(\\text{sản phẩm}) = (436 + 151) - 2 \\times 299 = 587 - 598 = -11\\text{ kJ}$.",
    conservationMethod: "Tính biến thiên Enthalpy theo năng lượng liên kết Eb.",
    commonMisconception: "Quên nhân hệ số 2 cho liên kết H-I ở sản phẩm 2HI.",
  },

  // ================= 4. CHEM10-CH4-KINETICS (4 câu) =================
  {
    topicCode: "CHEM10-CH4-KINETICS",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Vai trò của **chất xúc tác** trong một phản ứng hóa học là gì?",
    options: {
      A: "Làm giảm năng lượng hoạt hóa của phản ứng, giúp phản ứng xảy ra nhanh hơn và không bị tiêu hao sau phản ứng",
      B: "Làm tăng năng lượng hoạt hóa để phản ứng tỏa nhiều nhiệt hơn",
      C: "Làm thay đổi biến thiên enthalpy chuẩn $\\Delta_r H^\\circ_{298}$ của phản ứng",
      D: "Bị tiêu hao hoàn toàn thành sản phẩm mới",
    },
    correctOption: "A",
    explanation: "Chất xúc tác mở ra con đường phản ứng mới có **năng lượng hoạt hóa ($E_a$) thấp hơn**, làm tăng tốc độ phản ứng nhưng giữ nguyên khối lượng và tính chất hóa học sau phản ứng.",
    conservationMethod: "Bản chất động học của chất xúc tác.",
    commonMisconception: "Nghĩ rằng chất xúc tác làm tăng hiệu suất cân bằng hoặc đổi ΔrH.",
  },
  {
    topicCode: "CHEM10-CH4-KINETICS",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Cho phản ứng đơn giản $\\ce{2SO2(g) + O2(g) -> 2SO3(g)}$ có biểu thức tốc độ $v = k \\cdot C_{\\ce{SO2}}^2 \\cdot C_{\\ce{O2}}$. Khi tăng đồng thời nồng độ $\\ce{SO2}$ lên $2$ lần và giữ nguyên nồng độ $\\ce{O2}$, tốc độ phản ứng thay đổi như thế nào?",
    options: {
      A: "Tăng $2$ lần",
      B: "Tăng $4$ lần",
      C: "Tăng $8$ lần",
      D: "Không thay đổi",
    },
    correctOption: "B",
    explanation: "Thay $C'_{\\ce{SO2}} = 2 C_{\\ce{SO2}}$ vào biểu thức tốc độ: $v' = k \\cdot (2C_{\\ce{SO2}})^2 \\cdot C_{\\ce{O2}} = 4v$. Vậy tốc độ tăng $4$ lần.",
    conservationMethod: "Định luật tác dụng khối lượng.",
    commonMisconception: "Quên lũy thừa bậc 2 theo hệ số cân bằng của SO2.",
  },
  {
    topicCode: "CHEM10-CH4-KINETICS",
    orderIndex: 3,
    cognitiveLevel: "VAN_DUNG",
    stem: "Một phản ứng hóa học có hệ số nhiệt độ Van't Hoff $\\gamma = 2$. Khi tăng nhiệt độ từ $20^\\circ\\text{C}$ lên $50^\\circ\\text{C}$ thì tốc độ phản ứng tăng lên bao nhiêu lần?",
    options: {
      A: "$6$ lần",
      B: "$8$ lần",
      C: "$16$ lần",
      D: "$4$ lần",
    },
    correctOption: "B",
    explanation: "Áp dụng quy tắc Van't Hoff: $\\frac{v_{50}}{v_{20}} = 2^{\\frac{50 - 20}{10}} = 2^3 = 8$ lần.",
    conservationMethod: "Quy tắc hệ số nhiệt độ Van't Hoff.",
    commonMisconception: "Nhân nhầm 2 * 3 = 6 thay vì lấy lũy thừa 2^3 = 8.",
  },
  {
    topicCode: "CHEM10-CH4-KINETICS",
    orderIndex: 4,
    cognitiveLevel: "THONG_HIEU",
    stem: "Trong phản ứng oxi hóa - khử: $\\ce{Zn + 2HCl -> ZnCl2 + H2 ^}$, phát biểu nào sau đây đúng?",
    options: {
      A: "$\\ce{Zn}$ là chất khử, bị oxi hóa lên số oxi hóa $+2$",
      B: "$\\ce{Zn}$ là chất oxi hóa, nhận $2$ electron",
      C: "$\\ce{HCl}$ là chất khử vì nhường nguyên tử H",
      D: "Số oxi hóa của Chlorine thay đổi từ $-1$ lên $0$",
    },
    correctOption: "A",
    explanation: "Nguyên tử $\\ce{Zn}$ tăng số oxi hóa từ $0$ lên $+2$ (nhường $2e$) nên $\\ce{Zn}$ là **chất khử** (bị oxi hóa). Ion $\\ce{H+}$ giảm từ $+1$ xuống $0$ là chất oxi hóa.",
    conservationMethod: "Quy tắc Khử cho - O nhận trong phản ứng oxi hóa - khử.",
    commonMisconception: "Đánh tráo khái niệm chất khử với quá trình khử.",
  },

  // ================= 5. CHEM11-CH1-EQUIL (4 câu) =================
  {
    topicCode: "CHEM11-CH1-EQUIL",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Theo thuyết acid - base **Bronsted - Lowry**, trong cân bằng $\\ce{NH3 + H2O <=> NH4+ + OH-}$, chất nào đóng vai trò là **base** ở chiều thuận?",
    options: {
      A: "$\\ce{NH3}$",
      B: "$\\ce{H2O}$",
      C: "$\\ce{NH4+}$",
      D: "Cả $\\ce{NH3}$ và $\\ce{H2O}$",
    },
    correctOption: "A",
    explanation: "Ở chiều thuận, $\\ce{NH3}$ **nhận proton ($\\ce{H+}$)** từ $\\ce{H2O}$ để tạo $\\ce{NH4+}$ nên $\\ce{NH3}$ là **base**, còn $\\ce{H2O}$ nhường $\\ce{H+}$ là acid.",
    conservationMethod: "Thuyết Bronsted - Lowry: Acid cho H+, Base nhận H+.",
    commonMisconception: "Nghĩ rằng base bắt buộc phải có sẵn nhóm -OH trong công thức phân tử.",
  },
  {
    topicCode: "CHEM11-CH1-EQUIL",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Hằng số cân bằng $K_c$ của một phản ứng thuận nghịch ở trạng thái cân bằng chỉ phụ thuộc vào yếu tố nào sau đây?",
    options: {
      A: "Nồng độ ban đầu của chất phản ứng",
      B: "Áp suất chung của bình phản ứng",
      C: "Nhiệt độ và bản chất của phản ứng",
      D: "Chất xúc tác sử dụng trong phản ứng",
    },
    correctOption: "C",
    explanation: "Hằng số cân bằng $K_c$ chỉ phụ thuộc vào **bản chất của phản ứng** và **nhiệt độ**; thay đổi nồng độ, áp suất hay xúc tác không làm thay đổi giá trị $K_c$.",
    conservationMethod: "Tính chất của hằng số cân bằng Kc.",
    commonMisconception: "Nghĩ rằng khi cân bằng chuyển dịch do tăng áp suất thì Kc cũng tăng theo.",
  },
  {
    topicCode: "CHEM11-CH1-EQUIL",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Ở $25^\\circ\\text{C}$, dung dịch $\\ce{NaOH}$ có nồng độ $0,001\\text{ M}$ (điện li hoàn toàn) có giá trị $\\text{pH}$ bằng bao nhiêu?",
    options: {
      A: "$3$",
      B: "$11$",
      C: "$12$",
      D: "$13$",
    },
    correctOption: "B",
    explanation: "$[\\ce{OH-}] = 10^{-3}\\text{ M} \\Rightarrow \\text{pOH} = 3 \\Rightarrow \\text{pH} = 14 - 3 = 11$.",
    conservationMethod: "Hệ thức pH + pOH = 14 ở 25°C.",
    commonMisconception: "Tính trực tiếp -log(0.001) = 3 mà quên đó là pOH chứ không phải pH.",
  },
  {
    topicCode: "CHEM11-CH1-EQUIL",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Trong thí nghiệm chuẩn độ $10,0\\text{ mL}$ dung dịch $\\ce{HCl}$ chưa biết nồng độ bằng dung dịch chuẩn $\\ce{NaOH}$ $0,10\\text{ M}$ (chỉ thị phenolphthalein), thể tích dung dịch $\\ce{NaOH}$ tiêu thụ tại điểm tương đương là $12,5\\text{ mL}$. Nồng độ mol của dung dịch $\\ce{HCl}$ là:",
    options: {
      A: "$0,125\\text{ M}$",
      B: "$0,080\\text{ M}$",
      C: "$0,100\\text{ M}$",
      D: "$0,250\\text{ M}$",
    },
    correctOption: "A",
    explanation: "Tại điểm tương đương: $n_{\\ce{HCl}} = n_{\\ce{NaOH}} \\Rightarrow C_{\\ce{HCl}} \\times 10,0 = 0,10 \\times 12,5 \\Rightarrow C_{\\ce{HCl}} = 0,125\\text{ M}$.",
    conservationMethod: "Định luật đương lượng trong chuẩn độ acid - base.",
    commonMisconception: "Chia ngược 10,0 / 12,5 ra 0,08 M.",
  },

  // ================= 6. CHEM11-CH2-NITRO (4 câu) =================
  {
    topicCode: "CHEM11-CH2-NITRO",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Ở nhiệt độ thường, đơn chất khí **Nitrogen** ($\\ce{N2}$) khá trơ về mặt hóa học là do nguyên nhân nào sau đây?",
    options: {
      A: "Phân tử $\\ce{N2}$ có liên kết ba ($\\ce{N#N}$) với năng lượng liên kết rất lớn",
      B: "Nguyên tử Nitrogen có độ âm điện nhỏ nhất trong chu kì 2",
      C: "Phân tử $\\ce{N2}$ có khối lượng phân tử rất lớn",
      D: "Nguyên tử Nitrogen đã có đủ 8 electron ở lớp ngoài cùng",
    },
    correctOption: "A",
    explanation: "Liên kết ba $\\ce{N#N}$ có năng lượng liên kết tới $945\\text{ kJ/mol}$, rất khó bị phá vỡ ở nhiệt độ thường nên $\\ce{N2}$ rất bền và trơ.",
    conservationMethod: "Mối liên hệ giữa cấu tạo phân tử và tính chất hóa học.",
    commonMisconception: "Nghĩ rằng Nitrogen là khí hiếm giống Argon.",
  },
  {
    topicCode: "CHEM11-CH2-NITRO",
    orderIndex: 2,
    cognitiveLevel: "NHAN_BIET",
    stem: "Hai khí thải công nghiệp nào sau đây là tác nhân chính gây ra **hiện tượng mưa acid** ($\\text{pH} < 5,6$)?",
    options: {
      A: "$\\ce{SO2}$ và $\\ce{NO_x}$",
      B: "$\\ce{N2}$ và $\\ce{O2}$",
      C: "$\\ce{CH4}$ và $\\ce{H2}$",
      D: "$\\ce{Ar}$ và $\\ce{He}$",
    },
    correctOption: "A",
    explanation: "Các khí $\\ce{SO2}$ và $\\ce{NO_x}$ (gồm $\\ce{NO}$, $\\ce{NO2}$) bị oxi hóa và hòa tan vào hơi nước khí quyển tạo $\\ce{H2SO4}$ và $\\ce{HNO3}$ gây mưa acid.",
    conservationMethod: "Hóa học môi trường: cơ chế hình thành mưa acid.",
    commonMisconception: "Nhầm khí nhà kính CH4 hoặc N2 là tác nhân chính gây mưa acid.",
  },
  {
    topicCode: "CHEM11-CH2-NITRO",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Cách pha loãng dung dịch **Sulfuric acid** ($\\ce{H2SO4}$) đặc nào sau đây đảm bảo an toàn trong phòng thí nghiệm?",
    options: {
      A: "Rót từ từ acid $\\ce{H2SO4}$ đặc vào nước và khuấy đều nhẹ nhàng",
      B: "Rót nhanh nước vào bình chứa acid $\\ce{H2SO4}$ đặc",
      C: "Đun sôi nước rồi đổ nhanh acid $\\ce{H2SO4}$ đặc vào",
      D: "Đổ đồng thời nước và acid vào cốc không cần khuấy",
    },
    correctOption: "A",
    explanation: "$\\ce{H2SO4}$ đặc nặng hơn nước và tỏa nhiệt rất mạnh khi hòa tan; rót từ từ acid vào nước giúp acid chìm xuống và phân tán nhiệt đều, tránh sôi bắn nguy hiểm.",
    conservationMethod: "Quy tắc an toàn phòng thí nghiệm hóa học.",
    commonMisconception: "Rót nước vào acid đặc khiến nước sôi tức thời trên bề mặt và bắn acid ra ngoài.",
  },
  {
    topicCode: "CHEM11-CH2-NITRO",
    orderIndex: 4,
    cognitiveLevel: "THONG_HIEU",
    stem: "Kim loại nào sau đây bị **thụ động hóa** (không phản ứng) trong dung dịch $\\ce{H2SO4}$ đặc nguội và $\\ce{HNO3}$ đặc nguội?",
    options: {
      A: "Copper ($\\ce{Cu}$)",
      B: "Aluminium ($\\ce{Al}$)",
      C: "Zinc ($\\ce{Zn}$)",
      D: "Silver ($\\ce{Ag}$)",
    },
    correctOption: "B",
    explanation: "Ba kim loại **$\\ce{Al}$, $\\ce{Fe}$, $\\ce{Cr}$** tạo lớp màng oxide bền bảo vệ nên bị thụ động hóa trong $\\ce{H2SO4}$ đặc nguội và $\\ce{HNO3}$ đặc nguội.",
    conservationMethod: "Tính chất đặc biệt của HNO3 và H2SO4 đặc nguội.",
    commonMisconception: "Nhầm Zn cũng bị thụ động hóa cùng với Al và Fe.",
  },

  // ================= 7. CHEM11-CH6-CARBONYL (4 câu) =================
  {
    topicCode: "CHEM11-CH6-CARBONYL",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Tên gọi theo danh pháp thay thế IUPAC của hợp chất $\\ce{CH3-CH2-CHO}$ là:",
    options: {
      A: "Propanal",
      B: "Ethanal",
      C: "Propanone",
      D: "Propanoic acid",
    },
    correctOption: "A",
    explanation: "Mạch chính gồm 3 nguyên tử C (kể cả C trong nhóm $-\\ce{CHO}$) nên có tên thay thế là **Propanal**.",
    conservationMethod: "Danh pháp thay thế IUPAC cho aldehyde: Tên alkane (bỏ e) + al.",
    commonMisconception: "Quên tính nguyên tử C của nhóm -CHO vào mạch chính nên gọi nhầm là ethanal.",
  },
  {
    topicCode: "CHEM11-CH6-CARBONYL",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Khi khử hoàn toàn **Propanone** ($\\ce{CH3COCH3}$) bằng tác nhân khử $\\ce{NaBH4}$, sản phẩm hữu cơ thu được là:",
    options: {
      A: "Propan-2-ol",
      B: "Propan-1-ol",
      C: "Propanoic acid",
      D: "Propanal",
    },
    correctOption: "A",
    explanation: "Khử ketone luôn cho alcohol bậc hai: $\\ce{CH3COCH3 ->[NaBH4] CH3-CH(OH)-CH3}$ (**Propan-2-ol**).",
    conservationMethod: "Phản ứng khử hợp chất carbonyl: Aldehyde -> alcohol bậc 1; Ketone -> alcohol bậc 2.",
    commonMisconception: "Nhầm sản phẩm khử của ketone là alcohol bậc một (propan-1-ol).",
  },
  {
    topicCode: "CHEM11-CH6-CARBONYL",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Dãy chất nào sau đây đều phản ứng được với dung dịch **Ethanoic acid** ($\\ce{CH3COOH}$)?",
    options: {
      A: "$\\ce{NaOH}$, $\\ce{CaCO3}$, $\\ce{Mg}$",
      B: "$\\ce{Cu}$, $\\ce{NaCl}$, $\\ce{NaOH}$",
      C: "$\\ce{Ag}$, $\\ce{Na2SO4}$, $\\ce{CaCO3}$",
      D: "$\\ce{Cu}$, $\\ce{Ag}$, $\\ce{Au}$",
    },
    correctOption: "A",
    explanation: "$\\ce{CH3COOH}$ có đầy đủ tính chất của một acid: trung hòa base ($\\ce{NaOH}$), đẩy khí $\\ce{CO2}$ khỏi muối carbonate ($\\ce{CaCO3}$) và tác dụng kim loại đứng trước H ($\\ce{Mg}$).",
    conservationMethod: "Tính chất hóa học chung của carboxylic acid.",
    commonMisconception: "Nghĩ rằng acid hữu cơ yếu không tác dụng được với CaCO3.",
  },
  {
    topicCode: "CHEM11-CH6-CARBONYL",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Cho $0,05\\text{ mol}$ **Methanal** ($\\ce{HCHO}$) phản ứng hoàn toàn với lượng dư thuốc thử Tollens đun nóng. Khối lượng kết tủa **Silver** ($\\ce{Ag}$, $M = 108$) thu được là:",
    options: {
      A: "$21,6\\text{ gam}$",
      B: "$10,8\\text{ gam}$",
      C: "$5,4\\text{ gam}$",
      D: "$43,2\\text{ gam}$",
    },
    correctOption: "A",
    explanation: "Riêng $\\ce{HCHO}$ phản ứng với thuốc thử Tollens dư tạo tỉ lệ $1:4$: $n_{\\ce{Ag}} = 4 \\times 0,05 = 0,20\\text{ mol} \\Rightarrow m_{\\ce{Ag}} = 0,20 \\times 108 = 21,6\\text{ gam}$.",
    conservationMethod: "Bảo toàn mol bạc trong phản ứng tráng bạc: 1 HCHO -> 4 Ag.",
    commonMisconception: "Áp dụng nhầm tỉ lệ 1:2 nên chỉ ra 10,8 gam.",
  },

  // ================= 8. CHEM12-CH1-ESTER (4 câu) =================
  {
    topicCode: "CHEM12-CH1-ESTER",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Công thức cấu tạo của ester **Methyl propanoate** là:",
    options: {
      A: "$\\ce{C2H5COOCH3}$",
      B: "$\\ce{CH3COOC2H5}$",
      C: "$\\ce{HCOOC3H7}$",
      D: "$\\ce{C3H7COOCH3}$",
    },
    correctOption: "A",
    explanation: "Gốc methyl là $-\\ce{CH3}$, gốc propanoate (3C) là $\\ce{C2H5COO-}$ $\\Rightarrow \\ce{C2H5COOCH3}$.",
    conservationMethod: "Danh pháp IUPAC ester: [gốc R'] + [gốc acid RCOO-].",
    commonMisconception: "Đếm sai số C của gốc propanoate thành C3H7COO-.",
  },
  {
    topicCode: "CHEM12-CH1-ESTER",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Chất nào sau đây là thành phần chính của **xà phòng** thu được khi xà phòng hóa chất béo bằng dung dịch $\\ce{NaOH}$?",
    options: {
      A: "Muối sodium của acid béo như $\\ce{C17H35COONa}$, $\\ce{C15H31COONa}$",
      B: "Glycerol $\\ce{C3H5(OH)3}$",
      C: "Muối sodium alkylsulfate $\\ce{R-OSO3Na}$",
      D: "Acid béo tự do $\\ce{C17H35COOH}$",
    },
    correctOption: "A",
    explanation: "Xà phòng là hỗn hợp muối sodium hoặc potassium của các acid béo (ví dụ sodium stearate, sodium palmitate). Muối alkylsulfate thuộc nhóm chất giặt rửa tổng hợp.",
    conservationMethod: "Phân biệt xà phòng và chất giặt rửa tổng hợp.",
    commonMisconception: "Nhầm chất giặt rửa tổng hợp với xà phòng truyền thống.",
  },
  {
    topicCode: "CHEM12-CH1-ESTER",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Ester nào sau đây khi thủy phân hoàn toàn trong dung dịch $\\ce{NaOH}$ dư đun nóng **không tạo ra alcohol**?",
    options: {
      A: "Phenyl ethanoate ($\\ce{CH3COOC6H5}$)",
      B: "Ethyl ethanoate ($\\ce{CH3COOC2H5}$)",
      C: "Methyl methanoate ($\\ce{HCOOCH3}$)",
      D: "Methyl propanoate ($\\ce{C2H5COOCH3}$)",
    },
    correctOption: "A",
    explanation: "Ester của phenol $\\ce{CH3COOC6H5}$ phản ứng với $\\ce{NaOH}$ theo tỉ lệ $1:2$ tạo 2 muối ($\\ce{CH3COONa}$, $\\ce{C6H5ONa}$) và $\\ce{H2O}$, không tạo alcohol.",
    conservationMethod: "Nhận diện ester đặc biệt của phenol và vinyl.",
    commonMisconception: "Nghĩ mọi ester thủy phân đều sinh ra alcohol.",
  },
  {
    topicCode: "CHEM12-CH1-ESTER",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Đốt cháy hoàn toàn $0,1\\text{ mol}$ một ester no, đơn chức, mạch hở $X$ thu được $0,3\\text{ mol}$ $\\ce{CO2}$. Công thức phân tử của $X$ là:",
    options: {
      A: "$\\ce{C3H6O2}$",
      B: "$\\ce{C3H4O2}$",
      C: "$\\ce{C4H8O2}$",
      D: "$\\ce{C2H4O2}$",
    },
    correctOption: "A",
    explanation: "Số nguyên tử C trong $X$: $n = \\frac{n_{\\ce{CO2}}}{n_X} = \\frac{0,3}{0,1} = 3$. Ester no, đơn chức, mạch hở có công thức $\\ce{C_nH_{2n}O2} \\Rightarrow \\ce{C3H6O2}$.",
    conservationMethod: "Bảo toàn nguyên tố Carbon xác định công thức phân tử ester.",
    commonMisconception: "Quên công thức chung CnH2nO2 của ester no đơn chức mạch hở.",
  },

  // ================= 9. CHEM12-CH2-CARB (4 câu) =================
  {
    topicCode: "CHEM12-CH2-CARB",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Thuốc thử nào sau đây dùng để phân biệt dung dịch **Glucose** và dung dịch **Fructose** trong phòng thí nghiệm?",
    options: {
      A: "Nước Bromine ($\\ce{Br2}$)",
      B: "Thuốc thử Tollens ($\\ce{[Ag(NH3)2]OH}$)",
      C: "$\\ce{Cu(OH)2}$ trong $\\ce{NaOH}$ ở nhiệt độ thường",
      D: "Dung dịch $\\ce{I2}$",
    },
    correctOption: "A",
    explanation: "Chỉ **Glucose** có nhóm $-\\ce{CHO}$ làm mất màu nước $\\ce{Br2}$ (tạo gluconic acid); **Fructose** không phản ứng với nước $\\ce{Br2}$. Cả hai đều tráng bạc và hòa tan $\\ce{Cu(OH)2}$.",
    conservationMethod: "Phân biệt nhóm aldehyde trong glucose với nhóm ketone trong fructose.",
    commonMisconception: "Dùng thuốc thử Tollens để phân biệt Glucose và Fructose (sai vì cả hai đều tráng bạc!).",
  },
  {
    topicCode: "CHEM12-CH2-CARB",
    orderIndex: 2,
    cognitiveLevel: "NHAN_BIET",
    stem: "Carbohydrate nào sau đây **không tham gia** phản ứng tráng bạc với thuốc thử Tollens nhưng lại hòa tan $\\ce{Cu(OH)2}$ ở nhiệt độ thường tạo dung dịch màu xanh lam?",
    options: {
      A: "Sucrose",
      B: "Glucose",
      C: "Fructose",
      D: "Cellulose",
    },
    correctOption: "A",
    explanation: "**Sucrose** có nhiều nhóm $-\\ce{OH}$ liền kề nên hòa tan $\\ce{Cu(OH)2}$ tạo dung dịch xanh lam, nhưng không có nhóm $-\\ce{OH}$ hemiacetal nên không mở vòng và không tráng bạc.",
    conservationMethod: "Cấu trúc liên kết α-1,2-glycoside của Sucrose.",
    commonMisconception: "Nhầm Sucrose có tham gia phản ứng tráng bạc trực tiếp.",
  },
  {
    topicCode: "CHEM12-CH2-CARB",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Nhỏ vài giọt dung dịch **Iodine ($\\ce{I2}$)** lên mặt cắt củ khoai lang tươi thấy xuất hiện màu xanh tím đặc trưng. Hiện tượng này chứng minh trong khoai lang có chứa:",
    options: {
      A: "Tinh bột",
      B: "Glucose",
      C: "Sucrose",
      D: "Cellulose",
    },
    correctOption: "A",
    explanation: "Thành phần amylose trong **tinh bột** có cấu trúc mạch xoắn hấp phụ phân tử $\\ce{I2}$ tạo hợp chất màu **xanh tím** đặc trưng.",
    conservationMethod: "Phản ứng màu đặc trưng của hồ tinh bột với Iodine.",
    commonMisconception: "Nhầm Cellulose cũng tạo màu xanh tím với Iodine.",
  },
  {
    topicCode: "CHEM12-CH2-CARB",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Thủy phân hoàn toàn $16,2\\text{ gam}$ **Tinh bột** ($\\ce{(C6H10O5)_n}$, $M_{\\text{mắt xích}} = 162$) trong môi trường acid loãng với hiệu suất $80\\%$. Khối lượng **Glucose** ($M = 180$) thu được là:",
    options: {
      A: "$14,4\\text{ gam}$",
      B: "$18,0\\text{ gam}$",
      C: "$12,96\\text{ gam}$",
      D: "$22,5\\text{ gam}$",
    },
    correctOption: "A",
    explanation: "Số mol mắt xích tinh bột $= \\frac{16,2}{162} = 0,1\\text{ mol}$. Với hiệu suất $80\\%$: $n_{\\text{glucose}} = 0,1 \\times 0,8 = 0,08\\text{ mol} \\Rightarrow m_{\\text{glucose}} = 0,08 \\times 180 = 14,4\\text{ gam}$.",
    conservationMethod: "Bảo toàn số mol mắt xích C6 và nhân hiệu suất thủy phân.",
    commonMisconception: "Chia cho hiệu suất 0,8 thay vì nhân với 0,8 khi tính khối lượng sản phẩm.",
  },

  // ================= 10. CHEM12-CH3-AMINE (4 câu) =================
  {
    topicCode: "CHEM12-CH3-AMINE",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Peptide nào sau đây **không** cho phản ứng màu **biuret** (tạo phức màu tím) với $\\ce{Cu(OH)2}$ trong môi trường kiềm?",
    options: {
      A: "$\\ce{Gly-Ala}$",
      B: "$\\ce{Gly-Ala-Val}$",
      C: "$\\ce{Ala-Gly-Gly-Val}$",
      D: "Lòng trắng trứng (Albumin)",
    },
    correctOption: "A",
    explanation: "Phản ứng màu biuret yêu cầu phân tử có **từ 2 liên kết peptide trở lên** (từ tripeptide trở lên). Dipeptide $\\ce{Gly-Ala}$ chỉ có 1 liên kết peptide nên không cho màu tím biuret.",
    conservationMethod: "Điều kiện phản ứng màu Biuret của peptide và protein.",
    commonMisconception: "Nghĩ mọi peptide (kể cả dipeptide) đều cho phản ứng màu biuret.",
  },
  {
    topicCode: "CHEM12-CH3-AMINE",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Để rửa sạch ống nghiệm có dính **Aniline** ($\\ce{C6H5NH2}$ ít tan trong nước), cách làm hiệu quả nhất là tráng bằng dung dịch nào trước khi rửa lại bằng nước sạch?",
    options: {
      A: "Dung dịch $\\ce{HCl}$ loãng",
      B: "Dung dịch $\\ce{NaOH}$ loãng",
      C: "Dung dịch $\\ce{NaCl}$ bão hòa",
      D: "Nước cất lạnh",
    },
    correctOption: "A",
    explanation: "Aniline tác dụng với dung dịch $\\ce{HCl}$ tạo muối **phenylammonium chloride** ($\\ce{C6H5NH3Cl}$) tan tốt trong nước nên dễ dàng rửa trôi.",
    conservationMethod: "Ứng dụng phản ứng acid - base của amine thơm.",
    commonMisconception: "Dùng dung dịch NaOH để rửa Aniline (nhầm với cách rửa Phenol).",
  },
  {
    topicCode: "CHEM12-CH3-AMINE",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Chất nào sau đây có tính **lưỡng tính**, tác dụng được với cả dung dịch $\\ce{HCl}$ và dung dịch $\\ce{NaOH}$?",
    options: {
      A: "Alanine ($\\ce{CH3-CH(NH2)-COOH}$)",
      B: "Methanamine ($\\ce{CH3NH2}$)",
      C: "Aniline ($\\ce{C6H5NH2}$)",
      D: "Ethanoic acid ($\\ce{CH3COOH}$)",
    },
    correctOption: "A",
    explanation: "Alanine chứa đồng thời nhóm $-\\ce{NH2}$ (tính base, tác dụng $\\ce{HCl}$) và nhóm $-\\ce{COOH}$ (tính acid, tác dụng $\\ce{NaOH}$) nên có tính lưỡng tính.",
    conservationMethod: "Cấu tạo tạp chức của amino acid.",
    commonMisconception: "Nhầm amine cũng có tính lưỡng tính như amino acid.",
  },
  {
    topicCode: "CHEM12-CH3-AMINE",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Cho $15,0\\text{ gam}$ **Glycine** ($\\ce{H2N-CH2-COOH}$, $M = 75$) tác dụng hết với dung dịch $\\ce{NaOH}$ dư. Khối lượng muối **Sodium glycinate** ($\\ce{H2N-CH2-COONa}$, $M = 97$) thu được là:",
    options: {
      A: "$19,4\\text{ gam}$",
      B: "$22,3\\text{ gam}$",
      C: "$15,0\\text{ gam}$",
      D: "$9,7\\text{ gam}$",
    },
    correctOption: "A",
    explanation: "Số mol Glycine $= \\frac{15,0}{75} = 0,2\\text{ mol}$. Bảo toàn gốc Gly: $m_{\\text{muối}} = 0,2 \\times 97 = 19,4\\text{ gam}$.",
    conservationMethod: "Bảo toàn mol gốc amino acid (tăng khối lượng 22 g/mol khi thay H bằng Na).",
    commonMisconception: "Tính nhầm phân tử khối muối Gly-Na là 75 + 23 = 98 (quên trừ 1 nguyên tử H).",
  },

  // ================= 11. CHEM12-CH4-POLY (4 câu) =================
  {
    topicCode: "CHEM12-CH4-POLY",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Monomer dùng để trùng hợp tạo ra **Poly(vinyl chloride)** (PVC) là chất nào sau đây?",
    options: {
      A: "$\\ce{CH2=CH-Cl}$ (Vinyl chloride)",
      B: "$\\ce{CH2=CH2}$ (Ethylene)",
      C: "$\\ce{CH2=CH-CH3}$ (Propene)",
      D: "$\\ce{C6H5-CH=CH2}$ (Styrene)",
    },
    correctOption: "A",
    explanation: "Trùng hợp vinyl chloride: $\\ce{nCH2=CHCl ->[t^\\circ, p, xt] -(CH2-CHCl)_n-}$ thu được nhựa PVC.",
    conservationMethod: "Xác định monomer từ mắt xích polymer trùng hợp.",
    commonMisconception: "Nhầm vinyl chloride với allyl chloride (CH2=CH-CH2Cl).",
  },
  {
    topicCode: "CHEM12-CH4-POLY",
    orderIndex: 2,
    cognitiveLevel: "NHAN_BIET",
    stem: "Polymer nào sau đây có cấu trúc mạch **mạng không gian**?",
    options: {
      A: "Cao su lưu hóa",
      B: "Polyethylene (PE)",
      C: "Amylopectin",
      D: "Poly(vinyl chloride) (PVC)",
    },
    correctOption: "A",
    explanation: "**Cao su lưu hóa** (có các cầu nối disulfide $-\\ce{S-S}-$) và nhựa bakelite có cấu trúc mạch mạng không gian; PE và PVC mạch không nhánh; Amylopectin mạch phân nhánh.",
    conservationMethod: "Phân loại cấu trúc mạch polymer: không nhánh, phân nhánh và mạng không gian.",
    commonMisconception: "Nhầm Amylopectin (mạch phân nhánh) thành mạch mạng không gian.",
  },
  {
    topicCode: "CHEM12-CH4-POLY",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Cặp polymer nào sau đây đều được điều chế bằng **phản ứng trùng ngưng**?",
    options: {
      A: "Tơ Nylon-6,6 và Tơ Lapsan",
      B: "Polyethylene (PE) và Tơ Nitron (Olon)",
      C: "Cao su buna và Polypropylene (PP)",
      D: "Poly(methyl methacrylate) và Polystyrene (PS)",
    },
    correctOption: "A",
    explanation: "Tơ **Nylon-6,6** (từ hexamethylenediamine + adipic acid) và **Tơ Lapsan** (từ ethylene glycol + terephthalic acid) đều được tổng hợp bằng phản ứng trùng ngưng giải phóng $\\ce{H2O}$.",
    conservationMethod: "Phân biệt polymer trùng hợp và polymer trùng ngưng.",
    commonMisconception: "Nhầm Tơ Nitron (trùng hợp CH2=CH-CN) là polymer trùng ngưng.",
  },
  {
    topicCode: "CHEM12-CH4-POLY",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Một đoạn mạch **Polyethylene** ($\\ce{-(CH2-CH2)_n-}$, $M_{\\text{mắt xích}} = 28$) có phân tử khối trung bình là $56000\\text{ u}$. Hệ số polymer hóa $n$ của đoạn mạch đó là:",
    options: {
      A: "$2000$",
      B: "$1000$",
      C: "$2800$",
      D: "$4000$",
    },
    correctOption: "A",
    explanation: "Hệ số polymer hóa: $n = \\frac{M_{\\text{polymer}}}{M_{\\text{mắt xích}}} = \\frac{56000}{28} = 2000$.",
    conservationMethod: "Công thức tính độ trùng hợp n = M(polymer) / M(mắt xích).",
    commonMisconception: "Tính sai khối lượng mắt xích -CH2-CH2- thành 14 thay vì 28.",
  },

  // ================= 12. CHEM12-CH5-ELEC (4 câu) =================
  {
    topicCode: "CHEM12-CH5-ELEC",
    orderIndex: 1,
    cognitiveLevel: "THONG_HIEU",
    stem: "Cho $E^\\circ_{\\ce{Mg^{2+}/Mg}} = -2,356\\text{ V}$ và $E^\\circ_{\\ce{Ag+/Ag}} = +0,799\\text{ V}$. Sức điện động chuẩn của pin Galvani $\\ce{Mg - Ag}$ là:",
    options: {
      A: "$3,155\\text{ V}$",
      B: "$1,557\\text{ V}$",
      C: "$-3,155\\text{ V}$",
      D: "$2,356\\text{ V}$",
    },
    correctOption: "A",
    explanation: "$E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} = +0,799 - (-2,356) = 3,155\\text{ V}$.",
    conservationMethod: "Công thức sức điện động chuẩn của Pin Galvani.",
    commonMisconception: "Quên đổi dấu trừ của số âm nên cộng nhầm thành 0,799 - 2,356.",
  },
  {
    topicCode: "CHEM12-CH5-ELEC",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Khi điện phân dung dịch $\\ce{NaCl}$ bão hòa với điện cực trơ, có màng ngăn xốp, sản phẩm khí thoát ra ở **cathode ($-$)** và **anode ($+$)** lần lượt là:",
    options: {
      A: "$\\ce{H2}$ và $\\ce{Cl2}$",
      B: "$\\ce{Cl2}$ và $\\ce{H2}$",
      C: "$\\ce{O2}$ và $\\ce{H2}$",
      D: "$\\ce{H2}$ và $\\ce{O2}$",
    },
    correctOption: "A",
    explanation: "Tại cathode ($-$): $\\ce{2H2O + 2e -> H2 ^ + 2OH-}$. Tại anode ($+$): $\\ce{2Cl- -> Cl2 ^ + 2e}$. Vậy khí ở cathode là $\\ce{H2}$, ở anode là $\\ce{Cl2}$.",
    conservationMethod: "Thứ tự điện phân dung dịch tại hai điện cực.",
    commonMisconception: "Đảo ngược vị trí khí H2 và Cl2 giữa hai điện cực.",
  },
  {
    topicCode: "CHEM12-CH5-ELEC",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Để bảo vệ vỏ tàu biển bằng thép (hợp kim $\\ce{Fe - C}$) khỏi bị ăn mòn điện hóa trong nước biển, người ta thường gắn lên phần vỏ chìm dưới nước các tấm kim loại nào sau đây?",
    options: {
      A: "Zinc ($\\ce{Zn}$)",
      B: "Copper ($\\ce{Cu}$)",
      C: "Silver ($\\ce{Ag}$)",
      D: "Tin ($\\ce{Sn}$)",
    },
    correctOption: "A",
    explanation: "Theo phương pháp **bảo vệ cathode bằng kim loại hi sinh**, cần gắn kim loại có tính khử mạnh hơn $\\ce{Fe}$ như **Zinc ($\\ce{Zn}$)** để $\\ce{Zn}$ đóng vai trò anode bị ăn mòn thay cho thép.",
    conservationMethod: "So sánh thế điện cực chuẩn trong bảo vệ ăn mòn điện hóa.",
    commonMisconception: "Chọn kim loại khó bị gỉ như Cu hay Ag để gắn vào vỏ tàu (sẽ làm thép bị ăn mòn nhanh hơn!).",
  },
  {
    topicCode: "CHEM12-CH5-ELEC",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Điện phân dung dịch $\\ce{Cu(NO3)2}$ với điện cực trơ, cường độ dòng điện $I = 9,65\\text{ A}$ trong thời gian $1000\\text{ giây}$ (hiệu suất $100\\%$). Khối lượng kim loại **Copper** ($\\ce{Cu}$, $M = 64$) bám vào cathode là:",
    options: {
      A: "$3,2\\text{ gam}$",
      B: "$6,4\\text{ gam}$",
      C: "$1,6\\text{ gam}$",
      D: "$12,8\\text{ gam}$",
    },
    correctOption: "A",
    explanation: "Số mol electron trao đổi: $n_e = \\frac{I \\cdot t}{F} = \\frac{9,65 \\times 1000}{96500} = 0,10\\text{ mol}$. Tại cathode: $\\ce{Cu^{2+} + 2e -> Cu} \\Rightarrow n_{\\ce{Cu}} = 0,05\\text{ mol} \\Rightarrow m_{\\ce{Cu}} = 0,05 \\times 64 = 3,2\\text{ gam}$.",
    conservationMethod: "Định luật Faraday và bảo toàn electron tại cathode.",
    commonMisconception: "Quên chia số mol electron cho hóa trị n = 2 của Cu2+.",
  },

  // ================= 13. CHEM12-CH6-METAL (4 câu) =================
  {
    topicCode: "CHEM12-CH6-METAL",
    orderIndex: 1,
    cognitiveLevel: "NHAN_BIET",
    stem: "Phương pháp công nghiệp duy nhất để điều chế các kim loại hoạt động hóa học mạnh như **Sodium ($\\ce{Na}$)** và **Aluminium ($\\ce{Al}$)** từ hợp chất của chúng là:",
    options: {
      A: "Điện phân nóng chảy",
      B: "Nhiệt luyện bằng khí $\\ce{CO}$",
      C: "Thủy luyện bằng kim loại $\\ce{Fe}$",
      D: "Điện phân dung dịch muối trong nước",
    },
    correctOption: "A",
    explanation: "Các kim loại mạnh (từ $\\ce{K}$ đến $\\ce{Al}$) có ion rất khó bị khử nên chỉ điều chế được bằng phương pháp **điện phân nóng chảy** muối halide, hydroxide hoặc oxide (như $\\ce{Al2O3}$).",
    conservationMethod: "Phân vùng phương pháp điều chế kim loại theo dãy điện hóa.",
    commonMisconception: "Nghĩ rằng có thể dùng CO khử Al2O3 ở nhiệt độ cao để thu nhôm.",
  },
  {
    topicCode: "CHEM12-CH6-METAL",
    orderIndex: 2,
    cognitiveLevel: "THONG_HIEU",
    stem: "Nước cứng tạm thời chứa nhiều ion $\\ce{Ca^{2+}}$, $\\ce{Mg^{2+}}$ và anion nào sau đây?",
    options: {
      A: "$\\ce{HCO3-}$",
      B: "$\\ce{Cl-}$",
      C: "$\\ce{SO4^{2-}}$",
      D: "$\\ce{NO3-}$",
    },
    correctOption: "A",
    explanation: "Nước có tính cứng tạm thời chứa muối hydrogencarbonate ($\\ce{HCO3-}$), có thể làm mềm đơn giản bằng cách đun sôi để kết tủa $\\ce{CaCO3}$ và $\\ce{MgCO3}$.",
    conservationMethod: "Phân loại nước cứng tạm thời, vĩnh cửu và toàn phần.",
    commonMisconception: "Nhầm nước cứng tạm thời chứa ion Cl- và SO4(2-) (đó là nước cứng vĩnh cửu).",
  },
  {
    topicCode: "CHEM12-CH6-METAL",
    orderIndex: 3,
    cognitiveLevel: "THONG_HIEU",
    stem: "Cho bột **Iron ($\\ce{Fe}$)** dư tác dụng với dung dịch $\\ce{FeCl3}$ thu được dung dịch chứa muối duy nhất nào sau đây?",
    options: {
      A: "$\\ce{FeCl2}$",
      B: "$\\ce{FeCl3}$",
      C: "$\\ce{Fe(OH)2}$",
      D: "$\\ce{Fe(OH)3}$",
    },
    correctOption: "A",
    explanation: "Theo quy tắc $\\alpha$: $\\ce{Fe + 2FeCl3 -> 3FeCl2}$. Vì $\\ce{Fe}$ dư nên toàn bộ $\\ce{Fe^{3+}}$ bị khử hết thành $\\ce{Fe^{2+}}$.",
    conservationMethod: "Quy tắc Alpha (α) với cặp Fe3+/Fe2+ và Fe2+/Fe.",
    commonMisconception: "Bỏ qua phản ứng giữa Fe với muối Fe(III).",
  },
  {
    topicCode: "CHEM12-CH6-METAL",
    orderIndex: 4,
    cognitiveLevel: "VAN_DUNG",
    stem: "Hòa tan hoàn toàn $2,7\\text{ gam}$ bột **Aluminium** ($\\ce{Al}$, $M = 27$) trong dung dịch $\\ce{HCl}$ dư thu được $V$ lít khí $\\ce{H2}$ ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}$). Giá trị của $V$ là:",
    options: {
      A: "$3,7185\\text{ L}$",
      B: "$2,479\\text{ L}$",
      C: "$3,36\\text{ L}$",
      D: "$1,2395\\text{ L}$",
    },
    correctOption: "A",
    explanation: "Số mol $\\ce{Al} = \\frac{2,7}{27} = 0,1\\text{ mol}$. Bảo toàn electron: $3 n_{\\ce{Al}} = 2 n_{\\ce{H2}} \\Rightarrow n_{\\ce{H2}} = 0,15\\text{ mol}$. Ở đkc ($24,79\\text{ L/mol}$): $V = 0,15 \\times 24,79 = 3,7185\\text{ L}$.",
    conservationMethod: "Bảo toàn electron & Thể tích mol khí đkc 24,79 L/mol (GDPT 2018).",
    commonMisconception: "Dùng hằng số cũ 22,4 L/mol ra 3,36 L thay vì 24,79 L/mol.",
  },
] as const;

export async function seedMissingLessons(
  prisma: PrismaClient,
  topicByCode: Record<string, Topic>
): Promise<{ created: number; skipped: number }> {
  let created = 0;
  let skipped = 0;

  for (const lesson of NEW_CURRICULUM_LESSONS) {
    const topic = topicByCode[lesson.topicCode];
    if (!topic) {
      throw new Error(`Không tìm thấy topicCode "${lesson.topicCode}" khi seed bài học "${lesson.slug}".`);
    }

    const existing = await prisma.lesson.findUnique({
      where: { slug: lesson.slug },
      select: { id: true },
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await prisma.lesson.create({
      data: {
        topicId: topic.id,
        title: lesson.title,
        slug: lesson.slug,
        summary: lesson.summary,
        contentMarkdown: lesson.contentMarkdown,
        keyEquationsJson: JSON.stringify(lesson.keyEquations),
        iupacGlossaryJson: JSON.stringify(lesson.iupacGlossary),
        conservationTipsJson: JSON.stringify(lesson.conservationTips),
        durationMinutes: lesson.durationMinutes,
        orderIndex: lesson.orderIndex,
      },
    });
    created += 1;
  }

  return { created, skipped };
}

export async function seedStandaloneTopicMcqs(
  prisma: PrismaClient,
  topicByCode: Record<string, Topic>,
  options: { minMcqsPerTopic?: number } = {}
): Promise<{ created: number; skippedTopics: number }> {
  const { minMcqsPerTopic = 3 } = options;
  let created = 0;
  let skippedTopics = 0;

  const groupedByTopic = new Map<string, StandaloneMcqSeedInput[]>();
  for (const q of STANDALONE_TOPIC_MCQS) {
    const list = groupedByTopic.get(q.topicCode) ?? [];
    list.push(q);
    groupedByTopic.set(q.topicCode, list);
  }

  for (const [topicCode, candidates] of groupedByTopic.entries()) {
    const topic = topicByCode[topicCode];
    if (!topic) {
      throw new Error(`Không tìm thấy topicCode "${topicCode}" khi seed câu hỏi MCQ luyện tập.`);
    }

    const existingTotalMcqs = await prisma.question.count({
      where: {
        topicId: topic.id,
        type: QuestionType.MULTIPLE_CHOICE,
      },
    });

    const existingStandalone = await prisma.question.findMany({
      where: {
        topicId: topic.id,
        examId: null,
        type: QuestionType.MULTIPLE_CHOICE,
      },
      select: { stem: true },
    });

    // Idempotent: nếu chuyên đề đã có đủ >= minMcqsPerTopic câu MCQ độc lập (examId: null)
    // hoặc tổng MCQ >= minMcqsPerTopic và đã có ít nhất 3 câu độc lập thì bỏ qua.
    if (existingStandalone.length >= minMcqsPerTopic && existingTotalMcqs >= minMcqsPerTopic) {
      skippedTopics += 1;
      continue;
    }

    const existingStems = new Set(existingStandalone.map((row) => row.stem));
    for (const q of candidates) {
      if (existingStems.has(q.stem)) {
        continue;
      }
      await prisma.question.create({
        data: {
          examId: null,
          topicId: topic.id,
          type: QuestionType.MULTIPLE_CHOICE,
          partNumber: 1,
          orderIndex: q.orderIndex,
          cognitiveLevel: q.cognitiveLevel,
          stem: q.stem,
          optionsJson: JSON.stringify(q.options),
          correctOption: q.correctOption,
          explanation: q.explanation,
          conservationMethod: q.conservationMethod,
          commonMisconception: q.commonMisconception,
        },
      });
      existingStems.add(q.stem);
      created += 1;
    }
  }

  return { created, skippedTopics };
}
