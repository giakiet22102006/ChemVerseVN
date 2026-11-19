import { PrismaClient, QuestionType, TextbookSeries } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 [ChemVerse VN] Bắt đầu chuẩn hóa và mở rộng trọn bộ Lộ trình Bài học Hóa học THPT (Lớp 10, 11, 12)...");

  // ==========================================================================
  // LỚP 12: CHUYÊN ĐỀ 1 — ESTER - LIPID. XÀ PHÒNG VÀ CHẤT GIẶT RỬA
  // ==========================================================================
  const topic12Ester = await prisma.topic.upsert({
    where: { code: "CHEM12-CH1-ESTER" },
    update: {
      title: "Ester — Lipid. Xà phòng và Chất giặt rửa (Lớp 12)",
      description: "Chuyên đề trọng tâm thi Tốt nghiệp THPT 2025: Danh pháp IUPAC, phản ứng thủy phân trong môi trường acid/kiềm, chất béo Triglyceride và cơ chế xà phòng hóa thực tiễn.",
    },
    create: {
      code: "CHEM12-CH1-ESTER",
      elementSymbol: "Es",
      atomicNumber: 12,
      atomicMass: "88.11 u",
      title: "Ester — Lipid. Xà phòng và Chất giặt rửa (Lớp 12)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#00F5D4",
      description: "Chuyên đề trọng tâm thi Tốt nghiệp THPT 2025: Danh pháp IUPAC, phản ứng thủy phân trong môi trường acid/kiềm, chất béo Triglyceride và cơ chế xà phòng hóa thực tiễn.",
      iupacTermsJson: JSON.stringify([
        { symbol: "-COO-", oldName: "Este", iupacName: "Ester" },
        { symbol: "CH3COOC2H5", oldName: "Etyl axetat", iupacName: "Ethyl ethanoate / Ethyl acetate" },
        { symbol: "HCOOCH3", oldName: "Metyl fomat", iupacName: "Methyl methanoate" },
        { symbol: "(RCOO)3C3H5", oldName: "Chất béo / Triglyxerit", iupacName: "Triglyceride" },
      ]),
      orderIndex: 1,
    },
  });

  // Bài 1: Ester
  await prisma.lesson.upsert({
    where: { slug: "ester-danh-phap-iupac-va-phan-ung-thuy-phan-lop-12" },
    update: {
      topicId: topic12Ester.id,
      title: "Bài 1: Ester — Danh pháp IUPAC, Phản ứng Thủy phân & Điều Chế",
      summary: "Khái niệm ester, đồng phân, danh pháp IUPAC thay thế, phản ứng thủy phân trong acid/kiềm, trường hợp ester vinyl/phenol và thí nghiệm điều chế ethyl acetate.",
      contentMarkdown: `### 1. Khái niệm và Cấu trúc Phân tử Ester
Khi thay thế nhóm $-\\ce{OH}$ ở nhóm carboxyl của carboxylic acid bằng nhóm $-\\ce{OR'}$ thì thu được **Ester**.
- Công thức phân tử tổng quát của ester no, đơn chức, mạch hở: $\\ce{C_nH_{2n}O2}$ ($n \\ge 2$).
- **Quy tắc gọi tên IUPAC**: **[Tên gốc hydrocarbon $R'$]** + **[Tên gốc acid $RCOO^-$ (đuôi *ate*)]**.
  + $\\ce{HCOOCH3}$: **Methyl methanoate** (Methyl formate, mùi táo nhẹ).
  + $\\ce{CH3COOC2H5}$: **Ethyl ethanoate** (Ethyl acetate, dung môi mùi dứa).
  + $\\ce{CH2=CHCOOCH3}$: **Methyl propenoate** (Methyl acrylate).
  + $\\ce{CH3COOCH=CH2}$: **Vinyl ethanoate** (Vinyl acetate).
  + $\\ce{CH3COOC6H5}$: **Phenyl ethanoate** (Phenyl acetate).

### 2. Tính chất Hóa học Đặc trưng
1. **Phản ứng Thủy phân trong môi trường Acid (Thuận nghịch - Cần xúc tác $\\ce{H2SO4}$ đặc, $t^\\circ$)**:
   $$\\ce{CH3COOC2H5 + H2O <=>[H2SO4, t^\\circ] CH3COOH + C2H5OH}$$
2. **Phản ứng Thủy phân trong môi trường Kiềm — Phản ứng Xà phòng hóa (Một chiều)**:
   $$\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}$$
3. **Các trường hợp Ester đặc biệt thường gặp trong đề thi**:
   - **Ester có liên kết đôi đính trực tiếp vào nguyên tử O (Vinyl ester)**: Tạo ra aldehyde hoặc ketone:
     $$\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}$$
   - **Ester của Phenol**: Tác dụng với $\\ce{NaOH}$ theo tỉ lệ mol $1:2$, sinh ra 2 muối và nước:
     $$\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}$$

### 3. Thí nghiệm Điều chế Ethyl Acetate trong Phòng Thí Nghiệm
- Cho vào ống nghiệm: $2\\text{ ml } \\ce{C2H5OH}$ nguyên chất + $2\\text{ ml } \\ce{CH3COOH}$ nguyên chất + $1\\text{ ml } \\ce{H2SO4}$ đặc.
- Lắp ống sinh hàn khí rồi đun cách thủy ở $65 - 70^\\circ\\text{C}$ trong 5 - 10 phút.
- Rót sản phẩm vào ống nghiệm chứa dung dịch $\\ce{NaCl}$ bão hòa: chất lỏng tách thành 2 lớp, ester nhẹ hơn nổi lên trên, có mùi thơm hoa quả đặc trưng.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{CH3COOH + C2H5OH <=>[H2SO4, t^\\circ] CH3COOC2H5 + H2O}",
        "\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}",
        "\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}",
        "\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Etyl axetat", iupac: "Ethyl ethanoate / Ethyl acetate", pronunciation: "/ˈɛθəl ˈɛθənoʊeɪt/" },
        { old: "Metyl fomat", iupac: "Methyl methanoate", pronunciation: "/ˈmɛθəl ˈmɛθənoʊeɪt/" },
        { old: "Vinyl axetat", iupac: "Vinyl ethanoate", pronunciation: "/ˈvaɪnəl ˈɛθənoʊeɪt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn khối lượng trong thủy phân ester: m_ester + m_NaOH = m_chất rắn khan + m_alcohol (hoặc nước nếu có ester của phenol).",
        "Nếu tỉ lệ n_NaOH / n_ester = 2 mà ester đơn chức => Khẳng định ngay đó là ester của phenol!",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic12Ester.id,
      title: "Bài 1: Ester — Danh pháp IUPAC, Phản ứng Thủy phân & Điều Chế",
      slug: "ester-danh-phap-iupac-va-phan-ung-thuy-phan-lop-12",
      summary: "Khái niệm ester, đồng phân, danh pháp IUPAC thay thế, phản ứng thủy phân trong acid/kiềm, trường hợp ester vinyl/phenol và thí nghiệm điều chế ethyl acetate.",
      contentMarkdown: `### 1. Khái niệm và Cấu trúc Phân tử Ester
Khi thay thế nhóm $-\\ce{OH}$ ở nhóm carboxyl của carboxylic acid bằng nhóm $-\\ce{OR'}$ thì thu được **Ester**.
- Công thức phân tử tổng quát của ester no, đơn chức, mạch hở: $\\ce{C_nH_{2n}O2}$ ($n \\ge 2$).
- **Quy tắc gọi tên IUPAC**: **[Tên gốc hydrocarbon $R'$]** + **[Tên gốc acid $RCOO^-$ (đuôi *ate*)]**.
  + $\\ce{HCOOCH3}$: **Methyl methanoate** (Methyl formate, mùi táo nhẹ).
  + $\\ce{CH3COOC2H5}$: **Ethyl ethanoate** (Ethyl acetate, dung môi mùi dứa).
  + $\\ce{CH2=CHCOOCH3}$: **Methyl propenoate** (Methyl acrylate).
  + $\\ce{CH3COOCH=CH2}$: **Vinyl ethanoate** (Vinyl acetate).
  + $\\ce{CH3COOC6H5}$: **Phenyl ethanoate** (Phenyl acetate).

### 2. Tính chất Hóa học Đặc trưng
1. **Phản ứng Thủy phân trong môi trường Acid (Thuận nghịch - Cần xúc tác $\\ce{H2SO4}$ đặc, $t^\\circ$)**:
   $$\\ce{CH3COOC2H5 + H2O <=>[H2SO4, t^\\circ] CH3COOH + C2H5OH}$$
2. **Phản ứng Thủy phân trong môi trường Kiềm — Phản ứng Xà phòng hóa (Một chiều)**:
   $$\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}$$
3. **Các trường hợp Ester đặc biệt thường gặp trong đề thi**:
   - **Ester có liên kết đôi đính trực tiếp vào nguyên tử O (Vinyl ester)**: Tạo ra aldehyde hoặc ketone:
     $$\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}$$
   - **Ester của Phenol**: Tác dụng với $\\ce{NaOH}$ theo tỉ lệ mol $1:2$, sinh ra 2 muối và nước:
     $$\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}$$

### 3. Thí nghiệm Điều chế Ethyl Acetate trong Phòng Thí Nghiệm
- Cho vào ống nghiệm: $2\\text{ ml } \\ce{C2H5OH}$ nguyên chất + $2\\text{ ml } \\ce{CH3COOH}$ nguyên chất + $1\\text{ ml } \\ce{H2SO4}$ đặc.
- Lắp ống sinh hàn khí rồi đun cách thủy ở $65 - 70^\\circ\\text{C}$ trong 5 - 10 phút.
- Rót sản phẩm vào ống nghiệm chứa dung dịch $\\ce{NaCl}$ bão hòa: chất lỏng tách thành 2 lớp, ester nhẹ hơn nổi lên trên, có mùi thơm hoa quả đặc trưng.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{CH3COOH + C2H5OH <=>[H2SO4, t^\\circ] CH3COOC2H5 + H2O}",
        "\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}",
        "\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}",
        "\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Etyl axetat", iupac: "Ethyl ethanoate / Ethyl acetate", pronunciation: "/ˈɛθəl ˈɛθənoʊeɪt/" },
        { old: "Metyl fomat", iupac: "Methyl methanoate", pronunciation: "/ˈmɛθəl ˈmɛθənoʊeɪt/" },
        { old: "Vinyl axetat", iupac: "Vinyl ethanoate", pronunciation: "/ˈvaɪnəl ˈɛθənoʊeɪt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn khối lượng trong thủy phân ester: m_ester + m_NaOH = m_chất rắn khan + m_alcohol (hoặc nước nếu có ester của phenol).",
        "Nếu tỉ lệ n_NaOH / n_ester = 2 mà ester đơn chức => Khẳng định ngay đó là ester của phenol!",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2: Lipid và Chất Béo
  await prisma.lesson.upsert({
    where: { slug: "lipid-chat-beo-va-acid-beo-thiet-yeu-lop-12" },
    update: {
      topicId: topic12Ester.id,
      title: "Bài 2: Lipid, Chất Béo & Các Acid Béo Thiết Yếu (Omega-3, Omega-6)",
      summary: "Khái niệm lipid, phân loại chất béo Triglyceride, acid béo no (Palmitic, Stearic) và không no (Oleic, Linoleic), phản ứng hydro hóa chuyển dầu lỏng thành mỡ rắn (bơ nhân tạo).",
      contentMarkdown: `### 1. Khái niệm Lipid và Chất béo (Triglyceride)
- **Lipid** là những hợp chất hữu cơ có trong tế bào sống, không tan trong nước nhưng tan nhiều trong dung môi hữu cơ không phân cực (ether, chloroform, benzene).
- **Chất béo (Triglyceride / Triacylglycerol)** là triester của glycerol với các acid béo (monocarboxylic acid mạch dài, không phân nhánh, thường có số nguyên tử C chẵn từ 12 đến 24C).
- Công thức cấu tạo chung của chất béo:
  $$\\begin{matrix} \\ce{R1COO-CH2} \\\\ \\ce{R2COO-CH} \\\\ \\ce{R3COO-CH2} \\end{matrix}$$

### 2. Các Acid Béo Quan Trọng Cần Ghi Nhớ
1. **Acid béo no (Gốc hydrocarbon no $\\rightarrow$ Chất béo ở trạng thái RẮN như mỡ lợn, mỡ bò)**:
   - **Palmitic acid**: $\\ce{C15H31COOH}$ ($M = 256\\text{ g/mol}$) $\\rightarrow$ Tripalmitin $(\\ce{C15H31COO})_3\\ce{C3H5}$ ($M = 806$).
   - **Stearic acid**: $\\ce{C17H35COOH}$ ($M = 284\\text{ g/mol}$) $\\rightarrow$ Tristearin $(\\ce{C17H35COO})_3\\ce{C3H5}$ ($M = 890$).
2. **Acid béo không no (Gốc hydrocarbon có liên kết đôi $\\rightarrow$ Chất béo ở trạng thái LỎNG như dầu mè, dầu đậu nành)**:
   - **Oleic acid**: $\\ce{C17H33COOH}$ (có 1 liên kết đôi $\\ce{C=C}$, cấu hình *cis*) $\\rightarrow$ Triolein $(\\ce{C17H33COO})_3\\ce{C3H5}$ ($M = 884$).
   - **Linoleic acid**: $\\ce{C17H31COOH}$ (có 2 liên kết đôi $\\ce{C=C}$, acid béo thiết yếu Omega-6).

### 3. Tính chất Hóa học Đặc trưng
1. **Phản ứng Thủy phân trong môi trường kiềm (Xà phòng hóa)**:
   $$(\\ce{RCOO})_3\\ce{C3H5} + 3\\ce{NaOH} ->[t^\\circ] 3\\ce{RCOONa} + \\ce{C3H5(OH)3}$$
   Luôn có tỉ lệ mol: $n_{\\ce{NaOH}} = 3 \\cdot n_{\\text{chất béo}} = 3 \\cdot n_{\\text{glycerol}}$.
2. **Phản ứng Hydro hóa (Chuyển chất béo lỏng thành chất béo rắn)**:
   $$(\\ce{C17H33COO})_3\\ce{C3H5} (\\text{lỏng}) + 3\\ce{H2} ->[\\ce{Ni}, t^\\circ, p] (\\ce{C17H35COO})_3\\ce{C3H5} (\\text{rắn})$$
   *Ứng dụng*: Sản xuất bơ nhân tạo (margarine) và xà phòng tắm từ dầu thực vật.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{(C17H35COO)3C3H5 + 3NaOH ->[t^\\circ] 3C17H35COONa + C3H5(OH)3}",
        "\\ce{(C17H33COO)3C3H5 + 3H2 ->[Ni, t^\\circ] (C17H35COO)3C3H5}",
        "\\ce{(C17H33COO)3C3H5 + 3Br2 -> (C17H33Br2COO)3C3H5}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Tristearin", iupac: "Glyceryl tristearate", pronunciation: "/ˈɡlɪsərɪl traɪˈstɪəreɪt/" },
        { old: "Triolein", iupac: "Glyceryl trioleate", pronunciation: "/ˈɡlɪsərɪl traɪˈoʊlieɪt/" },
        { old: "Glixerol", iupac: "Glycerol / Propane-1,2,3-triol", pronunciation: "/ˈɡlɪsərɒl/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn khối lượng: m_chất béo + m_NaOH = m_muối(xà phòng) + m_glycerol.",
        "Số mol H2 hoặc Br2 phản ứng cộng tối đa luôn bằng tổng số liên kết pi (C=C) trong phân tử chất béo: n_H2 = k_pi * n_chất béo.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic12Ester.id,
      title: "Bài 2: Lipid, Chất Béo & Các Acid Béo Thiết Yếu (Omega-3, Omega-6)",
      slug: "lipid-chat-beo-va-acid-beo-thiet-yeu-lop-12",
      summary: "Khái niệm lipid, phân loại chất béo Triglyceride, acid béo no (Palmitic, Stearic) và không no (Oleic, Linoleic), phản ứng hydro hóa chuyển dầu lỏng thành mỡ rắn (bơ nhân tạo).",
      contentMarkdown: `### 1. Khái niệm Lipid và Chất béo (Triglyceride)
- **Lipid** là những hợp chất hữu cơ có trong tế bào sống, không tan trong nước nhưng tan nhiều trong dung môi hữu cơ không phân cực (ether, chloroform, benzene).
- **Chất béo (Triglyceride / Triacylglycerol)** là triester của glycerol với các acid béo (monocarboxylic acid mạch dài, không phân nhánh, thường có số nguyên tử C chẵn từ 12 đến 24C).
- Công thức cấu tạo chung của chất béo:
  $$\\begin{matrix} \\ce{R1COO-CH2} \\\\ \\ce{R2COO-CH} \\\\ \\ce{R3COO-CH2} \\end{matrix}$$

### 2. Các Acid Béo Quan Trọng Cần Ghi Nhớ
1. **Acid béo no (Gốc hydrocarbon no $\\rightarrow$ Chất béo ở trạng thái RẮN như mỡ lợn, mỡ bò)**:
   - **Palmitic acid**: $\\ce{C15H31COOH}$ ($M = 256\\text{ g/mol}$) $\\rightarrow$ Tripalmitin $(\\ce{C15H31COO})_3\\ce{C3H5}$ ($M = 806$).
   - **Stearic acid**: $\\ce{C17H35COOH}$ ($M = 284\\text{ g/mol}$) $\\rightarrow$ Tristearin $(\\ce{C17H35COO})_3\\ce{C3H5}$ ($M = 890$).
2. **Acid béo không no (Gốc hydrocarbon có liên kết đôi $\\rightarrow$ Chất béo ở trạng thái LỎNG như dầu mè, dầu đậu nành)**:
   - **Oleic acid**: $\\ce{C17H33COOH}$ (có 1 liên kết đôi $\\ce{C=C}$, cấu hình *cis*) $\\rightarrow$ Triolein $(\\ce{C17H33COO})_3\\ce{C3H5}$ ($M = 884$).
   - **Linoleic acid**: $\\ce{C17H31COOH}$ (có 2 liên kết đôi $\\ce{C=C}$, acid béo thiết yếu Omega-6).

### 3. Tính chất Hóa học Đặc trưng
1. **Phản ứng Thủy phân trong môi trường kiềm (Xà phòng hóa)**:
   $$(\\ce{RCOO})_3\\ce{C3H5} + 3\\ce{NaOH} ->[t^\\circ] 3\\ce{RCOONa} + \\ce{C3H5(OH)3}$$
   Luôn có tỉ lệ mol: $n_{\\ce{NaOH}} = 3 \\cdot n_{\\text{chất béo}} = 3 \\cdot n_{\\text{glycerol}}$.
2. **Phản ứng Hydro hóa (Chuyển chất béo lỏng thành chất béo rắn)**:
   $$(\\ce{C17H33COO})_3\\ce{C3H5} (\\text{lỏng}) + 3\\ce{H2} ->[\\ce{Ni}, t^\\circ, p] (\\ce{C17H35COO})_3\\ce{C3H5} (\\text{rắn})$$
   *Ứng dụng*: Sản xuất bơ nhân tạo (margarine) và xà phòng tắm từ dầu thực vật.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{(C17H35COO)3C3H5 + 3NaOH ->[t^\\circ] 3C17H35COONa + C3H5(OH)3}",
        "\\ce{(C17H33COO)3C3H5 + 3H2 ->[Ni, t^\\circ] (C17H35COO)3C3H5}",
        "\\ce{(C17H33COO)3C3H5 + 3Br2 -> (C17H33Br2COO)3C3H5}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Tristearin", iupac: "Glyceryl tristearate", pronunciation: "/ˈɡlɪsərɪl traɪˈstɪəreɪt/" },
        { old: "Triolein", iupac: "Glyceryl trioleate", pronunciation: "/ˈɡlɪsərɪl traɪˈoʊlieɪt/" },
        { old: "Glixerol", iupac: "Glycerol / Propane-1,2,3-triol", pronunciation: "/ˈɡlɪsərɒl/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn khối lượng: m_chất béo + m_NaOH = m_muối(xà phòng) + m_glycerol.",
        "Số mol H2 hoặc Br2 phản ứng cộng tối đa luôn bằng tổng số liên kết pi (C=C) trong phân tử chất béo: n_H2 = k_pi * n_chất béo.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  // Bài 3: Xà phòng và chất giặt rửa
  await prisma.lesson.upsert({
    where: { slug: "xa-phong-chat-giat-rua-va-co-che-tay-rua-lop-12" },
    update: {
      topicId: topic12Ester.id,
      title: "Bài 3: Xà Phòng, Chất Giặt Rửa Tổng Hợp & Cơ Chế Tẩy Rửa Phân Tử",
      summary: "Cấu trúc phân tử gồm đầu ưa nước và đuôi kị nước; cơ chế phân tán vết dầu mỡ; ưu nhược điểm của xà phòng và chất giặt rửa tổng hợp trong nước cứng.",
      contentMarkdown: `### 1. Khái niệm Xà phòng và Chất giặt rửa
- **Xà phòng** là hỗn hợp muối sodium (hoặc potassium) của các acid béo (như $\\ce{C17H35COONa}$, $\\ce{C15H31COONa}$) cùng các chất phụ gia tạo màu, mùi thơm.
- **Chất giặt rửa tổng hợp** là muối sodium của acid sulfonic hoặc alkyl sulfate (ví dụ: Sodium alkylbenzene sulfonate $\\ce{CH3-[CH2]_{11}-C6H4-SO3Na}$).

### 2. Cấu trúc Phân tử và Cơ chế Tẩy rửa
Mỗi phân tử xà phòng hay chất giặt rửa đều gồm 2 phần đối lập nhau:
1. **Đuôi kị nước (Hydrophobic tail)**: Là gốc hydrocarbon dài không phân cực (ví dụ: $-\\ce{C17H35}$), có ái lực mạnh với dầu mỡ.
2. **Đầu ưa nước (Hydrophilic head)**: Là nhóm ion phân cực (như $-\\ce{COO- Na+}$, $-\\ce{SO3- Na+}$), dễ tan và liên kết với phân tử nước.

### 3. Ưu và Nhược điểm khi Sử dụng trong Nước Cứng
- **Xà phòng**: Khi giặt trong **nước cứng** (nước chứa nhiều ion $\\ce{Ca^{2+}}, \\ce{Mg^{2+}}$), các ion này kết tủa với gốc carboxylate:
  $$\\ce{2C17H35COO- + Ca^{2+} -> (C17H35COO)2Ca v (kết tủa không tan)}$$
  Làm giảm tác dụng giặt rửa, bám vào sợi vải làm mục vải và tắc đường ống.
- **Chất giặt rửa tổng hợp**: Muối calcium và magnesium của alkyl sulfonate **tan tốt trong nước**, do đó vẫn giặt sạch bình thường trong nước cứng!`,
      keyEquationsJson: JSON.stringify([
        "\\ce{2C17H35COO- + Ca^{2+} -> (C17H35COO)2Ca v}",
        "\\ce{2C17H35COO- + Mg^{2+} -> (C17H35COO)2Mg v}",
        "\\ce{CH3(CH2)11C6H4SO3Na + Ca^{2+} -> \\text{tan tốt trong nước cứng}}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Chất giặt rửa tổng hợp", iupac: "Synthetic Detergent", pronunciation: "/sɪnˈθɛtɪk dɪˈtɜːrdʒənt/" },
        { old: "Đầu ưa nước", iupac: "Hydrophilic Head", pronunciation: "/ˌhaɪdrəˈfɪlɪk hɛd/" },
        { old: "Đuôi kị nước", iupac: "Hydrophobic Tail", pronunciation: "/ˌhaɪdrəˈfoʊbɪk teɪl/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Nhận diện câu hỏi Đúng/Sai: Xà phòng bị mất tác dụng trong nước cứng, trong khi chất giặt rửa tổng hợp dùng tốt trong cả nước cứng và nước mềm.",
      ]),
      durationMinutes: 40,
      orderIndex: 3,
    },
    create: {
      topicId: topic12Ester.id,
      title: "Bài 3: Xà Phòng, Chất Giặt Rửa Tổng Hợp & Cơ Chế Tẩy Rửa Phân Tử",
      slug: "xa-phong-chat-giat-rua-va-co-che-tay-rua-lop-12",
      summary: "Cấu trúc phân tử gồm đầu ưa nước và đuôi kị nước; cơ chế phân tán vết dầu mỡ; ưu nhược điểm của xà phòng và chất giặt rửa tổng hợp trong nước cứng.",
      contentMarkdown: `### 1. Khái niệm Xà phòng và Chất giặt rửa
- **Xà phòng** là hỗn hợp muối sodium (hoặc potassium) của các acid béo (như $\\ce{C17H35COONa}$, $\\ce{C15H31COONa}$) cùng các chất phụ gia tạo màu, mùi thơm.
- **Chất giặt rửa tổng hợp** là muối sodium của acid sulfonic hoặc alkyl sulfate (ví dụ: Sodium alkylbenzene sulfonate $\\ce{CH3-[CH2]_{11}-C6H4-SO3Na}$).

### 2. Cấu trúc Phân tử và Cơ chế Tẩy rửa
Mỗi phân tử xà phòng hay chất giặt rửa đều gồm 2 phần đối lập nhau:
1. **Đuôi kị nước (Hydrophobic tail)**: Là gốc hydrocarbon dài không phân cực (ví dụ: $-\\ce{C17H35}$), có ái lực mạnh với dầu mỡ.
2. **Đầu ưa nước (Hydrophilic head)**: Là nhóm ion phân cực (như $-\\ce{COO- Na+}$, $-\\ce{SO3- Na+}$), dễ tan và liên kết với phân tử nước.

### 3. Ưu và Nhược điểm khi Sử dụng trong Nước Cứng
- **Xà phòng**: Khi giặt trong **nước cứng** (nước chứa nhiều ion $\\ce{Ca^{2+}}, \\ce{Mg^{2+}}$), các ion này kết tủa với gốc carboxylate:
  $$\\ce{2C17H35COO- + Ca^{2+} -> (C17H35COO)2Ca v (kết tủa không tan)}$$
  Làm giảm tác dụng giặt rửa, bám vào sợi vải làm mục vải và tắc đường ống.
- **Chất giặt rửa tổng hợp**: Muối calcium và magnesium của alkyl sulfonate **tan tốt trong nước**, do đó vẫn giặt sạch bình thường trong nước cứng!`,
      keyEquationsJson: JSON.stringify([
        "\\ce{2C17H35COO- + Ca^{2+} -> (C17H35COO)2Ca v}",
        "\\ce{2C17H35COO- + Mg^{2+} -> (C17H35COO)2Mg v}",
        "\\ce{CH3(CH2)11C6H4SO3Na + Ca^{2+} -> \\text{tan tốt trong nước cứng}}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Chất giặt rửa tổng hợp", iupac: "Synthetic Detergent", pronunciation: "/sɪnˈθɛtɪk dɪˈtɜːrdʒənt/" },
        { old: "Đầu ưa nước", iupac: "Hydrophilic Head", pronunciation: "/ˌhaɪdrəˈfɪlɪk hɛd/" },
        { old: "Đuôi kị nước", iupac: "Hydrophobic Tail", pronunciation: "/ˌhaɪdrəˈfoʊbɪk teɪl/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Nhận diện câu hỏi Đúng/Sai: Xà phòng bị mất tác dụng trong nước cứng, trong khi chất giặt rửa tổng hợp dùng tốt trong cả nước cứng và nước mềm.",
      ]),
      durationMinutes: 40,
      orderIndex: 3,
    },
  });

  // ==========================================================================
  // LỚP 12: CHUYÊN ĐỀ 2 — CARBOHYDRATE (GLUCOSE, SACCHAROSE, TINH BỘT)
  // ==========================================================================
  const topic12Carb = await prisma.topic.upsert({
    where: { code: "CHEM12-CH2-CARBOHYDRATE" },
    update: {
      title: "Carbohydrate (Glucose, Fructose, Saccharose, Tinh bột & Cellulose)",
      description: "Phân loại monosaccharide, disaccharide, polysaccharide; phản ứng tráng bạc Tollens, phản ứng màu với Iodine và phản ứng thủy phân tạo tơ nhân tạo.",
    },
    create: {
      code: "CHEM12-CH2-CARBOHYDRATE",
      elementSymbol: "Gl",
      atomicNumber: 6,
      atomicMass: "180.16 u",
      title: "Carbohydrate (Glucose, Fructose, Saccharose, Tinh bột & Cellulose)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#F59E0B",
      description: "Phân loại monosaccharide, disaccharide, polysaccharide; phản ứng tráng bạc Tollens, phản ứng màu với Iodine và phản ứng thủy phân tạo tơ nhân tạo.",
      iupacTermsJson: JSON.stringify([
        { symbol: "C6H12O6", oldName: "Glucozơ", iupacName: "D-Glucose" },
        { symbol: "C6H12O6", oldName: "Fructozơ", iupacName: "D-Fructose" },
        { symbol: "C12H22O11", oldName: "Saccarozơ", iupacName: "Sucrose" },
        { symbol: "(C6H10O5)n", oldName: "Tinh bột", iupacName: "Starch" },
      ]),
      orderIndex: 2,
    },
  });

  // Bài 1 Carb: Glucose & Fructose
  await prisma.lesson.upsert({
    where: { slug: "glucose-va-fructose-cau-tao-va-tinh-chat-lop-12" },
    update: {
      topicId: topic12Carb.id,
      title: "Bài 1: Glucose và Fructose — Cấu tạo Phân tử, Phản ứng Tráng Bạc & Lên Men",
      summary: "Cấu tạo tạp chức của glucose, phản ứng với Cu(OH)2 tạo dung dịch xanh lam, phản ứng tráng bạc tạo gương soi sáng bóng và phân biệt fructose bằng nước bromine.",
      contentMarkdown: `### 1. Cấu tạo Phân tử Glucose
- Phân tử khối: $M = 180\\text{ g/mol}$. Công thức phân tử: $\\ce{C6H12O6}$.
- Công thức cấu tạo mạch hở: $\\ce{CH2OH-CHOH-CHOH-CHOH-CHOH-CH=O}$
  + Gồm **5 nhóm $-\\ce{OH}$ kề nhau** (tính chất của polyalcohol).
  + Gồm **1 nhóm $-\\ce{CH=O}$ ở đầu mạch** (tính chất của aldehyde).
- Trong dung dịch, glucose tồn tại chủ yếu ở dạng mạch vòng $\\alpha$-glucose và $\\beta$-glucose.

### 2. Tính chất Hóa học của Glucose
1. **Tính chất của Polyalcohol (Nhiều nhóm -OH kề nhau)**:
   - Tác dụng với $\\ce{Cu(OH)2}$ ở nhiệt độ phòng tạo dung dịch phức màu **xanh lam đậm**:
     $$\\ce{2C6H12O6 + Cu(OH)2 -> (C6H11O6)2Cu + 2H2O}$$
2. **Tính chất của Aldehyde**:
   - **Phản ứng Tráng bạc (với thuốc thử Tollens)**:
     $$\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] CH2OH[CHOH]4COONH4 + 2Ag v + 3NH3 + H2O}$$
     *Hiện tượng*: Kim loại $\\ce{Ag}$ màu trắng xám bám dính sáng bóng như gương trên thành ống nghiệm!
   - **Làm mất màu nước Bromine**:
     $$\\ce{C6H12O6 + Br2 + H2O -> C6H12O7 (Gluconic acid) + 2HBr}$$
     *Điểm mấu chốt*: **Fructose KHÔNG làm mất màu nước bromine** $\\rightarrow$ Đây là phản ứng hóa học kinh điển dùng để phân biệt Glucose và Fructose!
3. **Phản ứng Lên men Rượu**:
   $$\\ce{C6H12O6 ->[enzyme, 30-35^\\circ C] 2C2H5OH + 2CO2 ^}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] C6H11O7NH4 + 2Ag v + 3NH3 + H2O}",
        "\\ce{C6H12O6 + Br2 + H2O -> C6H12O7 + 2HBr}",
        "\\ce{C6H12O6 ->[men] 2C2H5OH + 2CO2 ^}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Glucozơ", iupac: "D-Glucose", pronunciation: "/ˈɡluːkoʊs/" },
        { old: "Fructozơ", iupac: "D-Fructose", pronunciation: "/ˈfrʌktoʊs/" },
        { old: "Thuốc thử Tol-len", iupac: "Tollens' Reagent [Ag(NH3)2]OH", pronunciation: "/ˈtɒlənz riˈeɪdʒənt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bảo toàn mol Ag: 1 mol Glucose sinh ra đúng 2 mol Ag; 1 mol Fructose trong môi trường kiềm (Tollens) cũng chuyển hóa thành glucose và sinh ra 2 mol Ag.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic12Carb.id,
      title: "Bài 1: Glucose và Fructose — Cấu tạo Phân tử, Phản ứng Tráng Bạc & Lên Men",
      slug: "glucose-va-fructose-cau-tao-va-tinh-chat-lop-12",
      summary: "Cấu tạo tạp chức của glucose, phản ứng với Cu(OH)2 tạo dung dịch xanh lam, phản ứng tráng bạc tạo gương soi sáng bóng và phân biệt fructose bằng nước bromine.",
      contentMarkdown: `### 1. Cấu tạo Phân tử Glucose
- Phân tử khối: $M = 180\\text{ g/mol}$. Công thức phân tử: $\\ce{C6H12O6}$.
- Công thức cấu tạo mạch hở: $\\ce{CH2OH-CHOH-CHOH-CHOH-CHOH-CH=O}$
  + Gồm **5 nhóm $-\\ce{OH}$ kề nhau** (tính chất của polyalcohol).
  + Gồm **1 nhóm $-\\ce{CH=O}$ ở đầu mạch** (tính chất của aldehyde).
- Trong dung dịch, glucose tồn tại chủ yếu ở dạng mạch vòng $\\alpha$-glucose và $\\beta$-glucose.

### 2. Tính chất Hóa học của Glucose
1. **Tính chất của Polyalcohol (Nhiều nhóm -OH kề nhau)**:
   - Tác dụng với $\\ce{Cu(OH)2}$ ở nhiệt độ phòng tạo dung dịch phức màu **xanh lam đậm**:
     $$\\ce{2C6H12O6 + Cu(OH)2 -> (C6H11O6)2Cu + 2H2O}$$
2. **Tính chất của Aldehyde**:
   - **Phản ứng Tráng bạc (với thuốc thử Tollens)**:
     $$\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] CH2OH[CHOH]4COONH4 + 2Ag v + 3NH3 + H2O}$$
     *Hiện tượng*: Kim loại $\\ce{Ag}$ màu trắng xám bám dính sáng bóng như gương trên thành ống nghiệm!
   - **Làm mất màu nước Bromine**:
     $$\\ce{C6H12O6 + Br2 + H2O -> C6H12O7 (Gluconic acid) + 2HBr}$$
     *Điểm mấu chốt*: **Fructose KHÔNG làm mất màu nước bromine** $\\rightarrow$ Đây là phản ứng hóa học kinh điển dùng để phân biệt Glucose và Fructose!
3. **Phản ứng Lên men Rượu**:
   $$\\ce{C6H12O6 ->[enzyme, 30-35^\\circ C] 2C2H5OH + 2CO2 ^}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{C6H12O6 + 2[Ag(NH3)2]OH ->[t^\\circ] C6H11O7NH4 + 2Ag v + 3NH3 + H2O}",
        "\\ce{C6H12O6 + Br2 + H2O -> C6H12O7 + 2HBr}",
        "\\ce{C6H12O6 ->[men] 2C2H5OH + 2CO2 ^}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Glucozơ", iupac: "D-Glucose", pronunciation: "/ˈɡluːkoʊs/" },
        { old: "Fructozơ", iupac: "D-Fructose", pronunciation: "/ˈfrʌktoʊs/" },
        { old: "Thuốc thử Tol-len", iupac: "Tollens' Reagent [Ag(NH3)2]OH", pronunciation: "/ˈtɒlənz riˈeɪdʒənt/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bảo toàn mol Ag: 1 mol Glucose sinh ra đúng 2 mol Ag; 1 mol Fructose trong môi trường kiềm (Tollens) cũng chuyển hóa thành glucose và sinh ra 2 mol Ag.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2 Carb: Tinh bột & Cellulose
  await prisma.lesson.upsert({
    where: { slug: "tinh-bot-cellulose-va-phan-ung-mau-iodine-lop-12" },
    update: {
      topicId: topic12Carb.id,
      title: "Bài 2: Tinh Bột, Cellulose & Phản Ứng Màu Đặc Trưng với Iodine",
      summary: "Cấu trúc phân tử xoắn lò xo của Amylose, phản ứng hóa màu xanh tím thuận nghịch với I2; cellulose trinitrate chế tạo thuốc súng không khói và tơ nhân tạo.",
      contentMarkdown: `### 1. Cấu trúc của Tinh bột và Cellulose
Cả tinh bột và cellulose đều có công thức phân tử $(\\ce{C6H10O5})_n$ nhưng **không phải là đồng phân của nhau** vì giá trị $n$ (hệ số polymer hóa) rất khác nhau.
- **Tinh bột**: Gồm 2 thành phần:
  + **Amylose** (20-30%): Chuỗi không phân nhánh gồm các gốc $\\alpha$-glucose liên kết qua liên kết $\\alpha-1,4$-glycosidic, cuộn lại thành hình **xoắn lò xo**.
  + **Amylopectin** (70-80%): Chuỗi phân nhánh mạnh qua liên kết $\\alpha-1,4$ và $\\alpha-1,6$-glycosidic.
- **Cellulose**: Chuỗi mạch thẳng kéo dài gồm các gốc $\\beta$-glucose liên kết qua liên kết $\\beta-1,4$-glycosidic.

### 2. Thí nghiệm Phản ứng Màu với Iodine ($\\text{I}_2$)
- Nhỏ vài giọt dung dịch Iodine (màu vàng nâu) vào ống nghiệm chứa hồ tinh bột:
  + *Hiện tượng*: Dung dịch lập tức chuyển sang **màu xanh tím đặc trưng**.
  *Bản chất*: Các phân tử $\\ce{I2}$ bị hấp phụ chui lọt vào bên trong cấu trúc xoắn lò xo của amylose.
- **Tính thuận nghịch theo nhiệt độ**:
  + Khi **đun nóng** ống nghiệm trên đèn cồn: Cấu trúc xoắn lò xo duỗi thẳng ra, phân tử $\\ce{I2}$ thoát ra ngoài $\\rightarrow$ **màu xanh tím biến mất**.
  + Khi **để nguội**: Cấu trúc cuộn xoắn trở lại $\\rightarrow$ **màu xanh tím xuất hiện trở lại**!

### 3. Phản ứng Điều chế Thuốc Súng Không Khói từ Cellulose
Mỗi mắt xích $\\ce{C6H7O2(OH)3}$ của cellulose chứa 3 nhóm $-\\ce{OH}$ tự do:
$$\\ce{[C6H7O2(OH)3]_n + 3n HNO3 ->[H2SO4, t^\\circ] [C6H7O2(ONO2)3]_n + 3n H2O}$$
Sản phẩm là **Cellulose trinitrate**, chất dễ cháy nổ mạnh không tạo khói, dùng làm thuốc nổ súng pháo.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{(C6H10O5)_n + n H2O ->[H+, t^\\circ] n C6H12O6 (glucose)}",
        "\\ce{[C6H7O2(OH)3]_n + 3n HNO3 ->[H2SO4, t^\\circ] [C6H7O2(ONO2)3]_n + 3n H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Amilozơ", iupac: "Amylose", pronunciation: "/ˈæmɪloʊs/" },
        { old: "Amilopectin", iupac: "Amylopectin", pronunciation: "/ˌæmɪloʊˈpɛktɪn/" },
        { old: "I-ốt", iupac: "Iodine (I2)", pronunciation: "/ˈaɪədaɪn/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bảo toàn khối lượng và nguyên tố C: Khối lượng tinh bột thủy phân tạo glucose: m_glucose = m_tinh_bột * (180/162) * H%.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic12Carb.id,
      title: "Bài 2: Tinh Bột, Cellulose & Phản Ứng Màu Đặc Trưng với Iodine",
      slug: "tinh-bot-cellulose-va-phan-ung-mau-iodine-lop-12",
      summary: "Cấu trúc phân tử xoắn lò xo của Amylose, phản ứng hóa màu xanh tím thuận nghịch với I2; cellulose trinitrate chế tạo thuốc súng không khói và tơ nhân tạo.",
      contentMarkdown: `### 1. Cấu trúc của Tinh bột và Cellulose
Cả tinh bột và cellulose đều có công thức phân tử $(\\ce{C6H10O5})_n$ nhưng **không phải là đồng phân của nhau** vì giá trị $n$ (hệ số polymer hóa) rất khác nhau.
- **Tinh bột**: Gồm 2 thành phần:
  + **Amylose** (20-30%): Chuỗi không phân nhánh gồm các gốc $\\alpha$-glucose liên kết qua liên kết $\\alpha-1,4$-glycosidic, cuộn lại thành hình **xoắn lò xo**.
  + **Amylopectin** (70-80%): Chuỗi phân nhánh mạnh qua liên kết $\\alpha-1,4$ và $\\alpha-1,6$-glycosidic.
- **Cellulose**: Chuỗi mạch thẳng kéo dài gồm các gốc $\\beta$-glucose liên kết qua liên kết $\\beta-1,4$-glycosidic.

### 2. Thí nghiệm Phản ứng Màu với Iodine ($\\text{I}_2$)
- Nhỏ vài giọt dung dịch Iodine (màu vàng nâu) vào ống nghiệm chứa hồ tinh bột:
  + *Hiện tượng*: Dung dịch lập tức chuyển sang **màu xanh tím đặc trưng**.
  *Bản chất*: Các phân tử $\\ce{I2}$ bị hấp phụ chui lọt vào bên trong cấu trúc xoắn lò xo của amylose.
- **Tính thuận nghịch theo nhiệt độ**:
  + Khi **đun nóng** ống nghiệm trên đèn cồn: Cấu trúc xoắn lò xo duỗi thẳng ra, phân tử $\\ce{I2}$ thoát ra ngoài $\\rightarrow$ **màu xanh tím biến mất**.
  + Khi **để nguội**: Cấu trúc cuộn xoắn trở lại $\\rightarrow$ **màu xanh tím xuất hiện trở lại**!

### 3. Phản ứng Điều chế Thuốc Súng Không Khói từ Cellulose
Mỗi mắt xích $\\ce{C6H7O2(OH)3}$ của cellulose chứa 3 nhóm $-\\ce{OH}$ tự do:
$$\\ce{[C6H7O2(OH)3]_n + 3n HNO3 ->[H2SO4, t^\\circ] [C6H7O2(ONO2)3]_n + 3n H2O}$$
Sản phẩm là **Cellulose trinitrate**, chất dễ cháy nổ mạnh không tạo khói, dùng làm thuốc nổ súng pháo.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{(C6H10O5)_n + n H2O ->[H+, t^\\circ] n C6H12O6 (glucose)}",
        "\\ce{[C6H7O2(OH)3]_n + 3n HNO3 ->[H2SO4, t^\\circ] [C6H7O2(ONO2)3]_n + 3n H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Amilozơ", iupac: "Amylose", pronunciation: "/ˈæmɪloʊs/" },
        { old: "Amilopectin", iupac: "Amylopectin", pronunciation: "/ˌæmɪloʊˈpɛktɪn/" },
        { old: "I-ốt", iupac: "Iodine (I2)", pronunciation: "/ˈaɪədaɪn/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bảo toàn khối lượng và nguyên tố C: Khối lượng tinh bột thủy phân tạo glucose: m_glucose = m_tinh_bột * (180/162) * H%.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  // ==========================================================================
  // LỚP 12: CHUYÊN ĐỀ 3 — HỢP CHẤT CHỨA NITƠ: AMINE, AMINO ACID, PEPTIDE & PROTEIN
  // ==========================================================================
  const topic12Amine = await prisma.topic.upsert({
    where: { code: "CHEM12-CH3-AMINE" },
    update: {
      title: "Hợp chất Chứa Nitơ: Amine, Amino Acid, Peptide & Protein (Lớp 12)",
      description: "Bậc của amine, tính base, tính lưỡng tính của amino acid, liên kết peptide, phản ứng màu Biuret và sự đông tụ protein.",
    },
    create: {
      code: "CHEM12-CH3-AMINE",
      elementSymbol: "Am",
      atomicNumber: 15,
      atomicMass: "75.07 u",
      title: "Hợp chất Chứa Nitơ: Amine, Amino Acid, Peptide & Protein (Lớp 12)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#EC4899",
      description: "Bậc của amine, tính base, tính lưỡng tính của amino acid, liên kết peptide, phản ứng màu Biuret và sự đông tụ protein.",
      iupacTermsJson: JSON.stringify([
        { symbol: "CH3NH2", oldName: "Metylamin", iupacName: "Methanamine" },
        { symbol: "C6H5NH2", oldName: "Anilin", iupacName: "Benzenamine" },
        { symbol: "Gly", oldName: "Glyxin", iupacName: "Glycine" },
        { symbol: "-CO-NH-", oldName: "Liên kết peptit", iupacName: "Peptide Bond" },
      ]),
      orderIndex: 3,
    },
  });

  // Bài 1: Amine & Amino Acid
  await prisma.lesson.upsert({
    where: { slug: "amine-va-amino-acid-danh-phap-va-tinh-chat-lop-12" },
    update: {
      topicId: topic12Amine.id,
      title: "Bài 1: Amine và Amino Acid — Danh pháp IUPAC, Tính Base & Lưỡng Tính",
      summary: "Bậc của amine, so sánh lực base, phản ứng tạo kết tủa trắng của aniline với Br2; cấu tạo ion lưỡng cực của amino acid.",
      contentMarkdown: `### 1. Khái niệm và Bậc của Amine
- Khi thay thế nguyên tử hydrogen trong $\\ce{NH3}$ bằng gốc hydrocarbon ta được amine.
- **Bậc amine** bằng số liên kết giữa nguyên tử N với nguyên tử C:
  + Bậc 1: $\\ce{CH3-NH2}$ (Methanamine)
  + Bậc 2: $\\ce{CH3-NH-CH3}$ (N-methylmethanamine / Dimethylamine)
  + Bậc 3: $(\\ce{CH3})_3\\ce{N}$ (N,N-dimethylmethanamine / Trimethylamine)
- **So sánh lực base**: Alkylamine bậc 2 > Alkylamine bậc 1 > $\\ce{NH3}$ > Aniline ($\\to$ Aniline không làm đổi màu quỳ tím).
- **Phản ứng đặc trưng của Aniline**: Tác dụng với nước $\\ce{Br2}$ tạo ngay kết tủa trắng 2,4,6-tribromoaniline:
  $$\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v (trắng) + 3HBr}$$

### 2. Amino Acid và Tính Lưỡng Tính
Amino acid chứa nhóm $-\\ce{NH2}$ (tính base) và nhóm $-\\ce{COOH}$ (tính acid), tồn tại chủ yếu ở dạng **ion lưỡng cực**:
$$\\ce{H2N-CH2-COOH <=> H3N^+-CH2-COO^-}$$
- Tác dụng với dung dịch acid:
  $$\\ce{H2N-CH2-COOH + HCl -> ClH3N-CH2-COOH}$$
- Tác dụng với dung dịch base:
  $$\\ce{H2N-CH2-COOH + NaOH -> H2N-CH2-COONa + H2O}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v + 3HBr}",
        "\\ce{H2NCH2COOH + HCl -> ClH3NCH2COOH}",
        "\\ce{H2NCH2COOH + NaOH -> H2NCH2COONa + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Metylamin", iupac: "Methanamine", pronunciation: "/ˈmɛθənəmiːn/" },
        { old: "Anilin", iupac: "Benzenamine / Aniline", pronunciation: "/ˈænəliːn/" },
        { old: "Glyxin (M=75)", iupac: "Glycine", pronunciation: "/ˈɡlaɪsiːn/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn điện tích và bảo toàn khối lượng trong bài toán amino acid tác dụng nối tiếp với acid và kiềm.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic12Amine.id,
      title: "Bài 1: Amine và Amino Acid — Danh pháp IUPAC, Tính Base & Lưỡng Tính",
      slug: "amine-va-amino-acid-danh-phap-va-tinh-chat-lop-12",
      summary: "Bậc của amine, so sánh lực base, phản ứng tạo kết tủa trắng của aniline với Br2; cấu tạo ion lưỡng cực của amino acid.",
      contentMarkdown: `### 1. Khái niệm và Bậc của Amine
- Khi thay thế nguyên tử hydrogen trong $\\ce{NH3}$ bằng gốc hydrocarbon ta được amine.
- **Bậc amine** bằng số liên kết giữa nguyên tử N với nguyên tử C:
  + Bậc 1: $\\ce{CH3-NH2}$ (Methanamine)
  + Bậc 2: $\\ce{CH3-NH-CH3}$ (N-methylmethanamine / Dimethylamine)
  + Bậc 3: $(\\ce{CH3})_3\\ce{N}$ (N,N-dimethylmethanamine / Trimethylamine)
- **So sánh lực base**: Alkylamine bậc 2 > Alkylamine bậc 1 > $\\ce{NH3}$ > Aniline ($\\to$ Aniline không làm đổi màu quỳ tím).
- **Phản ứng đặc trưng của Aniline**: Tác dụng với nước $\\ce{Br2}$ tạo ngay kết tủa trắng 2,4,6-tribromoaniline:
  $$\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v (trắng) + 3HBr}$$

### 2. Amino Acid và Tính Lưỡng Tính
Amino acid chứa nhóm $-\\ce{NH2}$ (tính base) và nhóm $-\\ce{COOH}$ (tính acid), tồn tại chủ yếu ở dạng **ion lưỡng cực**:
$$\\ce{H2N-CH2-COOH <=> H3N^+-CH2-COO^-}$$
- Tác dụng với dung dịch acid:
  $$\\ce{H2N-CH2-COOH + HCl -> ClH3N-CH2-COOH}$$
- Tác dụng với dung dịch base:
  $$\\ce{H2N-CH2-COOH + NaOH -> H2N-CH2-COONa + H2O}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{C6H5NH2 + 3Br2 -> C6H2Br3NH2 v + 3HBr}",
        "\\ce{H2NCH2COOH + HCl -> ClH3NCH2COOH}",
        "\\ce{H2NCH2COOH + NaOH -> H2NCH2COONa + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Metylamin", iupac: "Methanamine", pronunciation: "/ˈmɛθənəmiːn/" },
        { old: "Anilin", iupac: "Benzenamine / Aniline", pronunciation: "/ˈænəliːn/" },
        { old: "Glyxin (M=75)", iupac: "Glycine", pronunciation: "/ˈɡlaɪsiːn/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Định luật bảo toàn điện tích và bảo toàn khối lượng trong bài toán amino acid tác dụng nối tiếp với acid và kiềm.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2: Peptide, Protein & Phản ứng Biuret
  await prisma.lesson.upsert({
    where: { slug: "peptide-protein-va-phan-ung-mau-biuret-lop-12" },
    update: {
      topicId: topic12Amine.id,
      title: "Bài 2: Peptide, Protein & Phản Ứng Màu Biuret Đặc Trưng",
      summary: "Cấu tạo liên kết peptide (-CO-NH-), phản ứng thủy phân peptide, thí nghiệm tạo phức tím Biuret với Cu(OH)2 và sự đông tụ protein do nhiệt.",
      contentMarkdown: `### 1. Khái niệm Peptide và Liên kết Peptide
- **Liên kết peptide** là liên kết $-\\ce{CO-NH}-$ giữa hai đơn vị $\\alpha$-amino acid.
- **Peptide** là hợp chất chứa từ 2 đến 50 gốc $\\alpha$-amino acid liên kết với nhau bằng các liên kết peptide.
  + Phân tử chứa 2 gốc $\\alpha$-amino acid gọi là dipeptide (có 1 liên kết peptide).
  + Phân tử chứa 3 gốc gọi là tripeptide (có 2 liên kết peptide).

### 2. Thí nghiệm Phản ứng Màu Biuret
- **Điều kiện**: Các hợp chất có từ **2 liên kết peptide trở lên** (từ tripeptide trở lên hoặc protein) phản ứng được với $\\ce{Cu(OH)2}$ trong môi trường kiềm.
  *(Lưu ý cực quan trọng: Dipeptide KHÔNG có phản ứng màu Biuret!)*.
- **Tiến hành thí nghiệm**:
  + Cho vào ống nghiệm: $1\\text{ ml}$ dung dịch lòng trắng trứng (Albumin) + $1\\text{ ml}$ dung dịch $\\ce{NaOH}$ 30%.
  + Nhỏ tiếp 2-3 giọt dung dịch $\\ce{CuSO4}$ 2%, lắc đều.
  + *Hiện tượng*: Xuất hiện **màu tím đặc trưng** của phức chất giữa ion $\\ce{Cu^{2+}}$ với các liên kết peptide.

### 3. Sự Đông Tụ của Protein
- Khi đun nóng (luộc trứng, nấu riêu cua) hoặc khi thêm acid, kiềm hay muối kim loại nặng, protein bị mất cấu trúc bậc cao và kết tụ lại thành khối rắn gọi là **sự đông tụ protein**.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Tripeptide + Cu(OH)2/OH- -> Phức chất màu tím đặc trưng}",
        "\\ce{H2N-CH2-CO-NH-CH(CH3)-COOH + 2NaOH -> H2N-CH2-COONa + H2N-CH(CH3)-COONa + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Liên kết peptit", iupac: "Peptide Bond (-CO-NH-)", pronunciation: "/ˈpɛptaɪd bɒnd/" },
        { old: "Phản ứng Biure", iupac: "Biuret Reaction", pronunciation: "/ˌbaɪjʊˈrɛt riˈækʃən/" },
        { old: "Lòng trắng trứng", iupac: "Egg Albumin (Protein)", pronunciation: "/ælˈbjuːmɪn/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bẫy trắc nghiệm Đúng/Sai: Dipeptide KHÔNG tham gia phản ứng màu Biuret (cần tối thiểu tripeptide).",
        "Thủy phân n-peptide cần (n-1) phân tử nước và tạo n phân tử amino acid.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic12Amine.id,
      title: "Bài 2: Peptide, Protein & Phản Ứng Màu Biuret Đặc Trưng",
      slug: "peptide-protein-va-phan-ung-mau-biuret-lop-12",
      summary: "Cấu tạo liên kết peptide (-CO-NH-), phản ứng thủy phân peptide, thí nghiệm tạo phức tím Biuret với Cu(OH)2 và sự đông tụ protein do nhiệt.",
      contentMarkdown: `### 1. Khái niệm Peptide và Liên kết Peptide
- **Liên kết peptide** là liên kết $-\\ce{CO-NH}-$ giữa hai đơn vị $\\alpha$-amino acid.
- **Peptide** là hợp chất chứa từ 2 đến 50 gốc $\\alpha$-amino acid liên kết với nhau bằng các liên kết peptide.
  + Phân tử chứa 2 gốc $\\alpha$-amino acid gọi là dipeptide (có 1 liên kết peptide).
  + Phân tử chứa 3 gốc gọi là tripeptide (có 2 liên kết peptide).

### 2. Thí nghiệm Phản ứng Màu Biuret
- **Điều kiện**: Các hợp chất có từ **2 liên kết peptide trở lên** (từ tripeptide trở lên hoặc protein) phản ứng được với $\\ce{Cu(OH)2}$ trong môi trường kiềm.
  *(Lưu ý cực quan trọng: Dipeptide KHÔNG có phản ứng màu Biuret!)*.
- **Tiến hành thí nghiệm**:
  + Cho vào ống nghiệm: $1\\text{ ml}$ dung dịch lòng trắng trứng (Albumin) + $1\\text{ ml}$ dung dịch $\\ce{NaOH}$ 30%.
  + Nhỏ tiếp 2-3 giọt dung dịch $\\ce{CuSO4}$ 2%, lắc đều.
  + *Hiện tượng*: Xuất hiện **màu tím đặc trưng** của phức chất giữa ion $\\ce{Cu^{2+}}$ với các liên kết peptide.

### 3. Sự Đông Tụ của Protein
- Khi đun nóng (luộc trứng, nấu riêu cua) hoặc khi thêm acid, kiềm hay muối kim loại nặng, protein bị mất cấu trúc bậc cao và kết tụ lại thành khối rắn gọi là **sự đông tụ protein**.`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Tripeptide + Cu(OH)2/OH- -> Phức chất màu tím đặc trưng}",
        "\\ce{H2N-CH2-CO-NH-CH(CH3)-COOH + 2NaOH -> H2N-CH2-COONa + H2N-CH(CH3)-COONa + H2O}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Liên kết peptit", iupac: "Peptide Bond (-CO-NH-)", pronunciation: "/ˈpɛptaɪd bɒnd/" },
        { old: "Phản ứng Biure", iupac: "Biuret Reaction", pronunciation: "/ˌbaɪjʊˈrɛt riˈækʃən/" },
        { old: "Lòng trắng trứng", iupac: "Egg Albumin (Protein)", pronunciation: "/ælˈbjuːmɪn/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bẫy trắc nghiệm Đúng/Sai: Dipeptide KHÔNG tham gia phản ứng màu Biuret (cần tối thiểu tripeptide).",
        "Thủy phân n-peptide cần (n-1) phân tử nước và tạo n phân tử amino acid.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  // ==========================================================================
  // LỚP 12: CHUYÊN ĐỀ 4 — KIM LOẠI, THẾ ĐIỆN CỰC CHUẨN, PIN GALVANI & ĐIỆN PHÂN
  // ==========================================================================
  const topic12Metal = await prisma.topic.upsert({
    where: { code: "CHEM12-CH6-METAL" },
    update: {
      title: "Đại cương Kim loại, Thế điện cực chuẩn, Pin Galvani & Điện phân (Lớp 12)",
      description: "Thế điện cực chuẩn E°, quy tắc Alpha, mô hình Pin Galvani Zn - Cu và Điện phân dung dịch CuSO4 điện cực trơ.",
    },
    create: {
      code: "CHEM12-CH6-METAL",
      elementSymbol: "Fe",
      atomicNumber: 26,
      atomicMass: "55.85 u",
      title: "Đại cương Kim loại, Thế điện cực chuẩn, Pin Galvani & Điện phân (Lớp 12)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#FF2A85",
      description: "Thế điện cực chuẩn E°, quy tắc Alpha, mô hình Pin Galvani Zn - Cu và Điện phân dung dịch CuSO4 điện cực trơ.",
      iupacTermsJson: JSON.stringify([
        { symbol: "E°", oldName: "Thế điện cực", iupacName: "Standard Electrode Potential" },
        { symbol: "Zn-Cu", oldName: "Pin Gan-va-ni", iupacName: "Galvanic Cell" },
        { symbol: "CuSO4", oldName: "Điện phân", iupacName: "Electrolysis" },
      ]),
      orderIndex: 4,
    },
  });

  // Bài 1: Thế điện cực & Pin Galvani
  await prisma.lesson.upsert({
    where: { slug: "the-dien-cuc-chuan-pin-galvani-va-bao-toan-electron-lop-12" },
    update: {
      topicId: topic12Metal.id,
      title: "Bài 1: Thế Điện Cực Chuẩn & Mô Hình Pin Điện Hóa Galvani (Zn - Cu)",
      summary: "Ý nghĩa của thế điện cực chuẩn E°, tính sức điện động chuẩn của pin E°pin = E°catot - E°anot, vai trò của cầu muối KCl và sự dịch chuyển electron.",
      contentMarkdown: `### 1. Cặp Oxi Hóa - Khử và Thế Điện Cực Chuẩn ($E^\\circ$)
- Trong cặp oxi hóa - khử $\\ce{M^{n+}/M}$, giá trị thế điện cực chuẩn $E^\\circ$ đo lường khả năng thu electron của dạng oxi hóa $\\ce{M^{n+}}$ ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}, 1\\text{ M}$).
- $E^\\circ_{\\ce{M^{n+}/M}}$ càng **lớn** thì tính oxi hóa của $\\ce{M^{n+}}$ càng **mạnh**, tính khử của $\\ce{M}$ càng **yếu**.

### 2. Mô hình Pin Điện Hóa Galvani (Zn - Cu)
- Cấu tạo:
  + **Cực âm (Anode)**: Thanh Kẽm ($\\text{Zn}$) nhúng trong cốc dung dịch $\\ce{ZnSO4}$ 1M.
  + **Cực dương (Cathode)**: Thanh Đồng ($\\text{Cu}$) nhúng trong cốc dung dịch $\\ce{CuSO4}$ 1M.
  + **Cầu muối (Salt bridge)**: Ống chữ U chứa dung dịch chất điện li trơ $\\ce{KCl}$ giữ cân bằng điện tích giữa 2 cốc.
- **Phản ứng xảy ra ở các điện cực**:
  + Tại **Anot (-)**: Quá trình oxi hóa kẽm: $\\ce{Zn -> Zn^{2+} + 2e}$ (thanh kẽm mòn dần).
  + Tại **Catot (+)**: Quá trình khử ion đồng: $\\ce{Cu^{2+} + 2e -> Cu}$ (thanh đồng bám thêm đồng đỏ).
- **Sức điện động chuẩn của Pin**:
  $$E^\\circ_{\\text{pin}} = E^\\circ_{\\text{catot (+)}} - E^\\circ_{\\text{anot (-)}} = +0,340 - (-0,762) = 1,102\\text{ V}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Zn (s) + Cu^{2+} (aq) -> Zn^{2+} (aq) + Cu (s)} \\quad (E^\\circ = 1,102\\text{ V})",
        "E^\\circ_{\\text{pin}} = E^\\circ_{\\text{catot}} - E^\\circ_{\\text{anot}}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Anot (cực âm pin)", iupac: "Anode (Oxidation)", pronunciation: "/ˈænoʊd/" },
        { old: "Catot (cực dương pin)", iupac: "Cathode (Reduction)", pronunciation: "/ˈkæθoʊd/" },
        { old: "Cầu muối", iupac: "Salt Bridge", pronunciation: "/sɔːlt brɪdʒ/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Ghi nhớ: Dòng electron chạy từ Anot (-) sang Catot (+) qua dây dẫn ngoài; dòng ion âm (Cl-) từ cầu muối dịch chuyển về cốc Anot để trung hòa Zn2+.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
    create: {
      topicId: topic12Metal.id,
      title: "Bài 1: Thế Điện Cực Chuẩn & Mô Hình Pin Điện Hóa Galvani (Zn - Cu)",
      slug: "the-dien-cuc-chuan-pin-galvani-va-bao-toan-electron-lop-12",
      summary: "Ý nghĩa của thế điện cực chuẩn E°, tính sức điện động chuẩn của pin E°pin = E°catot - E°anot, vai trò của cầu muối KCl và sự dịch chuyển electron.",
      contentMarkdown: `### 1. Cặp Oxi Hóa - Khử và Thế Điện Cực Chuẩn ($E^\\circ$)
- Trong cặp oxi hóa - khử $\\ce{M^{n+}/M}$, giá trị thế điện cực chuẩn $E^\\circ$ đo lường khả năng thu electron của dạng oxi hóa $\\ce{M^{n+}}$ ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}, 1\\text{ M}$).
- $E^\\circ_{\\ce{M^{n+}/M}}$ càng **lớn** thì tính oxi hóa của $\\ce{M^{n+}}$ càng **mạnh**, tính khử của $\\ce{M}$ càng **yếu**.

### 2. Mô hình Pin Điện Hóa Galvani (Zn - Cu)
- Cấu tạo:
  + **Cực âm (Anode)**: Thanh Kẽm ($\\text{Zn}$) nhúng trong cốc dung dịch $\\ce{ZnSO4}$ 1M.
  + **Cực dương (Cathode)**: Thanh Đồng ($\\text{Cu}$) nhúng trong cốc dung dịch $\\ce{CuSO4}$ 1M.
  + **Cầu muối (Salt bridge)**: Ống chữ U chứa dung dịch chất điện li trơ $\\ce{KCl}$ giữ cân bằng điện tích giữa 2 cốc.
- **Phản ứng xảy ra ở các điện cực**:
  + Tại **Anot (-)**: Quá trình oxi hóa kẽm: $\\ce{Zn -> Zn^{2+} + 2e}$ (thanh kẽm mòn dần).
  + Tại **Catot (+)**: Quá trình khử ion đồng: $\\ce{Cu^{2+} + 2e -> Cu}$ (thanh đồng bám thêm đồng đỏ).
- **Sức điện động chuẩn của Pin**:
  $$E^\\circ_{\\text{pin}} = E^\\circ_{\\text{catot (+)}} - E^\\circ_{\\text{anot (-)}} = +0,340 - (-0,762) = 1,102\\text{ V}$$`,
      keyEquationsJson: JSON.stringify([
        "\\ce{Zn (s) + Cu^{2+} (aq) -> Zn^{2+} (aq) + Cu (s)} \\quad (E^\\circ = 1,102\\text{ V})",
        "E^\\circ_{\\text{pin}} = E^\\circ_{\\text{catot}} - E^\\circ_{\\text{anot}}",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Anot (cực âm pin)", iupac: "Anode (Oxidation)", pronunciation: "/ˈænoʊd/" },
        { old: "Catot (cực dương pin)", iupac: "Cathode (Reduction)", pronunciation: "/ˈkæθoʊd/" },
        { old: "Cầu muối", iupac: "Salt Bridge", pronunciation: "/sɔːlt brɪdʒ/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Ghi nhớ: Dòng electron chạy từ Anot (-) sang Catot (+) qua dây dẫn ngoài; dòng ion âm (Cl-) từ cầu muối dịch chuyển về cốc Anot để trung hòa Zn2+.",
      ]),
      durationMinutes: 45,
      orderIndex: 1,
    },
  });

  // Bài 2: Điện phân dung dịch & Định luật Faraday
  await prisma.lesson.upsert({
    where: { slug: "dien-phan-dung-dich-va-dinh-luat-faraday-lop-12" },
    update: {
      topicId: topic12Metal.id,
      title: "Bài 2: Điện Phân Dung Dịch CuSO4 & Định Luật Faraday",
      summary: "Bản chất của hiện tượng điện phân, thứ tự khử ở Catot, thứ tự oxi hóa ở Anot, hiện tượng bám kim loại Cu đỏ và sủi bọt khí O2.",
      contentMarkdown: `### 1. Bản chất của Sự Điện Phân
Điện phân là quá trình oxi hóa - khử xảy ra trên bề mặt các điện cực dưới tác dụng của **dòng điện một chiều** truyền qua dung dịch hoặc chất điện li nóng chảy.
- **Tại Catot (Cực âm - nối với cực âm nguồn điện)**: Xảy ra quá trình **khử** ion dương (hoặc nước):
  $$\\ce{Cu^{2+} + 2e -> Cu v (kim loại đồng màu đỏ bám trên điện cực)}$$
- **Tại Anot (Cực dương - nối với cực dương nguồn điện)**: Xảy ra quá trình **oxi hóa** chất khử:
  $$\\ce{2H2O -> 4H+ + O2 ^ (sủi bọt khí không màu) + 4e}$$
- **Phương trình điện phân tổng quát**:
  $$\\ce{2CuSO4 + 2H2O ->[dpdd, cuc trơ] 2Cu v (Catot) + O2 ^ (Anot) + 2H2SO4}$$
- *Hiện tượng quan sát*: Dung dịch $\\ce{CuSO4}$ màu xanh lam nhạt dần, thanh than chì cực âm bám kim loại đồng màu đỏ, cực dương sủi bọt khí $\\ce{O2}$. Khi $\\ce{Cu^{2+}}$ hết, dung dịch chuyển sang không màu ($\\text{H}_2\\text{SO}_4$).

### 2. Định luật Faraday
Khối lượng chất giải phóng ở điện cực tính theo công thức:
$$m = \\frac{A \\cdot I \\cdot t}{n \\cdot F} = \\frac{A \\cdot q}{n \\cdot F}$$
Trong đó: $n_e = \\frac{I \\cdot t}{F}$ (với $F = 96500\\text{ C/mol}$).`,
      keyEquationsJson: JSON.stringify([
        "\\ce{2CuSO4 + 2H2O ->[dpdd] 2Cu v + O2 ^ + 2H2SO4}",
        "n_e = \\frac{I \\cdot t}{F}",
        "m_Cu = \\frac{n_e}{2} \\cdot 64",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Điện lượng", iupac: "Electric Charge (q = I*t)", pronunciation: "/ɪˈlɛktrɪk tʃɑːrdʒ/" },
        { old: "Hằng số Fa-ra-đây", iupac: "Faraday Constant (F = 96500)", pronunciation: "/ˈfærədeɪ/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bảo toàn electron xuyên suốt quá trình điện phân: Tổng e nhường ở Anot luôn bằng tổng e nhận ở Catot = n_e = (I*t)/F.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
    create: {
      topicId: topic12Metal.id,
      title: "Bài 2: Điện Phân Dung Dịch CuSO4 & Định Luật Faraday",
      slug: "dien-phan-dung-dich-va-dinh-luat-faraday-lop-12",
      summary: "Bản chất của hiện tượng điện phân, thứ tự khử ở Catot, thứ tự oxi hóa ở Anot, hiện tượng bám kim loại Cu đỏ và sủi bọt khí O2.",
      contentMarkdown: `### 1. Bản chất của Sự Điện Phân
Điện phân là quá trình oxi hóa - khử xảy ra trên bề mặt các điện cực dưới tác dụng của **dòng điện một chiều** truyền qua dung dịch hoặc chất điện li nóng chảy.
- **Tại Catot (Cực âm - nối với cực âm nguồn điện)**: Xảy ra quá trình **khử** ion dương (hoặc nước):
  $$\\ce{Cu^{2+} + 2e -> Cu v (kim loại đồng màu đỏ bám trên điện cực)}$$
- **Tại Anot (Cực dương - nối với cực dương nguồn điện)**: Xảy ra quá trình **oxi hóa** chất khử:
  $$\\ce{2H2O -> 4H+ + O2 ^ (sủi bọt khí không màu) + 4e}$$
- **Phương trình điện phân tổng quát**:
  $$\\ce{2CuSO4 + 2H2O ->[dpdd, cuc trơ] 2Cu v (Catot) + O2 ^ (Anot) + 2H2SO4}$$
- *Hiện tượng quan sát*: Dung dịch $\\ce{CuSO4}$ màu xanh lam nhạt dần, thanh than chì cực âm bám kim loại đồng màu đỏ, cực dương sủi bọt khí $\\ce{O2}$. Khi $\\ce{Cu^{2+}}$ hết, dung dịch chuyển sang không màu ($\\text{H}_2\\text{SO}_4$).

### 2. Định luật Faraday
Khối lượng chất giải phóng ở điện cực tính theo công thức:
$$m = \\frac{A \\cdot I \\cdot t}{n \\cdot F} = \\frac{A \\cdot q}{n \\cdot F}$$
Trong đó: $n_e = \\frac{I \\cdot t}{F}$ (với $F = 96500\\text{ C/mol}$).`,
      keyEquationsJson: JSON.stringify([
        "\\ce{2CuSO4 + 2H2O ->[dpdd] 2Cu v + O2 ^ + 2H2SO4}",
        "n_e = \\frac{I \\cdot t}{F}",
        "m_Cu = \\frac{n_e}{2} \\cdot 64",
      ]),
      iupacGlossaryJson: JSON.stringify([
        { old: "Điện lượng", iupac: "Electric Charge (q = I*t)", pronunciation: "/ɪˈlɛktrɪk tʃɑːrdʒ/" },
        { old: "Hằng số Fa-ra-đây", iupac: "Faraday Constant (F = 96500)", pronunciation: "/ˈfærədeɪ/" },
      ]),
      conservationTipsJson: JSON.stringify([
        "Bảo toàn electron xuyên suốt quá trình điện phân: Tổng e nhường ở Anot luôn bằng tổng e nhận ở Catot = n_e = (I*t)/F.",
      ]),
      durationMinutes: 45,
      orderIndex: 2,
    },
  });

  console.log("✅ Đã cập nhật trọn vẹn toàn bộ các bài học chuyên sâu cho Lớp 10, 11, 12!");
}

main()
  .catch((e) => {
    console.error("Lỗi:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
