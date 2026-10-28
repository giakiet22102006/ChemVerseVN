import { PrismaClient, TextbookSeries } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("=== BẮT ĐẦU NÂNG CẤP TOÀN BỘ GIÁO TRÌNH CHEMVERSE ===");

  // 1. Dọn dẹp các chuyên đề trùng lặp rỗng (0 câu hỏi, 0 bài học)
  const duplicateCodes = ["CHEM12-CH2-CARB", "CHEM12-CH5-ELEC", "CHEM11-CH1-EQUIL"];
  for (const code of duplicateCodes) {
    const existing = await prisma.topic.findUnique({
      where: { code },
      include: { _count: { select: { questions: true, lessons: true } } },
    });
    if (existing && existing._count.questions === 0 && existing._count.lessons === 0) {
      await prisma.topic.delete({ where: { code } });
      console.log(`Đã dọn dẹp chuyên đề trùng lặp rỗng: ${code}`);
    }
  }

  // ==========================================================================
  // LỚP 10: 1. CẤU TẠO NGUYÊN TỬ & BẢNG TUẦN HOÀN
  // ==========================================================================
  const topic10Atom = await prisma.topic.upsert({
    where: { code: "CHEM10-CH1-ATOM" },
    update: {
      title: "Cấu tạo Nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
      grade: 10,
      description: "Thành phần hạt nguyên tử (p, n, e), đồng vị, mô hình Rutherford - Bohr, orbital nguyên tử (AO), cấu hình electron và quy luật biến đổi tuần hoàn.",
    },
    create: {
      code: "CHEM10-CH1-ATOM",
      elementSymbol: "At",
      atomicNumber: 1,
      atomicMass: "1.008 u",
      title: "Cấu tạo Nguyên tử & Bảng tuần hoàn các nguyên tố hóa học",
      grade: 10,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#00F5D4",
      description: "Thành phần hạt nguyên tử (p, n, e), đồng vị, mô hình Rutherford - Bohr, orbital nguyên tử (AO), cấu hình electron và quy luật biến đổi tuần hoàn.",
      iupacTermsJson: JSON.stringify([
        { symbol: "AO", oldName: "Obitan nguyên tử", iupacName: "Atomic Orbital" },
        { symbol: "Z", oldName: "Điện tích hạt nhân", iupacName: "Atomic Number" },
        { symbol: "A", oldName: "Số khối", iupacName: "Mass Number" },
      ]),
      orderIndex: 1,
    },
  });

  // Bài 1: Thành phần hạt & Đồng vị
  await prisma.lesson.upsert({
    where: { slug: "thanh-phan-nguyen-tu-dong-vi-va-khoi-luong-nguyen-tu-lop-10" },
    update: {
      topicId: topic10Atom.id,
      title: "Bài 1: Thành phần Hạt Nguyên tử, Số khối & Đồng vị",
      summary: "Cấu tạo nguyên tử từ 3 loại hạt proton, neutron, electron; điện tích hạt nhân Z, số khối A và cách tính nguyên tử khối trung bình của hỗn hợp đồng vị.",
      contentMarkdown: `### 1. Thành phần Cấu tạo Hạt của Nguyên tử
- Nguyên tử có kích thước vô cùng nhỏ bé (đường kính khoảng $10^{-10}\\text{ m} = 0.1\\text{ nm} = 1\\text{ Å}$), gồm:
  + **Hạt nhân ở tâm**: Mang điện tích dương, gồm các hạt **Proton** ($p$, mang điện tích $+1$) và **Neutron** ($n$, không mang điện).
  + **Lớp vỏ electron**: Gồm các hạt **Electron** ($e$, mang điện tích $-1$, khối lượng rất nhỏ không đáng kể $m_e \\approx 0.00055\\text{ u}$).
- Vì nguyên tử trung hòa về điện nên luôn có:
  $$Z = p = e = \\text{Số hiệu nguyên tử}$$
- **Số khối hạt nhân ($A$)**:
  $$A = Z + N = p + n$$

### 2. Đồng vị và Nguyên tử khối Trung bình
- **Đồng vị (Isotopes)** là những nguyên tử có cùng số proton ($Z$), nhưng khác nhau về số neutron ($N$), do đó số khối ($A$) khác nhau.
- Ví dụ: Nguyên tố Hydrogen có 3 đồng vị: $\\ce{^1_1H}$ (Protium), $\\ce{^2_1H}$ (Deuterium, D), $\\ce{^3_1H}$ (Tritium, T).
- **Công thức tính Nguyên tử khối Trung bình ($\\overline{A}$)**:
  $$\\overline{A} = \\frac{a \\cdot A_1 + b \\cdot A_2 + c \\cdot A_3 + \\dots}{a + b + c + \\dots}$$
  *Trong đó*: $A_1, A_2, \\dots$ là số khối của các đồng vị; $a, b, \\dots$ là phần trăm số nguyên tử tương ứng.

### 3. Ví dụ Tính toán Điển hình trong Đề thi
- Trong tự nhiên, Chlorine có 2 đồng vị bền là $\\ce{^{35}_{17}Cl}$ chiếm $75.77\\%$ và $\\ce{^{37}_{17}Cl}$ chiếm $24.23\\%$:
  $$\\overline{A}_{\\ce{Cl}} = \\frac{35 \\cdot 75.77 + 37 \\cdot 24.23}{100} = 35.485 \\approx 35.5\\text{ u}$$
- *Điểm mấu chốt*: Khối lượng nguyên tử tập trung hầu hết ở hạt nhân vì khối lượng electron chỉ bằng khoảng $1/1836$ khối lượng của proton.`,
      keyEquationsJson: JSON.stringify([
        "A = Z + N",
        "\\overline{A} = \\frac{a \\cdot A_1 + b \\cdot A_2}{100}",
        "m_{\\text{nguyên tử}} \\approx m_{\\text{hạt nhân}} = m_p + m_n",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Số khối", iupac: "Mass Number (A)", pronunciation: "/mæs ˈnʌmbər/" },
        { old: "Đồng vị", iupac: "Isotope", pronunciation: "/ˈaɪsətoʊp/" },
        { old: "Đơn vị khối lượng", iupac: "Atomic Mass Unit (amu / u)", pronunciation: "/əˈtɒmɪk mæs ˈjuːnɪt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Luôn áp dụng điều kiện bền hạt nhân cho các nguyên tố có Z từ 1 đến 82: 1 <= N / Z <= 1.5.",
        "Tổng số hạt trong nguyên tử = 2Z + N. Kết hợp với bất đẳng thức 1 <= N/Z <= 1.5 sẽ chặn được khoảng của Z cực nhanh!",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic10Atom.id,
      title: "Bài 1: Thành phần Hạt Nguyên tử, Số khối & Đồng vị",
      slug: "thanh-phan-nguyen-tu-dong-vi-va-khoi-luong-nguyen-tu-lop-10",
      summary: "Cấu tạo nguyên tử từ 3 loại hạt proton, neutron, electron; điện tích hạt nhân Z, số khối A và cách tính nguyên tử khối trung bình của hỗn hợp đồng vị.",
      contentMarkdown: `### 1. Thành phần Cấu tạo Hạt của Nguyên tử
- Nguyên tử có kích thước vô cùng nhỏ bé (đường kính khoảng $10^{-10}\\text{ m} = 0.1\\text{ nm} = 1\\text{ Å}$), gồm:
  + **Hạt nhân ở tâm**: Mang điện tích dương, gồm các hạt **Proton** ($p$, mang điện tích $+1$) và **Neutron** ($n$, không mang điện).
  + **Lớp vỏ electron**: Gồm các hạt **Electron** ($e$, mang điện tích $-1$, khối lượng rất nhỏ không đáng kể $m_e \\approx 0.00055\\text{ u}$).
- Vì nguyên tử trung hòa về điện nên luôn có:
  $$Z = p = e = \\text{Số hiệu nguyên tử}$$
- **Số khối hạt nhân ($A$)**:
  $$A = Z + N = p + n$$

### 2. Đồng vị và Nguyên tử khối Trung bình
- **Đồng vị (Isotopes)** là những nguyên tử có cùng số proton ($Z$), nhưng khác nhau về số neutron ($N$), do đó số khối ($A$) khác nhau.
- Ví dụ: Nguyên tố Hydrogen có 3 đồng vị: $\\ce{^1_1H}$ (Protium), $\\ce{^2_1H}$ (Deuterium, D), $\\ce{^3_1H}$ (Tritium, T).
- **Công thức tính Nguyên tử khối Trung bình ($\\overline{A}$)**:
  $$\\overline{A} = \\frac{a \\cdot A_1 + b \\cdot A_2 + c \\cdot A_3 + \\dots}{a + b + c + \\dots}$$
  *Trong đó*: $A_1, A_2, \\dots$ là số khối của các đồng vị; $a, b, \\dots$ là phần trăm số nguyên tử tương ứng.

### 3. Ví dụ Tính toán Điển hình trong Đề thi
- Trong tự nhiên, Chlorine có 2 đồng vị bền là $\\ce{^{35}_{17}Cl}$ chiếm $75.77\\%$ và $\\ce{^{37}_{17}Cl}$ chiếm $24.23\\%$:
  $$\\overline{A}_{\\ce{Cl}} = \\frac{35 \\cdot 75.77 + 37 \\cdot 24.23}{100} = 35.485 \\approx 35.5\\text{ u}$$
- *Điểm mấu chốt*: Khối lượng nguyên tử tập trung hầu hết ở hạt nhân vì khối lượng electron chỉ bằng khoảng $1/1836$ khối lượng của proton.`,
      keyEquationsJson: JSON.stringify([
        "A = Z + N",
        "\\overline{A} = \\frac{a \\cdot A_1 + b \\cdot A_2}{100}",
        "m_{\\text{nguyên tử}} \\approx m_{\\text{hạt nhân}} = m_p + m_n",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Số khối", iupac: "Mass Number (A)", pronunciation: "/mæs ˈnʌmbər/" },
        { old: "Đồng vị", iupac: "Isotope", pronunciation: "/ˈaɪsətoʊp/" },
        { old: "Đơn vị khối lượng", iupac: "Atomic Mass Unit (amu / u)", pronunciation: "/əˈtɒmɪk mæs ˈjuːnɪt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Luôn áp dụng điều kiện bền hạt nhân cho các nguyên tố có Z từ 1 đến 82: 1 <= N / Z <= 1.5.",
        "Tổng số hạt trong nguyên tử = 2Z + N. Kết hợp với bất đẳng thức 1 <= N/Z <= 1.5 sẽ chặn được khoảng của Z cực nhanh!",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2: Mô hình orbital và Cấu hình electron
  await prisma.lesson.upsert({
    where: { slug: "mo-hinh-orbital-va-cau-hinh-electron-lop-10" },
    update: {
      topicId: topic10Atom.id,
      title: "Bài 2: Orbital Nguyên tử (AO), Quy tắc Hund & Cấu hình Electron",
      summary: "Mô hình hiện đại về orbital nguyên tử s, p, d; nguyên lý Pauli, quy tắc Hund và cách viết cấu hình electron của nguyên tử và ion.",
      contentMarkdown: `### 1. Khái niệm Orbital Nguyên tử (AO)
- **Orbital nguyên tử (AO)** là khu vực không gian xung quanh hạt nhân nguyên tử mà tại đó xác suất tìm thấy electron là lớn nhất (khoảng $90\\%$).
- **Hình dạng của các orbital**:
  + **Orbital s**: Có dạng hình cầu, đối xứng trong không gian.
  + **Orbital p**: Có dạng hình số 8 nổi (hình tạ đôi), định hướng theo 3 trục không gian ($p_x, p_y, p_z$).
  + Số lượng electron tối đa trong $1\\text{ AO}$ là $2$ electron có spin ngược chiều (nguyên lý loại trừ Pauli).

### 2. Quy tắc Điền Electron và Mức Năng Lượng
1. **Nguyên lý vững bền (Aufbau principle)**: Electron điền lần lượt vào các AO có mức năng lượng từ thấp đến cao:
   $$1s \\rightarrow 2s \\rightarrow 2p \\rightarrow 3s \\rightarrow 3p \\rightarrow 4s \\rightarrow 3d \\rightarrow 4p \\rightarrow 5s \\dots$$
2. **Nguyên lý Pauli**: Trong một AO chỉ chứa tối đa 2 electron có chiều quay tự xoay quanh trục (spin) ngược nhau ($\\upharpoonleft\\downharpoonright$).
3. **Quy tắc Hund**: Trong cùng một phân lớp, các electron có xu hướng phân bố đều vào các AO sao cho số electron độc thân là cực đại.

### 3. Cách Viết Cấu hình Electron và Xác định Vị trí Bảng Tuần hoàn
- Ví dụ viết cấu hình của $\\ce{Fe}$ ($Z = 26$):
  $$\\ce{1s^2 2s^2 2p^6 3s^2 3p^6 3d^6 4s^2} \\quad \\text{hay viết gọn là} \\quad [\\ce{Ar}]\\ce{3d^6 4s^2}$$
- Cấu hình ion $\\ce{Fe^{2+}}$ (mất $2e$ ở phân lớp ngoài cùng $4s$ trước):
  $$\\ce{Fe^{2+}}: [\\ce{Ar}]\\ce{3d^6}$$
- Cấu hình ion $\\ce{Fe^{3+}}$ (tiếp tục mất thêm $1e$ ở phân lớp $3d$ để đạt phân lớp bán bão hòa $3d^5$ bền vững):
  $$\\ce{Fe^{3+}}: [\\ce{Ar}]\\ce{3d^5}$$
- *Điểm mấu chốt*: Khi viết cấu hình electron của kim loại chuyển tiếp d (như Cr, Fe, Cu), electron điền vào 4s trước rồi mới tới 3d, nhưng khi nhường electron tạo cation thì phân lớp 4s sẽ mất electron trước tiên!`,
      keyEquationsJson: JSON.stringify([
        "1s < 2s < 2p < 3s < 3p < 4s < 3d < 4p",
        "\\ce{Fe} \\rightarrow \\ce{Fe^{2+}} + 2e \\quad ([\\ce{Ar}]\\ce{3d^6})",
        "\\ce{Fe} \\rightarrow \\ce{Fe^{3+}} + 3e \\quad ([\\ce{Ar}]\\ce{3d^5})",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Cấu hình electron", iupac: "Electron Configuration", pronunciation: "/ɪˈlɛktrɒn kənˌfɪɡjʊˈreɪʃən/" },
        { old: "Lớp vỏ ngoài cùng", iupac: "Valence Shell", pronunciation: "/ˈveɪləns ʃɛl/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Hiện tượng bán bão hòa và bão hòa phân lớp d: Cr (Z=24) có cấu hình [Ar] 3d^5 4s^1 (chứ không phải 3d^4 4s^2), Cu (Z=29) có cấu hình [Ar] 3d^10 4s^1 (chứ không phải 3d^9 4s^2).",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic10Atom.id,
      title: "Bài 2: Orbital Nguyên tử (AO), Quy tắc Hund & Cấu hình Electron",
      slug: "mo-hinh-orbital-va-cau-hinh-electron-lop-10",
      summary: "Mô hình hiện đại về orbital nguyên tử s, p, d; nguyên lý Pauli, quy tắc Hund và cách viết cấu hình electron của nguyên tử và ion.",
      contentMarkdown: `### 1. Khái niệm Orbital Nguyên tử (AO)
- **Orbital nguyên tử (AO)** là khu vực không gian xung quanh hạt nhân nguyên tử mà tại đó xác suất tìm thấy electron là lớn nhất (khoảng $90\\%$).
- **Hình dạng của các orbital**:
  + **Orbital s**: Có dạng hình cầu, đối xứng trong không gian.
  + **Orbital p**: Có dạng hình số 8 nổi (hình tạ đôi), định hướng theo 3 trục không gian ($p_x, p_y, p_z$).
  + Số lượng electron tối đa trong $1\\text{ AO}$ là $2$ electron có spin ngược chiều (nguyên lý loại trừ Pauli).

### 2. Quy tắc Điền Electron và Mức Năng Lượng
1. **Nguyên lý vững bền (Aufbau principle)**: Electron điền lần lượt vào các AO có mức năng lượng từ thấp đến cao:
   $$1s \\rightarrow 2s \\rightarrow 2p \\rightarrow 3s \\rightarrow 3p \\rightarrow 4s \\rightarrow 3d \\rightarrow 4p \\rightarrow 5s \\dots$$
2. **Nguyên lý Pauli**: Trong một AO chỉ chứa tối đa 2 electron có chiều quay tự xoay quanh trục (spin) ngược nhau ($\\upharpoonleft\\downharpoonright$).
3. **Quy tắc Hund**: Trong cùng một phân lớp, các electron có xu hướng phân bố đều vào các AO sao cho số electron độc thân là cực đại.

### 3. Cách Viết Cấu hình Electron và Xác định Vị trí Bảng Tuần hoàn
- Ví dụ viết cấu hình của $\\ce{Fe}$ ($Z = 26$):
  $$\\ce{1s^2 2s^2 2p^6 3s^2 3p^6 3d^6 4s^2} \\quad \\text{hay viết gọn là} \\quad [\\ce{Ar}]\\ce{3d^6 4s^2}$$
- Cấu hình ion $\\ce{Fe^{2+}}$ (mất $2e$ ở phân lớp ngoài cùng $4s$ trước):
  $$\\ce{Fe^{2+}}: [\\ce{Ar}]\\ce{3d^6}$$
- Cấu hình ion $\\ce{Fe^{3+}}$ (tiếp tục mất thêm $1e$ ở phân lớp $3d$ để đạt phân lớp bán bão hòa $3d^5$ bền vững):
  $$\\ce{Fe^{3+}}: [\\ce{Ar}]\\ce{3d^5}$$
- *Điểm mấu chốt*: Khi viết cấu hình electron của kim loại chuyển tiếp d (như Cr, Fe, Cu), electron điền vào 4s trước rồi mới tới 3d, nhưng khi nhường electron tạo cation thì phân lớp 4s sẽ mất electron trước tiên!`,
      keyEquationsJson: JSON.stringify([
        "1s < 2s < 2p < 3s < 3p < 4s < 3d < 4p",
        "\\ce{Fe} \\rightarrow \\ce{Fe^{2+}} + 2e \\quad ([\\ce{Ar}]\\ce{3d^6})",
        "\\ce{Fe} \\rightarrow \\ce{Fe^{3+}} + 3e \\quad ([\\ce{Ar}]\\ce{3d^5})",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Cấu hình electron", iupac: "Electron Configuration", pronunciation: "/ɪˈlɛktrɒn kənˌfɪɡjʊˈreɪʃən/" },
        { old: "Lớp vỏ ngoài cùng", iupac: "Valence Shell", pronunciation: "/ˈveɪləns ʃɛl/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Hiện tượng bán bão hòa và bão hòa phân lớp d: Cr (Z=24) có cấu hình [Ar] 3d^5 4s^1 (chứ không phải 3d^4 4s^2), Cu (Z=29) có cấu hình [Ar] 3d^10 4s^1 (chứ không phải 3d^9 4s^2).",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  // ==========================================================================
  // LỚP 10: 2. LIÊN KẾT HÓA HỌC (ION, CỘNG HÓA TRỊ, HYDROGEN)
  // ==========================================================================
  const topic10Bond = await prisma.topic.upsert({
    where: { code: "CHEM10-CH2-BOND" },
    update: {
      title: "Liên kết hóa học (Liên kết Ion, Cộng hóa trị & Hydrogen)",
      grade: 10,
      description: "Quy tắc octet, liên kết ion trong mạng tinh thể muối, liên kết cộng hóa trị phân cực/không phân cực, liên kết hydrogen và tương tác Van der Waals.",
    },
    create: {
      code: "CHEM10-CH2-BOND",
      elementSymbol: "Bd",
      atomicNumber: 7,
      atomicMass: "14.007 u",
      title: "Liên kết hóa học (Liên kết Ion, Cộng hóa trị & Hydrogen)",
      grade: 10,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#8B5CF6",
      description: "Quy tắc octet, liên kết ion trong mạng tinh thể muối, liên kết cộng hóa trị phân cực/không phân cực, liên kết hydrogen và tương tác Van der Waals.",
      iupacTermsJson: JSON.stringify([
        { symbol: "Ionic", oldName: "Liên kết ion", iupacName: "Ionic Bonding" },
        { symbol: "Covalent", oldName: "Liên kết cộng hóa trị", iupacName: "Covalent Bonding" },
        { symbol: "H-bond", oldName: "Liên kết hiđro", iupacName: "Hydrogen Bond" },
      ]),
      orderIndex: 2,
    },
  });

  // Bài 1 Bond: Quy tắc octet & Liên kết Ion
  await prisma.lesson.upsert({
    where: { slug: "quy-tac-octet-va-lien-ket-ion-lop-10" },
    update: {
      topicId: topic10Bond.id,
      title: "Bài 1: Quy Tắc Octet & Bản Chất của Liên Kết Ion",
      summary: "Xu hướng đạt cấu hình 8 electron bền vững của khí hiếm, quá trình hình thành ion cation/anion và lực hút tĩnh điện trong mạng tinh thể ion.",
      contentMarkdown: `### 1. Quy tắc Octet (Quy tắc Bát tử)
- Khi hình thành liên kết hóa học, các nguyên tử có xu hướng nhường, nhận hoặc góp chung electron để đạt được cấu hình electron bền vững của khí hiếm gần kề với **8 electron ở lớp ngoài cùng** (hoặc $2\\text{ electron}$ như Helium).
- **Kim loại điển hình**: Dễ nhường electron để tạo thành ion mang điện tích dương (**Cation**):
  $$\\ce{Na -> Na+ + 1e} \\quad ([\\ce{Ne}]\\ce{3s^1} \\rightarrow [\\ce{Ne}])$$
- **Phi kim điển hình**: Dễ nhận electron để tạo thành ion mang điện tích âm (**Anion**):
  $$\\ce{Cl + 1e -> Cl-} \\quad ([\\ce{Ne}]\\ce{3s^2 3p^5} \\rightarrow [\\ce{Ar}])$$

### 2. Sự Hình Thành Liên Kết Ion
- **Liên kết ion** là liên kết được hình thành bởi **lực hút tĩnh điện** giữa các ion mang điện tích trái dấu.
- Phản ứng tạo thành tinh thể $\\ce{NaCl}$:
  $$\\ce{Na+ + Cl- -> NaCl}$$
- **Đặc điểm của hợp chất ion**:
  + Ở điều kiện thường là chất rắn kết tinh, có nhiệt độ nóng chảy và nhiệt độ sôi rất cao do lực liên kết ion rất mạnh.
  + Trạng thái rắn không dẫn điện, nhưng khi nóng chảy hoặc hòa tan trong nước thì phân ly thành các ion tự do chuyển động nên **dẫn điện tốt**.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Na -> Na+ + 1e}",
        "\\ce{Cl + 1e -> Cl-}",
        "\\ce{Na+ + Cl- -> NaCl (tinh thể)}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Cation", iupac: "Cation (Ion dương)", pronunciation: "/ˈkætaɪən/" },
        { old: "Anion", iupac: "Anion (Ion âm)", pronunciation: "/ˈænaɪən/" },
        { old: "Mạng tinh thể", iupac: "Crystal Lattice", pronunciation: "/ˈkrɪstl ˈlætɪs/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Hiệu độ âm điện Delta_Chi: Nếu Delta_Chi >= 1.7 thì liên kết là liên kết ion (trừ một số ngoại lệ như HF).",
      ]),
      durationMinutes: 40,
      orderIndex: 1,
    },
    create: {
      topicId: topic10Bond.id,
      title: "Bài 1: Quy Tắc Octet & Bản Chất của Liên Kết Ion",
      slug: "quy-tac-octet-va-lien-ket-ion-lop-10",
      summary: "Xu hướng đạt cấu hình 8 electron bền vững của khí hiếm, quá trình hình thành ion cation/anion và lực hút tĩnh điện trong mạng tinh thể ion.",
      contentMarkdown: `### 1. Quy tắc Octet (Quy tắc Bát tử)
- Khi hình thành liên kết hóa học, các nguyên tử có xu hướng nhường, nhận hoặc góp chung electron để đạt được cấu hình electron bền vững của khí hiếm gần kề với **8 electron ở lớp ngoài cùng** (hoặc $2\\text{ electron}$ như Helium).
- **Kim loại điển hình**: Dễ nhường electron để tạo thành ion mang điện tích dương (**Cation**):
  $$\\ce{Na -> Na+ + 1e} \\quad ([\\ce{Ne}]\\ce{3s^1} \\rightarrow [\\ce{Ne}])$$
- **Phi kim điển hình**: Dễ nhận electron để tạo thành ion mang điện tích âm (**Anion**):
  $$\\ce{Cl + 1e -> Cl-} \\quad ([\\ce{Ne}]\\ce{3s^2 3p^5} \\rightarrow [\\ce{Ar}])$$

### 2. Sự Hình Thành Liên Kết Ion
- **Liên kết ion** là liên kết được hình thành bởi **lực hút tĩnh điện** giữa các ion mang điện tích trái dấu.
- Phản ứng tạo thành tinh thể $\\ce{NaCl}$:
  $$\\ce{Na+ + Cl- -> NaCl}$$
- **Đặc điểm của hợp chất ion**:
  + Ở điều kiện thường là chất rắn kết tinh, có nhiệt độ nóng chảy và nhiệt độ sôi rất cao do lực liên kết ion rất mạnh.
  + Trạng thái rắn không dẫn điện, nhưng khi nóng chảy hoặc hòa tan trong nước thì phân ly thành các ion tự do chuyển động nên **dẫn điện tốt**.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Na -> Na+ + 1e}",
        "\\ce{Cl + 1e -> Cl-}",
        "\\ce{Na+ + Cl- -> NaCl (tinh thể)}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Cation", iupac: "Cation (Ion dương)", pronunciation: "/ˈkætaɪən/" },
        { old: "Anion", iupac: "Anion (Ion âm)", pronunciation: "/ˈænaɪən/" },
        { old: "Mạng tinh thể", iupac: "Crystal Lattice", pronunciation: "/ˈkrɪstl ˈlætɪs/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Hiệu độ âm điện Delta_Chi: Nếu Delta_Chi >= 1.7 thì liên kết là liên kết ion (trừ một số ngoại lệ như HF).",
      ]),
      durationMinutes: 40,
      orderIndex: 1,
    },
  });

  // Bài 2 Bond: Liên kết Cộng hóa trị & Liên kết Hydrogen
  await prisma.lesson.upsert({
    where: { slug: "lien-ket-cong-hoa-tri-va-hydrogen-lop-10" },
    update: {
      topicId: topic10Bond.id,
      title: "Bài 2: Liên Kết Cộng Hóa Trị & Tương Tác Giữa Các Phân Tử (Hydrogen & Van der Waals)",
      summary: "Sự dùng chung đôi electron, liên kết sigma và pi; liên kết hydrogen liên phân tử và lý giải nhiệt độ sôi bất thường của nước so với H2S.",
      contentMarkdown: `### 1. Liên kết Cộng Hóa Trị (Covalent Bond)
- **Liên kết cộng hóa trị** là liên kết được hình thành giữa hai nguyên tử bằng **một hay nhiều cặp electron dùng chung**.
- **Phân loại**:
  + **Liên kết cộng hóa trị không phân cực**: Cặp electron dùng chung nằm chính giữa 2 nguyên tử có độ âm điện bằng nhau hoặc chênh lệch nhỏ ($0 \\le \\Delta\\chi < 0.4$), ví dụ $\\ce{H2, Cl2, N2}$.
  + **Liên kết cộng hóa trị phân cực**: Cặp electron dùng chung bị lệch về phía nguyên tử có độ âm điện lớn hơn ($0.4 \\le \\Delta\\chi < 1.7$), ví dụ $\\ce{HCl, H2O, NH3}$.
- **Liên kết $\\sigma$ (sigma) và liên kết $\\pi$ (pi)**:
  + Liên kết đơn luôn là $1$ liên kết $\\sigma$ (xen phủ trục, rất bền).
  + Liên kết đôi gồm $1$ liên kết $\\sigma$ và $1$ liên kết $\\pi$ (xen phủ bên, kém bền hơn).
  + Liên kết ba gồm $1$ liên kết $\\sigma$ và $2$ liên kết $\\pi$.

### 2. Liên kết Hydrogen và Tương tác Van der Waals
- **Liên kết Hydrogen** là lực hút tĩnh điện giữa nguyên tử $\\ce{H}$ mang điện tích dương cục bộ (liên kết với nguyên tử có độ âm điện lớn như $\\ce{F, O, N}$) với nguyên tử có độ âm điện lớn mang cặp electron tự do khác.
  $$\\ce{... H - O - H ... O - H ...}$$
- **Ý nghĩa thực tiễn**:
  + Giúp nước có nhiệt độ sôi cao bất thường ($100^\\circ\\text{C}$) so với $\\ce{H2S}$ (chỉ $-60^\\circ\\text{C}$ dù $\\ce{H2S}$ có phân tử khối lớn hơn nhiều).
  + Tạo cấu trúc chuỗi xoắn kép của phân tử DNA và cấu trúc bậc cao của protein.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{H - H} \\quad (1\\sigma)",
        "\\ce{O = O} \\quad (1\\sigma + 1\\pi)",
        "\\ce{N \\equiv N} \\quad (1\\sigma + 2\\pi)",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Liên kết cho nhận", iupac: "Coordinate Covalent Bond", pronunciation: "/koʊˈɔːrdɪnət ˈkoʊveɪlənt bɒnd/" },
        { old: "Lực Van der Waals", iupac: "London Dispersion Force / Van der Waals", pronunciation: "/ˌvæn dər ˈvɑːlz/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Nhiệt độ sôi của chất phụ thuộc: Khối lượng phân tử M càng lớn và liên kết hydrogen liên phân tử càng nhiều thì nhiệt độ sôi càng cao!",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic10Bond.id,
      title: "Bài 2: Liên Kết Cộng Hóa Trị & Tương Tác Giữa Các Phân Tử (Hydrogen & Van der Waals)",
      slug: "lien-ket-cong-hoa-tri-va-hydrogen-lop-10",
      summary: "Sự dùng chung đôi electron, liên kết sigma và pi; liên kết hydrogen liên phân tử và lý giải nhiệt độ sôi bất thường của nước so với H2S.",
      contentMarkdown: `### 1. Liên kết Cộng Hóa Trị (Covalent Bond)
- **Liên kết cộng hóa trị** là liên kết được hình thành giữa hai nguyên tử bằng **một hay nhiều cặp electron dùng chung**.
- **Phân loại**:
  + **Liên kết cộng hóa trị không phân cực**: Cặp electron dùng chung nằm chính giữa 2 nguyên tử có độ âm điện bằng nhau hoặc chênh lệch nhỏ ($0 \\le \\Delta\\chi < 0.4$), ví dụ $\\ce{H2, Cl2, N2}$.
  + **Liên kết cộng hóa trị phân cực**: Cặp electron dùng chung bị lệch về phía nguyên tử có độ âm điện lớn hơn ($0.4 \\le \\Delta\\chi < 1.7$), ví dụ $\\ce{HCl, H2O, NH3}$.
- **Liên kết $\\sigma$ (sigma) và liên kết $\\pi$ (pi)**:
  + Liên kết đơn luôn là $1$ liên kết $\\sigma$ (xen phủ trục, rất bền).
  + Liên kết đôi gồm $1$ liên kết $\\sigma$ và $1$ liên kết $\\pi$ (xen phủ bên, kém bền hơn).
  + Liên kết ba gồm $1$ liên kết $\\sigma$ và $2$ liên kết $\\pi$.

### 2. Liên kết Hydrogen và Tương tác Van der Waals
- **Liên kết Hydrogen** là lực hút tĩnh điện giữa nguyên tử $\\ce{H}$ mang điện tích dương cục bộ (liên kết với nguyên tử có độ âm điện lớn như $\\ce{F, O, N}$) với nguyên tử có độ âm điện lớn mang cặp electron tự do khác.
  $$\\ce{... H - O - H ... O - H ...}$$
- **Ý nghĩa thực tiễn**:
  + Giúp nước có nhiệt độ sôi cao bất thường ($100^\\circ\\text{C}$) so với $\\ce{H2S}$ (chỉ $-60^\\circ\\text{C}$ dù $\\ce{H2S}$ có phân tử khối lớn hơn nhiều).
  + Tạo cấu trúc chuỗi xoắn kép của phân tử DNA và cấu trúc bậc cao của protein.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{H - H} \\quad (1\\sigma)",
        "\\ce{O = O} \\quad (1\\sigma + 1\\pi)",
        "\\ce{N \\equiv N} \\quad (1\\sigma + 2\\pi)",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Liên kết cho nhận", iupac: "Coordinate Covalent Bond", pronunciation: "/koʊˈɔːrdɪnət ˈkoʊveɪlənt bɒnd/" },
        { old: "Lực Van der Waals", iupac: "London Dispersion Force / Van der Waals", pronunciation: "/ˌvæn dər ˈvɑːlz/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Nhiệt độ sôi của chất phụ thuộc: Khối lượng phân tử M càng lớn và liên kết hydrogen liên phân tử càng nhiều thì nhiệt độ sôi càng cao!",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  // ==========================================================================
  // LỚP 10: 4. TỐC ĐỘ PHẢN ỨNG & PHẢN ỨNG OXI HÓA - KHỬ
  // ==========================================================================
  const topic10Kinetics = await prisma.topic.upsert({
    where: { code: "CHEM10-CH4-KINETICS" },
    update: {
      title: "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
      grade: 10,
      description: "Định nghĩa chất oxi hóa/chất khử, cân bằng phản ứng bằng phương pháp thăng bằng electron và 5 yếu tố ảnh hưởng đến tốc độ phản ứng.",
    },
    create: {
      code: "CHEM10-CH4-KINETICS",
      elementSymbol: "Kn",
      atomicNumber: 8,
      atomicMass: "15.999 u",
      title: "Tốc độ phản ứng hóa học & Phản ứng Oxi hóa - Khử",
      grade: 10,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#EF4444",
      description: "Định nghĩa chất oxi hóa/chất khử, cân bằng phản ứng bằng phương pháp thăng bằng electron và 5 yếu tố ảnh hưởng đến tốc độ phản ứng.",
      iupacTermsJson: JSON.stringify([
        { symbol: "Redox", oldName: "Phản ứng oxi hóa khử", iupacName: "Redox Reaction" },
        { symbol: "Catalyst", oldName: "Chất xúc tác", iupacName: "Catalyst" },
      ]),
      orderIndex: 4,
    },
  });

  // Bài 1 Kinetics: Phản ứng oxi hóa khử
  await prisma.lesson.upsert({
    where: { slug: "phan-ung-oxi-hoa-khu-va-thang-bang-electron-lop-10" },
    update: {
      topicId: topic10Kinetics.id,
      title: "Bài 1: Phản Ứng Oxi Hóa — Khử & Phương Pháp Thăng Bằng Electron",
      summary: "Xác định số oxi hóa, nhận diện chất khử / chất oxi hóa theo khẩu quyết 'Khử cho - O nhận' và 4 bước cân bằng phương trình redox phức tạp.",
      contentMarkdown: `### 1. Các Khái niệm Cơ bản về Phản ứng Oxi hóa - Khử
- **Chất khử (chất bị oxi hóa)**: Là chất **nhường electron** $\\rightarrow$ Số oxi hóa tăng sau phản ứng.
- **Chất oxi hóa (chất bị khử)**: Là chất **nhận electron** $\\rightarrow$ Số oxi hóa giảm sau phản ứng.
- **Khẩu quyết ghi nhớ kinh điển**:
  $$\\text{"Khử cho - O nhận"} \\quad \\text{hoặc} \\quad \\text{"Khử tăng - O giảm"}$$
- **Phản ứng oxi hóa - khử** là phản ứng hóa học trong đó có sự chuyển dịch electron giữa các chất phản ứng.

### 2. Phương pháp Thăng bằng Electron (4 Bước Chuẩn)
1. **Bước 1**: Xác định số oxi hóa của các nguyên tố có sự thay đổi.
2. **Bước 2**: Viết quá trình oxi hóa và quá trình khử:
   $$\\begin{matrix} \\ce{Fe^0 -> Fe^{+3} + 3e} & (\\text{Quá trình oxi hóa}) \\\\ \\ce{N^{+5} + 3e -> N^{+2}} & (\\text{Quá trình khử}) \\end{matrix}$$
3. **Bước 3**: Tìm hệ số thích hợp sao cho:
   $$\\sum e_{\\text{nhường}} = \\sum e_{\\text{nhận}}$$
4. **Bước 4**: Đặt hệ số vào phương trình và kiểm tra bảo toàn nguyên tố (kim loại $\\rightarrow$ phi kim $\\rightarrow$ hydrogen $\\rightarrow$ oxygen).
   $$\\ce{Fe + 4HNO3 -> Fe(NO3)3 + NO ^ + 2H2O}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}",
        "\\ce{2KMnO4 + 16HCl -> 2KCl + 2MnCl2 + 5Cl2 ^ + 8H2O}",
        "\\ce{Fe3O4 + 10HNO3 -> 3Fe(NO3)3 + NO2 ^ + 5H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Số oxi hóa", iupac: "Oxidation State / Number", pronunciation: "/ˌɒksɪˈdeɪʃən steɪt/" },
        { old: "Chất khử", iupac: "Reducing Agent", pronunciation: "/rɪˈdjuːsɪŋ ˈeɪdʒənt/" },
        { old: "Chất oxi hóa", iupac: "Oxidizing Agent", pronunciation: "/ˈɒksɪdaɪzɪŋ ˈeɪdʒənt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn electron: Tổng mol e nhường luôn luôn bằng tổng mol e nhận: sum(n_kimloai * hoa_tri) = sum(n_spk * so_e_nhan).",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic10Kinetics.id,
      title: "Bài 1: Phản Ứng Oxi Hóa — Khử & Phương Pháp Thăng Bằng Electron",
      slug: "phan-ung-oxi-hoa-khu-va-thang-bang-electron-lop-10",
      summary: "Xác định số oxi hóa, nhận diện chất khử / chất oxi hóa theo khẩu quyết 'Khử cho - O nhận' và 4 bước cân bằng phương trình redox phức tạp.",
      contentMarkdown: `### 1. Các Khái niệm Cơ bản về Phản ứng Oxi hóa - Khử
- **Chất khử (chất bị oxi hóa)**: Là chất **nhường electron** $\\rightarrow$ Số oxi hóa tăng sau phản ứng.
- **Chất oxi hóa (chất bị khử)**: Là chất **nhận electron** $\\rightarrow$ Số oxi hóa giảm sau phản ứng.
- **Khẩu quyết ghi nhớ kinh điển**:
  $$\\text{"Khử cho - O nhận"} \\quad \\text{hoặc} \\quad \\text{"Khử tăng - O giảm"}$$
- **Phản ứng oxi hóa - khử** là phản ứng hóa học trong đó có sự chuyển dịch electron giữa các chất phản ứng.

### 2. Phương pháp Thăng bằng Electron (4 Bước Chuẩn)
1. **Bước 1**: Xác định số oxi hóa của các nguyên tố có sự thay đổi.
2. **Bước 2**: Viết quá trình oxi hóa và quá trình khử:
   $$\\begin{matrix} \\ce{Fe^0 -> Fe^{+3} + 3e} & (\\text{Quá trình oxi hóa}) \\\\ \\ce{N^{+5} + 3e -> N^{+2}} & (\\text{Quá trình khử}) \\end{matrix}$$
3. **Bước 3**: Tìm hệ số thích hợp sao cho:
   $$\\sum e_{\\text{nhường}} = \\sum e_{\\text{nhận}}$$
4. **Bước 4**: Đặt hệ số vào phương trình và kiểm tra bảo toàn nguyên tố (kim loại $\\rightarrow$ phi kim $\\rightarrow$ hydrogen $\\rightarrow$ oxygen).
   $$\\ce{Fe + 4HNO3 -> Fe(NO3)3 + NO ^ + 2H2O}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{3Cu + 8HNO3 -> 3Cu(NO3)2 + 2NO ^ + 4H2O}",
        "\\ce{2KMnO4 + 16HCl -> 2KCl + 2MnCl2 + 5Cl2 ^ + 8H2O}",
        "\\ce{Fe3O4 + 10HNO3 -> 3Fe(NO3)3 + NO2 ^ + 5H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Số oxi hóa", iupac: "Oxidation State / Number", pronunciation: "/ˌɒksɪˈdeɪʃən steɪt/" },
        { old: "Chất khử", iupac: "Reducing Agent", pronunciation: "/rɪˈdjuːsɪŋ ˈeɪdʒənt/" },
        { old: "Chất oxi hóa", iupac: "Oxidizing Agent", pronunciation: "/ˈɒksɪdaɪzɪŋ ˈeɪdʒənt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn electron: Tổng mol e nhường luôn luôn bằng tổng mol e nhận: sum(n_kimloai * hoa_tri) = sum(n_spk * so_e_nhan).",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2 Kinetics: Tốc độ phản ứng
  await prisma.lesson.upsert({
    where: { slug: "toc-do-phan-ung-va-cac-yeu-to-anh-huong-lop-10" },
    update: {
      topicId: topic10Kinetics.id,
      title: "Bài 2: Tốc Độ Phản Ứng & 5 Yếu Tố Ảnh Hưởng Thực Nghiệm",
      summary: "Khái niệm tốc độ phản ứng, công thức định luật tác dụng khối lượng Guldberg-Waage và ảnh hưởng của nồng độ, nhiệt độ, áp suất, diện tích tiếp xúc, chất xúc tác.",
      contentMarkdown: `### 1. Khái niệm Tốc độ Phản ứng Hóa học
- **Tốc độ phản ứng ($v$)** là đại lượng đặc trưng cho sự biến thiên nồng độ của một trong các chất phản ứng hoặc chất sản phẩm trong một đơn vị thời gian:
  $$\\overline{v} = \\pm \\frac{\\Delta C}{\\Delta t}$$
- **Định luật Tác dụng khối lượng (Guldberg — Waage)**:
  Cho phản ứng đơn giản: $\\ce{aA + bB -> cC + dD}$
  $$v = k \\cdot [\\ce{A}]^a \\cdot [\\ce{B}]^b$$
  *Trong đó*: $k$ là hằng số tốc độ phản ứng (chỉ phụ thuộc vào bản chất phản ứng và nhiệt độ).

### 2. Năm Yếu Tố Ảnh Hưởng Đến Tốc Độ Phản Ứng
1. **Nồng độ**: Khi tăng nồng độ chất phản ứng, số va chạm hiệu quả giữa các phân tử tăng $\\rightarrow$ Tốc độ phản ứng tăng.
2. **Nhiệt độ (Quy tắc Van 't Hoff)**: Khi nhiệt độ tăng lên mỗi $10^\\circ\\text{C}$, tốc độ phản ứng tăng từ $2$ đến $4$ lần (hệ số nhiệt độ $\\gamma$):
   $$\\frac{v_2}{v_1} = \\gamma^{\\frac{T_2 - T_1}{10}}$$
3. **Áp suất (dành riêng cho phản ứng có chất khí)**: Tăng áp suất làm giảm thể tích, nồng độ khí tăng $\\rightarrow$ Tốc độ phản ứng tăng.
4. **Diện tích bề mặt tiếp xúc (cho chất rắn)**: Nghiền nhỏ chất rắn làm tăng diện tích tiếp xúc $\\rightarrow$ Tốc độ phản ứng tăng vọt.
5. **Chất xúc tác**: Làm giảm năng lượng hoạt hóa ($E_a$) của phản ứng, tạo con đường phản ứng mới nhanh hơn nhiều mà không bị tiêu hao sau phản ứng.`,
      keyEquationsJson: JSON.stringify([
        "v = k \\cdot [\\ce{A}]^a \\cdot [\\ce{B}]^b",
        "\\frac{v_2}{v_1} = \\gamma^{\\frac{T_2 - T_1}{10}}",
        "\\Delta C = C_2 - C_1",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Tốc độ phản ứng", iupac: "Reaction Rate", pronunciation: "/riˈækʃən reɪt/" },
        { old: "Năng lượng hoạt hóa", iupac: "Activation Energy (Ea)", pronunciation: "/ˌæktɪˈveɪʃən ˈɛnərdʒi/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Chất xúc tác chỉ làm tăng tốc độ đạt tới trạng thái cân bằng, KHÔNG làm chuyển dịch cân bằng hóa học và không làm thay đổi hằng số Kc!",
      ]),
      durationMinutes: 40,
      orderIndex: 2,
    },
    create: {
      topicId: topic10Kinetics.id,
      title: "Bài 2: Tốc Độ Phản Ứng & 5 Yếu Tố Ảnh Hưởng Thực Nghiệm",
      slug: "toc-do-phan-ung-va-cac-yeu-to-anh-huong-lop-10",
      summary: "Khái niệm tốc độ phản ứng, công thức định luật tác dụng khối lượng Guldberg-Waage và ảnh hưởng của nồng độ, nhiệt độ, áp suất, diện tích tiếp xúc, chất xúc tác.",
      contentMarkdown: `### 1. Khái niệm Tốc độ Phản ứng Hóa học
- **Tốc độ phản ứng ($v$)** là đại lượng đặc trưng cho sự biến thiên nồng độ của một trong các chất phản ứng hoặc chất sản phẩm trong một đơn vị thời gian:
  $$\\overline{v} = \\pm \\frac{\\Delta C}{\\Delta t}$$
- **Định luật Tác dụng khối lượng (Guldberg — Waage)**:
  Cho phản ứng đơn giản: $\\ce{aA + bB -> cC + dD}$
  $$v = k \\cdot [\\ce{A}]^a \\cdot [\\ce{B}]^b$$
  *Trong đó*: $k$ là hằng số tốc độ phản ứng (chỉ phụ thuộc vào bản chất phản ứng và nhiệt độ).

### 2. Năm Yếu Tố Ảnh Hưởng Đến Tốc Độ Phản Ứng
1. **Nồng độ**: Khi tăng nồng độ chất phản ứng, số va chạm hiệu quả giữa các phân tử tăng $\\rightarrow$ Tốc độ phản ứng tăng.
2. **Nhiệt độ (Quy tắc Van 't Hoff)**: Khi nhiệt độ tăng lên mỗi $10^\\circ\\text{C}$, tốc độ phản ứng tăng từ $2$ đến $4$ lần (hệ số nhiệt độ $\\gamma$):
   $$\\frac{v_2}{v_1} = \\gamma^{\\frac{T_2 - T_1}{10}}$$
3. **Áp suất (dành riêng cho phản ứng có chất khí)**: Tăng áp suất làm giảm thể tích, nồng độ khí tăng $\\rightarrow$ Tốc độ phản ứng tăng.
4. **Diện tích bề mặt tiếp xúc (cho chất rắn)**: Nghiền nhỏ chất rắn làm tăng diện tích tiếp xúc $\\rightarrow$ Tốc độ phản ứng tăng vọt.
5. **Chất xúc tác**: Làm giảm năng lượng hoạt hóa ($E_a$) của phản ứng, tạo con đường phản ứng mới nhanh hơn nhiều mà không bị tiêu hao sau phản ứng.`,
      keyEquationsJson: JSON.stringify([
        "v = k \\cdot [\\ce{A}]^a \\cdot [\\ce{B}]^b",
        "\\frac{v_2}{v_1} = \\gamma^{\\frac{T_2 - T_1}{10}}",
        "\\Delta C = C_2 - C_1",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Tốc độ phản ứng", iupac: "Reaction Rate", pronunciation: "/riˈækʃən reɪt/" },
        { old: "Năng lượng hoạt hóa", iupac: "Activation Energy (Ea)", pronunciation: "/ˌæktɪˈveɪʃən ˈɛnərdʒi/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Chất xúc tác chỉ làm tăng tốc độ đạt tới trạng thái cân bằng, KHÔNG làm chuyển dịch cân bằng hóa học và không làm thay đổi hằng số Kc!",
      ]),
      durationMinutes: 40,
      orderIndex: 2,
    },
  });

  // ==========================================================================
  // LỚP 11: 1. CÂN BẰNG HÓA HỌC & THUYẾT ACID - BASE
  // ==========================================================================
  const topic11Equil = await prisma.topic.findUnique({
    where: { code: "CHEM11-CH1-EQUILIBRIUM" },
  });

  if (topic11Equil) {
    // Thêm Bài 2: Thuyết Acid Base & pH
    await prisma.lesson.upsert({
      where: { slug: "thuyet-acid-base-bronsted-lowry-va-thang-do-ph-lop-11" },
      update: {
        topicId: topic11Equil.id,
        title: "Bài 2: Thuyết Acid — Base Bronsted - Lowry & Thang Đo pH Trong Dung Dịch",
        summary: "Định nghĩa cho/nhận proton H+, chất lưỡng tính, tích số ion của nước Kw = 10^-14 và phương pháp chuẩn độ acid - base bằng phenolphthalein.",
        contentMarkdown: `### 1. Thuyết Acid — Base của Brønsted — Lowry
- **Acid**: Là chất có khả năng **cho proton ($\\ce{H+}$)**.
- **Base**: Là chất có khả năng **nhận proton ($\\ce{H+}$)**.
- **Chất lưỡng tính**: Vừa có khả năng cho proton vừa có khả năng nhận proton (ví dụ $\\ce{H2O, HCO3-, HSO3-, Al(OH)3}$):
  $$\\begin{matrix} \\ce{HCO3- + H+ -> CO2 ^ + H2O} & (\\text{Thể hiện tính base}) \\\\ \\ce{HCO3- + OH- -> CO3^{2-} + H2O} & (\\text{Thể hiện tính acid}) \\end{matrix}$$

### 2. Tích số Ion của Nước và Thang Đo pH
- Ở $25^\\circ\\text{C}$, nước nguyên chất phân ly cực yếu nhưng luôn có tích số ion không đổi:
  $$K_w = [\\ce{H+}] \\cdot [\\ce{OH-}] = 1.0 \\cdot 10^{-14}$$
- **Khái niệm pH**:
  $$\\text{pH} = -\\log[\\ce{H+}] \\quad \\iff \\quad [\\ce{H+}] = 10^{-\\text{pH}}$$
- Môi trường trung tính: $\\text{pH} = 7$ ($[\\ce{H+}] = [\\ce{OH-}] = 10^{-7}\\text{ M}$).
- Môi trường acid: $\\text{pH} < 7$ ($[\\ce{H+}] > 10^{-7}\\text{ M}$).
- Môi trường base: $\\text{pH} > 7$ ($[\\ce{H+}] < 10^{-7}\\text{ M}$).

### 3. Phương pháp Chuẩn độ Acid — Base
- Chuẩn độ dung dịch $\\ce{HCl}$ bằng dung dịch $\\ce{NaOH}$ tiêu chuẩn với chỉ thị phenolphthalein:
  $$\\ce{HCl + NaOH -> NaCl + H2O}$$
  *Điểm tương đương*: Khi dung dịch chuyển từ không màu sang hồng nhạt bền trong $30\\text{ giây}$:
  $$C_{\\ce{HCl}} \\cdot V_{\\ce{HCl}} = C_{\\ce{NaOH}} \\cdot V_{\\ce{NaOH}}$$`,
        keyEquationsJson: JSON.stringify([
          "K_w = [\\ce{H+}] \\cdot [\\ce{OH-}] = 10^{-14}",
          "\\text{pH} + \\text{pOH} = 14",
          "C_A \\cdot V_A = C_B \\cdot V_B",
        ]),
        iupacGlossaryJson: JSON.stringify([
          { old: "Lưỡng tính", iupac: "Amphoteric Substance", pronunciation: "/ˌæmfəˈtɛrɪk/" },
          { old: "Điểm tương đương", iupac: "Equivalence Point", pronunciation: "/ɪˈkwɪvələns pɔɪnt/" },
        ]),
        conservationTipsJson: JSON.stringify([
          "Định luật bảo toàn điện tích trong dung dịch: Tổng mol điện tích dương luôn bằng tổng mol điện tích âm: sum(n_cation * hoa_tri) = sum(n_anion * hoa_tri).",
        ]),
        durationMinutes: 45,
        orderIndex: 2,
      },
      create: {
        topicId: topic11Equil.id,
        title: "Bài 2: Thuyết Acid — Base Bronsted - Lowry & Thang Đo pH Trong Dung Dịch",
        slug: "thuyet-acid-base-bronsted-lowry-va-thang-do-ph-lop-11",
        summary: "Định nghĩa cho/nhận proton H+, chất lưỡng tính, tích số ion của nước Kw = 10^-14 và phương pháp chuẩn độ acid - base bằng phenolphthalein.",
        contentMarkdown: `### 1. Thuyết Acid — Base của Brønsted — Lowry
- **Acid**: Là chất có khả năng **cho proton ($\\ce{H+}$)**.
- **Base**: Là chất có khả năng **nhận proton ($\\ce{H+}$)**.
- **Chất lưỡng tính**: Vừa có khả năng cho proton vừa có khả năng nhận proton (ví dụ $\\ce{H2O, HCO3-, HSO3-, Al(OH)3}$):
  $$\\begin{matrix} \\ce{HCO3- + H+ -> CO2 ^ + H2O} & (\\text{Thể hiện tính base}) \\\\ \\ce{HCO3- + OH- -> CO3^{2-} + H2O} & (\\text{Thể hiện tính acid}) \\end{matrix}$$

### 2. Tích số Ion của Nước và Thang Đo pH
- Ở $25^\\circ\\text{C}$, nước nguyên chất phân ly cực yếu nhưng luôn có tích số ion không đổi:
  $$K_w = [\\ce{H+}] \\cdot [\\ce{OH-}] = 1.0 \\cdot 10^{-14}$$
- **Khái niệm pH**:
  $$\\text{pH} = -\\log[\\ce{H+}] \\quad \\iff \\quad [\\ce{H+}] = 10^{-\\text{pH}}$$
- Môi trường trung tính: $\\text{pH} = 7$ ($[\\ce{H+}] = [\\ce{OH-}] = 10^{-7}\\text{ M}$).
- Môi trường acid: $\\text{pH} < 7$ ($[\\ce{H+}] > 10^{-7}\\text{ M}$).
- Môi trường base: $\\text{pH} > 7$ ($[\\ce{H+}] < 10^{-7}\\text{ M}$).

### 3. Phương pháp Chuẩn độ Acid — Base
- Chuẩn độ dung dịch $\\ce{HCl}$ bằng dung dịch $\\ce{NaOH}$ tiêu chuẩn với chỉ thị phenolphthalein:
  $$\\ce{HCl + NaOH -> NaCl + H2O}$$
  *Điểm tương đương*: Khi dung dịch chuyển từ không màu sang hồng nhạt bền trong $30\\text{ giây}$:
  $$C_{\\ce{HCl}} \\cdot V_{\\ce{HCl}} = C_{\\ce{NaOH}} \\cdot V_{\\ce{NaOH}}$$`,
        keyEquationsJson: JSON.stringify([
          "K_w = [\\ce{H+}] \\cdot [\\ce{OH-}] = 10^{-14}",
          "\\text{pH} + \\text{pOH} = 14",
          "C_A \\cdot V_A = C_B \\cdot V_B",
        ]),
        iupacGlossaryJson: JSON.stringify([
          { old: "Lưỡng tính", iupac: "Amphoteric Substance", pronunciation: "/ˌæmfəˈtɛrɪk/" },
          { old: "Điểm tương đương", iupac: "Equivalence Point", pronunciation: "/ɪˈkwɪvələns pɔɪnt/" },
        ]),
        conservationTipsJson: JSON.stringify([
          "Định luật bảo toàn điện tích trong dung dịch: Tổng mol điện tích dương luôn bằng tổng mol điện tích âm: sum(n_cation * hoa_tri) = sum(n_anion * hoa_tri).",
        ]),
        durationMinutes: 45,
        orderIndex: 2,
      },
    });
  }

  // ==========================================================================
  // LỚP 11: 2. NITROGEN, SULFUR & MƯA ACID
  // ==========================================================================
  const topic11Nitro = await prisma.topic.upsert({
    where: { code: "CHEM11-CH2-NITRO" },
    update: {
      title: "Nitrogen, Sulfur và Hiện tượng Mưa acid",
      grade: 11,
      description: "Đơn chất Nitrogen, Ammonia và ion ammonium; Sulfur, sulfuric acid đặc và cơ chế hình thành mưa acid hủy hoại môi trường.",
    },
    create: {
      code: "CHEM11-CH2-NITRO",
      elementSymbol: "N",
      atomicNumber: 7,
      atomicMass: "14.007 u",
      title: "Nitrogen, Sulfur và Hiện tượng Mưa acid",
      grade: 11,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#3B82F6",
      description: "Đơn chất Nitrogen, Ammonia và ion ammonium; Sulfur, sulfuric acid đặc và cơ chế hình thành mưa acid hủy hoại môi trường.",
      iupacTermsJson: JSON.stringify([
        { symbol: "NH3", oldName: "Amoniac", iupacName: "Ammonia" },
        { symbol: "H2SO4", oldName: "Axit sunfuric", iupacName: "Sulfuric acid" },
      ]),
      orderIndex: 2,
    },
  });

  // Bài 1 Nitro: Ammonia & Muối Ammonium
  await prisma.lesson.upsert({
    where: { slug: "nitrogen-ammonia-va-muoi-ammonium-lop-11" },
    update: {
      topicId: topic11Nitro.id,
      title: "Bài 1: Đơn Chất Nitrogen, Khí Ammonia & Muối Ammonium",
      summary: "Liên kết ba siêu bền N=N trong phân tử nitơ, tính base yếu và tính khử mạnh của khí ammonia, phản ứng tổng hợp Haber-Bosch công nghiệp.",
      contentMarkdown: `### 1. Đơn chất Nitrogen ($\\ce{N2}$)
- Phân tử gồm 2 nguyên tử liên kết với nhau bằng **liên kết ba rất bền vững** ($\\ce{N \\equiv N}$), năng lượng liên kết cực lớn ($945\\text{ kJ/mol}$).
- Ở nhiệt độ thường, nitrogen trơ về mặt hóa học, được dùng để bảo quản thực phẩm và chống cháy nổ.
- Ở nhiệt độ cao hoặc có tia lửa điện:
  $$\\ce{N2 + O2 <=>[3000^\\circ\\text{C}] 2NO}$$

### 2. Khí Ammonia ($\\ce{NH3}$)
- **Tính base yếu**: Do nguyên tử $\\ce{N}$ còn cặp electron tự do chưa liên kết, dễ nhận $\\ce{H+}$:
  $$\\ce{NH3 + H2O <=> NH4+ + OH-}$$
- **Tính khử mạnh (do $\\ce{N}$ có số oxi hóa cực tiểu $-3$)**:
  $$\\ce{4NH3 + 5O2 ->[Pt, 850^\\circ\\text{C}] 4NO + 6H2O}$$
  $$\\ce{2NH3 + 3CuO ->[t^\\circ] 3Cu + N2 ^ + 3H2O}$$

### 3. Phản ứng Tổng hợp Haber — Bosch
- Sản xuất ammonia từ nitrogen và hydrogen trong công nghiệp:
  $$\\ce{N2 (k) + 3H2 (k) <=>[Fe, 450^\\circ\\text{C}, 200\\text{ bar}] 2NH3 (k)} \\quad \\Delta_r H^\\circ_{298} = -92\\text{ kJ}$$
- *Nguyên lý Le Chatelier ứng dụng*: Để tăng hiệu suất tạo $\\ce{NH3}$, cần tăng áp suất cao (vì phản ứng giảm số mol khí $4 \\rightarrow 2$) và hạ nhiệt độ thích hợp kèm xúc tác sắt.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{N2 + 3H2 <=>[Fe, t^\\circ, p] 2NH3}",
        "\\ce{NH3 + HCl -> NH4Cl (khói trắng)}",
        "\\ce{2NH3 + 3Cl2 -> N2 + 6HCl}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Khí Amoniac", iupac: "Ammonia gas", pronunciation: "/əˈmoʊniə/" },
        { old: "Phân bón đạm", iupac: "Nitrogen Fertilizer", pronunciation: "/ˈnaɪtrədʒən ˈfɜːrtəlaɪzər/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Trong phản ứng tổng hợp NH3: Delta_n_khí = 2 * n_N2_phản_ứng = 2/3 * n_H2_phản_ứng = n_NH3_tạo_thành.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic11Nitro.id,
      title: "Bài 1: Đơn Chất Nitrogen, Khí Ammonia & Muối Ammonium",
      slug: "nitrogen-ammonia-va-muoi-ammonium-lop-11",
      summary: "Liên kết ba siêu bền N=N trong phân tử nitơ, tính base yếu và tính khử mạnh của khí ammonia, phản ứng tổng hợp Haber-Bosch công nghiệp.",
      contentMarkdown: `### 1. Đơn chất Nitrogen ($\\ce{N2}$)
- Phân tử gồm 2 nguyên tử liên kết với nhau bằng **liên kết ba rất bền vững** ($\\ce{N \\equiv N}$), năng lượng liên kết cực lớn ($945\\text{ kJ/mol}$).
- Ở nhiệt độ thường, nitrogen trơ về mặt hóa học, được dùng để bảo quản thực phẩm và chống cháy nổ.
- Ở nhiệt độ cao hoặc có tia lửa điện:
  $$\\ce{N2 + O2 <=>[3000^\\circ\\text{C}] 2NO}$$

### 2. Khí Ammonia ($\\ce{NH3}$)
- **Tính base yếu**: Do nguyên tử $\\ce{N}$ còn cặp electron tự do chưa liên kết, dễ nhận $\\ce{H+}$:
  $$\\ce{NH3 + H2O <=> NH4+ + OH-}$$
- **Tính khử mạnh (do $\\ce{N}$ có số oxi hóa cực tiểu $-3$)**:
  $$\\ce{4NH3 + 5O2 ->[Pt, 850^\\circ\\text{C}] 4NO + 6H2O}$$
  $$\\ce{2NH3 + 3CuO ->[t^\\circ] 3Cu + N2 ^ + 3H2O}$$

### 3. Phản ứng Tổng hợp Haber — Bosch
- Sản xuất ammonia từ nitrogen và hydrogen trong công nghiệp:
  $$\\ce{N2 (k) + 3H2 (k) <=>[Fe, 450^\\circ\\text{C}, 200\\text{ bar}] 2NH3 (k)} \\quad \\Delta_r H^\\circ_{298} = -92\\text{ kJ}$$
- *Nguyên lý Le Chatelier ứng dụng*: Để tăng hiệu suất tạo $\\ce{NH3}$, cần tăng áp suất cao (vì phản ứng giảm số mol khí $4 \\rightarrow 2$) và hạ nhiệt độ thích hợp kèm xúc tác sắt.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{N2 + 3H2 <=>[Fe, t^\\circ, p] 2NH3}",
        "\\ce{NH3 + HCl -> NH4Cl (khói trắng)}",
        "\\ce{2NH3 + 3Cl2 -> N2 + 6HCl}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Khí Amoniac", iupac: "Ammonia gas", pronunciation: "/əˈmoʊniə/" },
        { old: "Phân bón đạm", iupac: "Nitrogen Fertilizer", pronunciation: "/ˈnaɪtrədʒən ˈfɜːrtəlaɪzər/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Trong phản ứng tổng hợp NH3: Delta_n_khí = 2 * n_N2_phản_ứng = 2/3 * n_H2_phản_ứng = n_NH3_tạo_thành.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2 Nitro: Sulfur, H2SO4 và Mưa acid
  await prisma.lesson.upsert({
    where: { slug: "sulfur-sulfuric-acid-va-mua-acid-lop-11" },
    update: {
      topicId: topic11Nitro.id,
      title: "Bài 2: Sulfur, Sulfuric Acid Đặc & Hiện Tượng Mưa Acid",
      summary: "Tính háo nước mãnh liệt của H2SO4 đặc, tính oxi hóa mạnh đưa kim loại lên hóa trị cao nhất và chuỗi phản ứng hình thành mưa acid pH < 5.6.",
      contentMarkdown: `### 1. Tính chất Đặc sắc của Sulfuric Acid Đặc ($\\ce{H2SO4}$)
1. **Tính háo nước cực mạnh**:
   - Than hóa đường saccharose tạo cột than đen xốp bốc khói mùi hắc:
     $$\\ce{C12H22O11 ->[H2SO4 \\text{ đặc}] 12C + 11H2O}$$
     $$\\ce{C + 2H2SO4 \\text{ đặc} ->[t^\\circ] CO2 ^ + 2SO2 ^ + 2H2O}$$
2. **Tính oxi hóa rất mạnh**:
   - Tác dụng với hầu hết kim loại (trừ $\\ce{Au, Pt}$), không giải phóng $\\ce{H2}$:
     $$\\ce{Cu + 2H2SO4 \\text{ đặc} ->[t^\\circ] CuSO4 + SO2 ^ + 2H2O}$$
   - *Lưu ý*: $\\ce{Al, Fe, Cr}$ bị **thụ động hóa** trong $\\ce{H2SO4}$ đặc nguội và $\\ce{HNO3}$ đặc nguội.

### 2. Hiện tượng Mưa Acid (Acid Rain)
- Mưa bình thường có $\\text{pH} \\approx 5.6$ do hòa tan $\\ce{CO2}$. Mưa acid là nước mưa có $\\text{pH} < 5.6$.
- **Nguyên nhân chính**: Do khí thải $\\ce{SO2}$ và các oxide của nitrogen ($\\ce{NO_x}$) từ khí thải công nghiệp, nhà máy nhiệt điện và động cơ giao thông.
- **Cơ chế hình thành acid trong khí quyển**:
  $$\\ce{2SO2 + O2 + 2H2O ->[xúc tác khói bụi] 2H2SO4}$$
  $$\\ce{4NO2 + O2 + 2H2O -> 4HNO3}$$
- *Tác hại*: Ăn mòn các công trình đá vôi kim loại, phá hủy rừng cây và làm chua hóa đất ao hồ giết chết sinh vật thủy sinh.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Cu + 2H2SO4 ->[t^\\circ] CuSO4 + SO2 ^ + 2H2O}",
        "\\ce{2SO2 + O2 + 2H2O -> 2H2SO4}",
        "\\ce{CaCO3 + H2SO4 -> CaSO4 + CO2 ^ + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Mưa axit", iupac: "Acid Rain", pronunciation: "/ˈæsɪd reɪn/" },
        { old: "Thụ động hóa", iupac: "Passivation", pronunciation: "/ˌpæsɪˈveɪʃən/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Thụ động hóa kim loại Al, Fe, Cr chỉ xảy ra trong acid đặc NGUỘI, khi đun nóng phản ứng vẫn diễn ra mãnh liệt!",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic11Nitro.id,
      title: "Bài 2: Sulfur, Sulfuric Acid Đặc & Hiện Tượng Mưa Acid",
      slug: "sulfur-sulfuric-acid-va-mua-acid-lop-11",
      summary: "Tính háo nước mãnh liệt của H2SO4 đặc, tính oxi hóa mạnh đưa kim loại lên hóa trị cao nhất và chuỗi phản ứng hình thành mưa acid pH < 5.6.",
      contentMarkdown: `### 1. Tính chất Đặc sắc của Sulfuric Acid Đặc ($\\ce{H2SO4}$)
1. **Tính háo nước cực mạnh**:
   - Than hóa đường saccharose tạo cột than đen xốp bốc khói mùi hắc:
     $$\\ce{C12H22O11 ->[H2SO4 \\text{ đặc}] 12C + 11H2O}$$
     $$\\ce{C + 2H2SO4 \\text{ đặc} ->[t^\\circ] CO2 ^ + 2SO2 ^ + 2H2O}$$
2. **Tính oxi hóa rất mạnh**:
   - Tác dụng với hầu hết kim loại (trừ $\\ce{Au, Pt}$), không giải phóng $\\ce{H2}$:
     $$\\ce{Cu + 2H2SO4 \\text{ đặc} ->[t^\\circ] CuSO4 + SO2 ^ + 2H2O}$$
   - *Lưu ý*: $\\ce{Al, Fe, Cr}$ bị **thụ động hóa** trong $\\ce{H2SO4}$ đặc nguội và $\\ce{HNO3}$ đặc nguội.

### 2. Hiện tượng Mưa Acid (Acid Rain)
- Mưa bình thường có $\\text{pH} \\approx 5.6$ do hòa tan $\\ce{CO2}$. Mưa acid là nước mưa có $\\text{pH} < 5.6$.
- **Nguyên nhân chính**: Do khí thải $\\ce{SO2}$ và các oxide của nitrogen ($\\ce{NO_x}$) từ khí thải công nghiệp, nhà máy nhiệt điện và động cơ giao thông.
- **Cơ chế hình thành acid trong khí quyển**:
  $$\\ce{2SO2 + O2 + 2H2O ->[xúc tác khói bụi] 2H2SO4}$$
  $$\\ce{4NO2 + O2 + 2H2O -> 4HNO3}$$
- *Tác hại*: Ăn mòn các công trình đá vôi kim loại, phá hủy rừng cây và làm chua hóa đất ao hồ giết chết sinh vật thủy sinh.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Cu + 2H2SO4 ->[t^\\circ] CuSO4 + SO2 ^ + 2H2O}",
        "\\ce{2SO2 + O2 + 2H2O -> 2H2SO4}",
        "\\ce{CaCO3 + H2SO4 -> CaSO4 + CO2 ^ + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Mưa axit", iupac: "Acid Rain", pronunciation: "/ˈæsɪd reɪn/" },
        { old: "Thụ động hóa", iupac: "Passivation", pronunciation: "/ˌpæsɪˈveɪʃən/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Thụ động hóa kim loại Al, Fe, Cr chỉ xảy ra trong acid đặc NGUỘI, khi đun nóng phản ứng vẫn diễn ra mãnh liệt!",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  // ==========================================================================
  // LỚP 12: 4. POLYMER VÀ VẬT LIỆU POLYMER
  // ==========================================================================
  const topic12Poly = await prisma.topic.upsert({
    where: { code: "CHEM12-CH4-POLY" },
    update: {
      title: "Polymer và Vật liệu Polymer",
      grade: 12,
      description: "Phản ứng trùng hợp, trùng ngưng; vật liệu chất dẻo PE, PVC, PP; tơ tự nhiên/tổng hợp (Nylon-6,6, Nitron) và cao su đàn hồi.",
    },
    create: {
      code: "CHEM12-CH4-POLY",
      elementSymbol: "Po",
      atomicNumber: 6,
      atomicMass: "28.085 u",
      title: "Polymer và Vật liệu Polymer",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#EC4899",
      description: "Phản ứng trùng hợp, trùng ngưng; vật liệu chất dẻo PE, PVC, PP; tơ tự nhiên/tổng hợp (Nylon-6,6, Nitron) và cao su đàn hồi.",
      iupacTermsJson: JSON.stringify([
        { symbol: "PE", oldName: "Nhựa PE", iupacName: "Polyethylene" },
        { symbol: "PVC", oldName: "Nhựa PVC", iupacName: "Poly(vinyl chloride)" },
        { symbol: "Nylon", oldName: "Tơ nilon", iupacName: "Polyamide (Nylon)" },
      ]),
      orderIndex: 4,
    },
  });

  // Bài 1 Poly: Đại cương Polymer
  await prisma.lesson.upsert({
    where: { slug: "dai-cuong-polymer-trung-hop-va-trung-ngung-lop-12" },
    update: {
      topicId: topic12Poly.id,
      title: "Bài 1: Đại Cương Polymer — Phản Ứng Trùng Hợp & Trùng Ngưng",
      summary: "Khái niệm mắt xích monome, hệ số polime hóa n, phân loại polymer thiên nhiên / nhân tạo / tổng hợp và 2 cơ chế điều chế quan trọng nhất.",
      contentMarkdown: `### 1. Khái niệm và Danh pháp Polymer
- **Polymer** là những hợp chất có phân tử khối rất lớn do nhiều đơn vị nhỏ (**mắt xích**) liên kết với nhau tạo nên.
- Hệ số $n$ được gọi là **hệ số trùng hợp** hay độ polymer hóa.
- **Cách gọi tên**: Ghép tiền tố **Poly** + **[Tên monomer tương ứng]**:
  + $\\ce{-(CH2-CH2-)_n}$: **Polyethylene** (PE).
  + $\\ce{-(CH2-CH(Cl)-)_n}$: **Poly(vinyl chloride)** (PVC).
  + $\\ce{-(CH2-CH(CN)-)_n}$: **Polyacrylonitrile** (Tơ nitron hay olon).

### 2. Phản ứng Điều chế Polymer
1. **Phản ứng Trùng hợp (Polymerization)**:
   - Là quá trình kết hợp nhiều phân tử nhỏ (monomer) giống nhau hay tương tự nhau thành phân tử lớn (polymer).
   - *Điều kiện monomer*: Phân tử phải có **liên kết đôi $\\ce{C=C}$** hoặc vòng kém bền có thể mở vòng:
     $$n\\ce{CH2=CH2 ->[t^\\circ, p, xt] -(CH2-CH2-)_n}$$
2. **Phản ứng Trùng ngưng (Polycondensation)**:
   - Là quá trình kết hợp nhiều monomer tạo thành polymer, đồng thời **giải phóng các phân tử nhỏ khác (thường là nước $\\ce{H2O}$)**.
   - *Điều kiện monomer*: Phải có **ít nhất 2 nhóm chức có khả năng phản ứng** (như $-\\ce{COOH}, -\\ce{NH2}, -\\ce{OH}$):
     $$n\\ce{H2N-[CH2]5-COOH ->[t^\\circ] -(NH-[CH2]5-CO-)_n + nH2O} \\quad (\\text{Nylon-6})$$`,
      keyEquationsJson: JSON.stringify([
        "n\\ce{CH2=CH-Cl ->[t^\\circ, xt] -(CH2-CHCl-)_n}",
        "n\\ce{CH2=C(CH3)COOCH3 -> -(CH2-C(CH3)(COOCH3)-)_n}",
        "n\\ce{H2N-(CH2)6-NH2 + nHOOC-(CH2)4-COOH -> -(NH-(CH2)6-NH-CO-(CH2)4-CO-)_n + 2nH2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Trùng hợp", iupac: "Addition Polymerization", pronunciation: "/əˈdɪʃən pəˌlɪmərəˈzeɪʃən/" },
        { old: "Trùng ngưng", iupac: "Condensation Polymerization", pronunciation: "/ˌkɒndɛnˈseɪʃən/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Khối lượng phân tử polymer: M_polymer = n * M_mắt_xích. Bài toán cho M và n suy ra loại monomer ngay lập tức!",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic12Poly.id,
      title: "Bài 1: Đại Cương Polymer — Phản Ứng Trùng Hợp & Trùng Ngưng",
      slug: "dai-cuong-polymer-trung-hop-va-trung-ngung-lop-12",
      summary: "Khái niệm mắt xích monome, hệ số polime hóa n, phân loại polymer thiên nhiên / nhân tạo / tổng hợp và 2 cơ chế điều chế quan trọng nhất.",
      contentMarkdown: `### 1. Khái niệm và Danh pháp Polymer
- **Polymer** là những hợp chất có phân tử khối rất lớn do nhiều đơn vị nhỏ (**mắt xích**) liên kết với nhau tạo nên.
- Hệ số $n$ được gọi là **hệ số trùng hợp** hay độ polymer hóa.
- **Cách gọi tên**: Ghép tiền tố **Poly** + **[Tên monomer tương ứng]**:
  + $\\ce{-(CH2-CH2-)_n}$: **Polyethylene** (PE).
  + $\\ce{-(CH2-CH(Cl)-)_n}$: **Poly(vinyl chloride)** (PVC).
  + $\\ce{-(CH2-CH(CN)-)_n}$: **Polyacrylonitrile** (Tơ nitron hay olon).

### 2. Phản ứng Điều chế Polymer
1. **Phản ứng Trùng hợp (Polymerization)**:
   - Là quá trình kết hợp nhiều phân tử nhỏ (monomer) giống nhau hay tương tự nhau thành phân tử lớn (polymer).
   - *Điều kiện monomer*: Phân tử phải có **liên kết đôi $\\ce{C=C}$** hoặc vòng kém bền có thể mở vòng:
     $$n\\ce{CH2=CH2 ->[t^\\circ, p, xt] -(CH2-CH2-)_n}$$
2. **Phản ứng Trùng ngưng (Polycondensation)**:
   - Là quá trình kết hợp nhiều monomer tạo thành polymer, đồng thời **giải phóng các phân tử nhỏ khác (thường là nước $\\ce{H2O}$)**.
   - *Điều kiện monomer*: Phải có **ít nhất 2 nhóm chức có khả năng phản ứng** (như $-\\ce{COOH}, -\\ce{NH2}, -\\ce{OH}$):
     $$n\\ce{H2N-[CH2]5-COOH ->[t^\\circ] -(NH-[CH2]5-CO-)_n + nH2O} \\quad (\\text{Nylon-6})$$`,
      keyEquationsJson: JSON.stringify([
        "n\\ce{CH2=CH-Cl ->[t^\\circ, xt] -(CH2-CHCl-)_n}",
        "n\\ce{CH2=C(CH3)COOCH3 -> -(CH2-C(CH3)(COOCH3)-)_n}",
        "n\\ce{H2N-(CH2)6-NH2 + nHOOC-(CH2)4-COOH -> -(NH-(CH2)6-NH-CO-(CH2)4-CO-)_n + 2nH2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Trùng hợp", iupac: "Addition Polymerization", pronunciation: "/əˈdɪʃən pəˌlɪmərəˈzeɪʃən/" },
        { old: "Trùng ngưng", iupac: "Condensation Polymerization", pronunciation: "/ˌkɒndɛnˈseɪʃən/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Khối lượng phân tử polymer: M_polymer = n * M_mắt_xích. Bài toán cho M và n suy ra loại monomer ngay lập tức!",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2 Poly: Vật liệu Polymer thông dụng
  await prisma.lesson.upsert({
    where: { slug: "vat-lieu-polymer-chat-deo-to-va-cao-su-lop-12" },
    update: {
      topicId: topic12Poly.id,
      title: "Bài 2: Các Vật Liệu Polymer: Chất Dẻo, Tơ Sợi & Cao Su Đàn Hồi",
      summary: "Ứng dụng và điều chế chất dẻo (PE, PVC, Plexiglas), các loại tơ polyamide (Nylon-6,6), tơ vinylic và quá trình lưu hóa cao su bằng lưu huỳnh.",
      contentMarkdown: `### 1. Chất Dẻo (Plastics)
- **Poly(methyl methacrylate) (Plexiglas / Thủy tinh hữu cơ)**:
  $$n\\ce{CH2=C(CH3)COOCH3 ->[t^\\circ, xt] -(CH2-C(CH3)(COOCH3)-)_n}$$
  *Đặc tính*: Trong suốt, cho $90\\%$ ánh sáng truyền qua, dùng làm kính máy bay, kính bảo hộ, răng giả.
- **Poly(phenol - formaldehyde) (PPF)**: Có 3 dạng nhựa Novolac, Rezol và Rezit (mạng không gian bakelite cách điện, cách nhiệt).

### 2. Tơ Sợi (Fibers)
1. **Tơ tổng hợp**:
   - **Tơ Polyamide (chứa liên kết $-\\ce{CO-NH-}$)**: Kém bền trong môi trường acid và môi trường kiềm (bị thủy phân).
     + *Nylon-6,6*: Trùng ngưng hexamethylenediamine và adipic acid.
     + *Nylon-6 (tơ capron)* và *Nylon-7 (tơ enang)*.
   - **Tơ Vinylic**: *Tơ nitron (olon)* trùng hợp từ acrylonitrile $\\ce{CH2=CH-CN}$, giữ nhiệt rất tốt nên dùng dệt áo len ấm.
2. **Tơ bán tổng hợp (nhân tạo)**: Có nguồn gốc từ cellulose thiên nhiên được chế biến hóa học, gồm **Tơ Viscose** và **Tơ Cellulose acetate**.

### 3. Cao Su (Rubbers) và Quá trình Lưu Hóa
- **Cao su Buna**: Trùng hợp buta-1,3-diene với xúc tác Na:
  $$n\\ce{CH2=CH-CH=CH2 ->[Na, t^\\circ, p] -(CH2-CH=CH-CH2-)_n}$$
- **Cao su lưu hóa**: Đun cao su thiên nhiên với lưu huỳnh ($S$) ở $130 - 150^\\circ\\text{C}$ tạo các cầu nối đisulfide $-\\ce{S-S}-$ giữa các mạch, tạo mạng lưới không gian có độ đàn hồi cao và chịu nhiệt tốt hơn nhiều.`,
      keyEquationsJson: JSON.stringify([
        "n\\ce{CH2=CH-CH=CH2 ->[Na, t^\\circ] -(CH2-CH=CH-CH2-)_n}",
        "n\\ce{CH2=C(CH3)-CH=CH2 -> -(CH2-C(CH3)=CH-CH2-)_n}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Thủy tinh hữu cơ", iupac: "Poly(methyl methacrylate) / PMMA", pronunciation: "/ˌpɒli ˈmɛθəl məˈθækrɪleɪt/" },
        { old: "Lưu hóa cao su", iupac: "Vulcanization", pronunciation: "/ˌvʌlkənaɪˈzeɪʃən/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Ghi nhớ câu hỏi nhận diện: Tơ bán tổng hợp (nhân tạo) chỉ gồm 2 loại: Tơ Visco và Tơ Acetate. Còn Nylon và Nitron là tơ tổng hợp hoàn toàn!",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic12Poly.id,
      title: "Bài 2: Các Vật Liệu Polymer: Chất Dẻo, Tơ Sợi & Cao Su Đàn Hồi",
      slug: "vat-lieu-polymer-chat-deo-to-va-cao-su-lop-12",
      summary: "Ứng dụng và điều chế chất dẻo (PE, PVC, Plexiglas), các loại tơ polyamide (Nylon-6,6), tơ vinylic và quá trình lưu hóa cao su bằng lưu huỳnh.",
      contentMarkdown: `### 1. Chất Dẻo (Plastics)
- **Poly(methyl methacrylate) (Plexiglas / Thủy tinh hữu cơ)**:
  $$n\\ce{CH2=C(CH3)COOCH3 ->[t^\\circ, xt] -(CH2-C(CH3)(COOCH3)-)_n}$$
  *Đặc tính*: Trong suốt, cho $90\\%$ ánh sáng truyền qua, dùng làm kính máy bay, kính bảo hộ, răng giả.
- **Poly(phenol - formaldehyde) (PPF)**: Có 3 dạng nhựa Novolac, Rezol và Rezit (mạng không gian bakelite cách điện, cách nhiệt).

### 2. Tơ Sợi (Fibers)
1. **Tơ tổng hợp**:
   - **Tơ Polyamide (chứa liên kết $-\\ce{CO-NH-}$)**: Kém bền trong môi trường acid và môi trường kiềm (bị thủy phân).
     + *Nylon-6,6*: Trùng ngưng hexamethylenediamine và adipic acid.
     + *Nylon-6 (tơ capron)* và *Nylon-7 (tơ enang)*.
   - **Tơ Vinylic**: *Tơ nitron (olon)* trùng hợp từ acrylonitrile $\\ce{CH2=CH-CN}$, giữ nhiệt rất tốt nên dùng dệt áo len ấm.
2. **Tơ bán tổng hợp (nhân tạo)**: Có nguồn gốc từ cellulose thiên nhiên được chế biến hóa học, gồm **Tơ Viscose** và **Tơ Cellulose acetate**.

### 3. Cao Su (Rubbers) và Quá trình Lưu Hóa
- **Cao su Buna**: Trùng hợp buta-1,3-diene với xúc tác Na:
  $$n\\ce{CH2=CH-CH=CH2 ->[Na, t^\\circ, p] -(CH2-CH=CH-CH2-)_n}$$
- **Cao su lưu hóa**: Đun cao su thiên nhiên với lưu huỳnh ($S$) ở $130 - 150^\\circ\\text{C}$ tạo các cầu nối đisulfide $-\\ce{S-S}-$ giữa các mạch, tạo mạng lưới không gian có độ đàn hồi cao và chịu nhiệt tốt hơn nhiều.`,
      keyEquationsJson: JSON.stringify([
        "n\\ce{CH2=CH-CH=CH2 ->[Na, t^\\circ] -(CH2-CH=CH-CH2-)_n}",
        "n\\ce{CH2=C(CH3)-CH=CH2 -> -(CH2-C(CH3)=CH-CH2-)_n}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Thủy tinh hữu cơ", iupac: "Poly(methyl methacrylate) / PMMA", pronunciation: "/ˌpɒli ˈmɛθəl məˈθækrɪleɪt/" },
        { old: "Lưu hóa cao su", iupac: "Vulcanization", pronunciation: "/ˌvʌlkənaɪˈzeɪʃən/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Ghi nhớ câu hỏi nhận diện: Tơ bán tổng hợp (nhân tạo) chỉ gồm 2 loại: Tơ Visco và Tơ Acetate. Còn Nylon và Nitron là tơ tổng hợp hoàn toàn!",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  console.log("=== HOÀN TẤT SEEDING TOÀN BỘ GIÁO TRÌNH CHEMVERSE ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
