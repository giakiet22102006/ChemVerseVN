import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const topic10Thermo = await prisma.topic.findUnique({
    where: { code: "CHEM10-CH1-THERMO" },
  });

  if (topic10Thermo) {
    await prisma.lesson.upsert({
      where: { slug: "tinh-bien-thien-enthalpy-theo-eb-va-nhiet-tao-thanh-lop-10" },
      update: {
        topicId: topic10Thermo.id,
        title: "Bài 2: Tính Biến Thiên Enthalpy Theo Năng Lượng Liên Kết & Nhiệt Tạo Thành Chuẩn",
        summary: "Công thức định luật Hess, tính Delta_r H^o_298 từ năng lượng liên kết Eb của chất đầu và sản phẩm, tính theo nhiệt tạo thành chuẩn Delta_f H^o_298.",
        contentMarkdown: `### 1. Tính Biến Thiên Enthalpy Phản Ứng Theo Nhiệt Tạo Thành Chuẩn ($\\Delta_f H^\\circ_{298}$)
- **Nhiệt tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$)** là lượng nhiệt kèm theo phản ứng tạo thành $1\\text{ mol}$ chất đó từ các đơn chất bền nhất ở điều kiện chuẩn ($298\\text{ K}, 1\\text{ bar}$).
- *Quy ước*: Nhiệt tạo thành chuẩn của các đơn chất bền nhất bằng $0$ (ví dụ: $\\Delta_f H^\\circ_{298}(\\ce{O2, N2, H2, C}_{graphite}) = 0\\text{ kJ/mol}$).
- **Công thức tính tổng quát**:
  $$\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{Sản phẩm}) - \\sum \\Delta_f H^\\circ_{298}(\\text{Chất đầu})$$

### 2. Tính Biến Thiên Enthalpy Theo Năng Lượng Liên Kết ($E_b$)
- Áp dụng cho các phản ứng mà **tất cả các chất phản ứng và sản phẩm đều ở thể khí**:
  $$\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{Chất đầu}) - \\sum E_b(\\text{Sản phẩm})$$
- *Quy tắc ghi nhớ*:
  + Theo nhiệt tạo thành: **[Sau] - [Trước]** (Sản phẩm trừ Chất đầu).
  + Theo năng lượng liên kết: **[Trước] - [Sau]** (Chất đầu trừ Sản phẩm).

### 3. Phân biệt Phản ứng Tỏa nhiệt & Thu nhiệt
- Nếu $\\Delta_r H^\\circ_{298} < 0$: Phản ứng **tỏa nhiệt** (nhiệt độ môi trường xung quanh tăng lên, hệ giải phóng năng lượng bền vững hơn).
- Nếu $\\Delta_r H^\\circ_{298} > 0$: Phản ứng **thu nhiệt** (nhiệt độ môi trường xung quanh giảm đi, hệ hấp thụ nhiệt từ bên ngoài).`,
        keyEquationsJson: JSON.stringify([
          "\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{sp}) - \\sum \\Delta_f H^\\circ_{298}(\\text{cđ})",
          "\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{cđ}) - \\sum E_b(\\text{sp})",
        ]),
        iupacGlossaryJson: JSON.stringify([
          { old: "Biến thiên enthalpy", iupac: "Standard Enthalpy Change", pronunciation: "/ˈɛnθəlpi tʃeɪndʒ/" },
          { old: "Năng lượng liên kết", iupac: "Bond Energy (Eb)", pronunciation: "/bɒnd ˈɛnərdʒi/" },
        ]),
        conservationTipsJson: JSON.stringify([
          "Ghi nhớ: Đơn chất bền thì Delta_f H^o = 0, nhưng năng lượng liên kết Eb của đơn chất thì KHÁC 0!",
        ]),
        durationMinutes: 45,
        orderIndex: 2,
      },
      create: {
        topicId: topic10Thermo.id,
        title: "Bài 2: Tính Biến Thiên Enthalpy Theo Năng Lượng Liên Kết & Nhiệt Tạo Thành Chuẩn",
        slug: "tinh-bien-thien-enthalpy-theo-eb-va-nhiet-tao-thanh-lop-10",
        summary: "Công thức định luật Hess, tính Delta_r H^o_298 từ năng lượng liên kết Eb của chất đầu và sản phẩm, tính theo nhiệt tạo thành chuẩn Delta_f H^o_298.",
        contentMarkdown: `### 1. Tính Biến Thiên Enthalpy Phản Ứng Theo Nhiệt Tạo Thành Chuẩn ($\\Delta_f H^\\circ_{298}$)
- **Nhiệt tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$)** là lượng nhiệt kèm theo phản ứng tạo thành $1\\text{ mol}$ chất đó từ các đơn chất bền nhất ở điều kiện chuẩn ($298\\text{ K}, 1\\text{ bar}$).
- *Quy ước*: Nhiệt tạo thành chuẩn của các đơn chất bền nhất bằng $0$ (ví dụ: $\\Delta_f H^\\circ_{298}(\\ce{O2, N2, H2, C}_{graphite}) = 0\\text{ kJ/mol}$).
- **Công thức tính tổng quát**:
  $$\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{Sản phẩm}) - \\sum \\Delta_f H^\\circ_{298}(\\text{Chất đầu})$$

### 2. Tính Biến Thiên Enthalpy Theo Năng Lượng Liên Kết ($E_b$)
- Áp dụng cho các phản ứng mà **tất cả các chất phản ứng và sản phẩm đều ở thể khí**:
  $$\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{Chất đầu}) - \\sum E_b(\\text{Sản phẩm})$$
- *Quy tắc ghi nhớ*:
  + Theo nhiệt tạo thành: **[Sau] - [Trước]** (Sản phẩm trừ Chất đầu).
  + Theo năng lượng liên kết: **[Trước] - [Sau]** (Chất đầu trừ Sản phẩm).

### 3. Phân biệt Phản ứng Tỏa nhiệt & Thu nhiệt
- Nếu $\\Delta_r H^\\circ_{298} < 0$: Phản ứng **tỏa nhiệt** (nhiệt độ môi trường xung quanh tăng lên, hệ giải phóng năng lượng bền vững hơn).
- Nếu $\\Delta_r H^\\circ_{298} > 0$: Phản ứng **thu nhiệt** (nhiệt độ môi trường xung quanh giảm đi, hệ hấp thụ nhiệt từ bên ngoài).`,
        keyEquationsJson: JSON.stringify([
          "\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{sp}) - \\sum \\Delta_f H^\\circ_{298}(\\text{cđ})",
          "\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{cđ}) - \\sum E_b(\\text{sp})",
        ]),
        iupacGlossaryJson: JSON.stringify([
          { old: "Biến thiên enthalpy", iupac: "Standard Enthalpy Change", pronunciation: "/ˈɛnθəlpi tʃeɪndʒ/" },
          { old: "Năng lượng liên kết", iupac: "Bond Energy (Eb)", pronunciation: "/bɒnd ˈɛnərdʒi/" },
        ]),
        conservationTipsJson: JSON.stringify([
          "Ghi nhớ: Đơn chất bền thì Delta_f H^o = 0, nhưng năng lượng liên kết Eb của đơn chất thì KHÁC 0!",
        ]),
        durationMinutes: 45,
        orderIndex: 2,
      },
    });
  }

  const topic11Carbonyl = await prisma.topic.findUnique({
    where: { code: "CHEM11-CH6-CARBONYL" },
  });

  if (topic11Carbonyl) {
    await prisma.lesson.upsert({
      where: { slug: "carboxylic-acid-danh-phap-va-tinh-chat-hoa-hoc-lop-11" },
      update: {
        topicId: topic11Carbonyl.id,
        title: "Bài 2: Carboxylic Acid — Danh Pháp IUPAC, Tính Acid & Phản Ứng Ester Hóa",
        summary: "Nhóm chức carboxyl -COOH, liên kết hydrogen dạng dimer làm nhiệt độ sôi cao nhất trong các hợp chất hữu cơ có cùng số C, tính acid yếu và phản ứng ester hóa.",
        contentMarkdown: `### 1. Cấu trúc và Tính chất Vật lý của Carboxylic Acid
- Carboxylic acid là hợp chất hữu cơ chứa nhóm carboxyl ($-\\ce{COOH}$) liên kết trực tiếp với nguyên tử carbon hoặc hydrogen:
  $$\\ce{R-COOH}$$
- **Nhiệt độ sôi cao bất thường**: Do tạo được **liên kết hydrogen liên phân tử dạng dime (dimer)** rất bền vững:
  $$\\text{Nhiệt độ sôi}: \\text{Acid} > \\text{Alcohol} > \\text{Aldehyde} \\approx \\text{Ketone} > \\text{Hydrocarbon}$$

### 2. Tính chất Hóa học Đặc trưng
1. **Tính acid**: Làm quỳ tím hóa đỏ, tác dụng với kim loại trước H, basic oxide, base và muối của acid yếu hơn:
   $$\\ce{2CH3COOH + CaCO3 -> (CH3COO)2Ca + CO2 ^ + H2O}$$
2. **Phản ứng Ester hóa (Thuận nghịch - xúc tác $\\ce{H2SO4}$ đặc đun nóng)**:
   $$\\ce{CH3COOH + C2H5OH <=>[H2SO4 \\text{ đặc}, t^\\circ] CH3COOC2H5 + H2O}$$
3. **Phản ứng đặc biệt của Formic Acid ($\\ce{HCOOH}$)**:
   - Do phân tử $\\ce{H-COOH}$ vẫn còn chứa nhóm $-\\ce{CH=O}$ của aldehyde, nên **formic acid tham gia được phản ứng tráng bạc** với thuốc thử Tollens:
     $$\\ce{HCOOH + 2[Ag(NH3)2]OH -> (NH4)2CO3 + 2Ag v + 2NH3 + H2O}$$`,
        keyEquationsJson: JSON.stringify([
          "\\ce{CH3COOH + NaOH -> CH3COONa + H2O}",
          "\\ce{CH3COOH + C2H5OH <=>[H2SO4, t^\\circ] CH3COOC2H5 + H2O}",
          "\\ce{HCOOH + 2[Ag(NH3)2]OH -> (NH4)2CO3 + 2Ag v + 2NH3 + H2O}",
        ]),
        iupacGlossaryJson: JSON.stringify([
          { old: "Axit fomic", iupac: "Methanoic acid", pronunciation: "/ˌmɛθəˈnoʊɪk ˈæsɪd/" },
          { old: "Axit axetic", iupac: "Ethanoic acid / Acetic acid", pronunciation: "/ˌɛθəˈnoʊɪk ˈæsɪd/" },
        ]),
        conservationTipsJson: JSON.stringify([
          "Formic acid HCOOH và các ester của nó (HCOOR) là những acid/ester DUY NHẤT có khả năng tham gia phản ứng tráng bạc và làm mất màu nước bromine!",
        ]),
        durationMinutes: 45,
        orderIndex: 2,
      },
      create: {
        topicId: topic11Carbonyl.id,
        title: "Bài 2: Carboxylic Acid — Danh Pháp IUPAC, Tính Acid & Phản Ứng Ester Hóa",
        slug: "carboxylic-acid-danh-phap-va-tinh-chat-hoa-hoc-lop-11",
        summary: "Nhóm chức carboxyl -COOH, liên kết hydrogen dạng dimer làm nhiệt độ sôi cao nhất trong các hợp chất hữu cơ có cùng số C, tính acid yếu và phản ứng ester hóa.",
        contentMarkdown: `### 1. Cấu trúc và Tính chất Vật lý của Carboxylic Acid
- Carboxylic acid là hợp chất hữu cơ chứa nhóm carboxyl ($-\\ce{COOH}$) liên kết trực tiếp với nguyên tử carbon hoặc hydrogen:
  $$\\ce{R-COOH}$$
- **Nhiệt độ sôi cao bất thường**: Do tạo được **liên kết hydrogen liên phân tử dạng dime (dimer)** rất bền vững:
  $$\\text{Nhiệt độ sôi}: \\text{Acid} > \\text{Alcohol} > \\text{Aldehyde} \\approx \\text{Ketone} > \\text{Hydrocarbon}$$

### 2. Tính chất Hóa học Đặc trưng
1. **Tính acid**: Làm quỳ tím hóa đỏ, tác dụng với kim loại trước H, basic oxide, base và muối của acid yếu hơn:
   $$\\ce{2CH3COOH + CaCO3 -> (CH3COO)2Ca + CO2 ^ + H2O}$$
2. **Phản ứng Ester hóa (Thuận nghịch - xúc tác $\\ce{H2SO4}$ đặc đun nóng)**:
   $$\\ce{CH3COOH + C2H5OH <=>[H2SO4 \\text{ đặc}, t^\\circ] CH3COOC2H5 + H2O}$$
3. **Phản ứng đặc biệt của Formic Acid ($\\ce{HCOOH}$)**:
   - Do phân tử $\\ce{H-COOH}$ vẫn còn chứa nhóm $-\\ce{CH=O}$ của aldehyde, nên **formic acid tham gia được phản ứng tráng bạc** với thuốc thử Tollens:
     $$\\ce{HCOOH + 2[Ag(NH3)2]OH -> (NH4)2CO3 + 2Ag v + 2NH3 + H2O}$$`,
        keyEquationsJson: JSON.stringify([
          "\\ce{CH3COOH + NaOH -> CH3COONa + H2O}",
          "\\ce{CH3COOH + C2H5OH <=>[H2SO4, t^\\circ] CH3COOC2H5 + H2O}",
          "\\ce{HCOOH + 2[Ag(NH3)2]OH -> (NH4)2CO3 + 2Ag v + 2NH3 + H2O}",
        ]),
        iupacGlossaryJson: JSON.stringify([
          { old: "Axit fomic", iupac: "Methanoic acid", pronunciation: "/ˌmɛθəˈnoʊɪk ˈæsɪd/" },
          { old: "Axit axetic", iupac: "Ethanoic acid / Acetic acid", pronunciation: "/ˌɛθəˈnoʊɪk ˈæsɪd/" },
        ]),
        conservationTipsJson: JSON.stringify([
          "Formic acid HCOOH và các ester của nó (HCOOR) là những acid/ester DUY NHẤT có khả năng tham gia phản ứng tráng bạc và làm mất màu nước bromine!",
        ]),
        durationMinutes: 45,
        orderIndex: 2,
      },
    });
  }

  console.log("Đã bổ sung bài học cho Thermo và Carbonyl thành công!");
}

main().finally(() => prisma.$disconnect());
