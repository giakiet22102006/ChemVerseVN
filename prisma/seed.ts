import { PrismaClient, Role, TextbookSeries, QuestionType, SessionStatus, ClassroomMemberStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedTopics } from "./seed-data-topics";
import { seedExam2 } from "./seed-exam2";

const prisma = new PrismaClient();

const LOCAL_DB_HOSTS = new Set(["localhost", "127.0.0.1", "postgres", "host.docker.internal"]);

async function main() {
  const dbUrl = process.env.DATABASE_URL || "";
  let dbHost = "";
  try {
    dbHost = new URL(dbUrl).hostname.toLowerCase();
  } catch {
    dbHost = "";
  }
  const isLocalDbHost = LOCAL_DB_HOSTS.has(dbHost);
  const allowCloudReseed = process.env.ALLOW_CLOUD_DB_RESEED === "I_UNDERSTAND_DATA_LOSS";
  const allowLocalDockerSeed = isLocalDbHost && process.env.ALLOW_LOCAL_DOCKER_SEED === "true";

  if (!isLocalDbHost && !allowCloudReseed) {
    throw new Error(
      "ABORTED: prisma/seed.ts resets all tables (deleteMany). Set ALLOW_CLOUD_DB_RESEED=I_UNDERSTAND_DATA_LOSS explicitly if you truly intend to wipe a cloud/remote database."
    );
  }
  if (isLocalDbHost && process.env.NODE_ENV === "production" && !allowLocalDockerSeed && !allowCloudReseed) {
    throw new Error(
      "ABORTED: prisma/seed.ts in production on a local DB requires ALLOW_LOCAL_DOCKER_SEED=true (or ALLOW_CLOUD_DB_RESEED=I_UNDERSTAND_DATA_LOSS)."
    );
  }

  console.log("🧪 [ChemVerse VN] Bắt đầu khởi tạo dữ liệu mẫu Hóa học THPT (GDPT 2018 & Cấu trúc Đề thi 2025)...");

  // Xóa dữ liệu cũ theo thứ tự khóa ngoại để đảm bảo idempotent
  await prisma.classroomAnnouncement.deleteMany();
  await prisma.classroomAssignment.deleteMany();
  await prisma.classroomMember.deleteMany();
  await prisma.classroom.deleteMany();
  await prisma.simulatedEmail.deleteMany();
  await prisma.examSubmission.deleteMany();
  await prisma.question.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.sessionLog.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.user.deleteMany();

  const defaultPasswordHash = await bcrypt.hash("ChemVerse@2025", 10);

  // ==========================================================================
  // 1. KHỞI TẠO TÀI KHOẢN 3 PHÂN LUỒNG (@gmail.com bắt buộc)
  // ==========================================================================
  const adminUser = await prisma.user.create({
    data: {
      email: "admin.chemverse@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "TS. Nguyễn Hoàng Minh (Quản trị viên Hệ thống)",
      role: Role.ADMIN,
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      isEmailVerified: true,
      activeSessionId: "seed-admin-session-001",
      activeDeviceFingerprint: "Windows 11 | Chrome 134 | 127.0.0.1",
      isLocked: false,
    },
  });

  const teacherUser = await prisma.user.create({
    data: {
      email: "gv.hoahoc.thpt@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "ThS. Trần Thị Thanh Hương (Giáo viên Hóa THPT)",
      role: Role.TEACHER,
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      isEmailVerified: true,
      activeSessionId: "seed-teacher-session-001",
      activeDeviceFingerprint: "macOS Sequoia | Safari 18 | 192.168.1.15",
      isLocked: false,
    },
  });

  const student12User = await prisma.user.create({
    data: {
      email: "hocsinh12.chemverse@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "Lê Minh Khôi (Lớp 12A1 - Chuyên Hóa)",
      role: Role.STUDENT,
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      isEmailVerified: true,
      activeSessionId: "seed-student12-session-001",
      activeDeviceFingerprint: "Windows 11 | Edge 134 | 127.0.0.1",
      isLocked: false,
    },
  });

  const student11User = await prisma.user.create({
    data: {
      email: "hocsinh11.chemverse@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "Phạm Ngọc Ánh (Lớp 11B2 - Chân trời sáng tạo)",
      role: Role.STUDENT,
      grade: 11,
      textbookSeries: TextbookSeries.CTST,
      isEmailVerified: true,
      isLocked: false,
    },
  });

  const student10User = await prisma.user.create({
    data: {
      email: "hocsinh10.chemverse@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "Đặng Quốc Bảo (Lớp 10C3 - Cánh diều)",
      role: Role.STUDENT,
      grade: 10,
      textbookSeries: TextbookSeries.CD,
      isEmailVerified: true,
      isLocked: false,
    },
  });

  // Tạo SessionLog mẫu minh họa cơ chế Single-Device Lock & Revoked Session
  await prisma.sessionLog.createMany({
    data: [
      {
        userId: student12User.id,
        sessionId: "seed-student12-old-session-000",
        deviceName: "iPhone 15 Pro - Mobile Safari",
        browser: "Mobile Safari",
        os: "iOS 18.2",
        ipAddress: "113.161.72.104",
        loginAt: new Date(Date.now() - 3600 * 1000 * 5),
        logoutAt: new Date(Date.now() - 3600 * 1000 * 2),
        status: SessionStatus.REVOKED_BY_NEW_DEVICE,
        alertSent: true,
        revokedByDevice: "Windows 11 | Edge 134 | 127.0.0.1",
      },
      {
        userId: student12User.id,
        sessionId: "seed-student12-session-001",
        deviceName: "Windows Desktop - Edge 134",
        browser: "Microsoft Edge 134",
        os: "Windows 11 Pro",
        ipAddress: "127.0.0.1",
        loginAt: new Date(Date.now() - 3600 * 1000 * 2),
        status: SessionStatus.ACTIVE,
        alertSent: false,
      },
      {
        userId: teacherUser.id,
        sessionId: "seed-teacher-session-001",
        deviceName: "MacBook Pro M3 - Safari 18",
        browser: "Safari 18",
        os: "macOS Sequoia",
        ipAddress: "192.168.1.15",
        loginAt: new Date(Date.now() - 3600 * 1000 * 1),
        status: SessionStatus.ACTIVE,
        alertSent: false,
      },
    ],
  });

  // ==========================================================================
  // 2. KHỞI TẠO CHUYÊN ĐỀ (TOPIC) & BÀI GIẢNG (LESSON) CHUẨN IUPAC MỚI (10, 11, 12)
  // ==========================================================================
  const topic10Atom = await prisma.topic.create({
    data: {
      code: "CHEM10-CH1-THERMO",
      elementSymbol: "En",
      atomicNumber: 10,
      atomicMass: "298.15 K",
      title: "Năng lượng Hóa học & Biến thiên Enthalpy (Lớp 10)",
      grade: 10,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#F59E0B",
      description:
        "Khám phá phản ứng tỏa nhiệt, thu nhiệt, Enthalpy tạo thành chuẩn và biến thiên Enthalpy của phản ứng hóa học theo điều kiện chuẩn 25°C, 1 bar.",
      iupacTermsJson: JSON.stringify([
        { symbol: "ΔrH°298", oldName: "Nhiệt phản ứng", iupacName: "Standard Enthalpy Change of Reaction" },
        { symbol: "ΔfH°298", oldName: "Nhiệt tạo thành chuẩn", iupacName: "Standard Enthalpy of Formation" },
        { symbol: "S", oldName: "Lưu huỳnh", iupacName: "Sulfur" },
        { symbol: "O2", oldName: "Khí Oxi", iupacName: "Oxygen" },
      ]),
      orderIndex: 1,
      lessons: {
        create: [
          {
            title: "Bài 1: Enthalpy tạo thành và Biến thiên Enthalpy của phản ứng hóa học",
            slug: "enthalpy-tao-thanh-va-bien-thien-enthalpy-lop-10",
            summary:
              "Phân biệt phản ứng tỏa nhiệt (ΔrH°298 < 0) và thu nhiệt (ΔrH°298 > 0); tính ΔrH°298 theo nhiệt tạo thành và năng lượng liên kết.",
            contentMarkdown: `### 1. Phản ứng tỏa nhiệt và phản ứng thu nhiệt
- **Phản ứng tỏa nhiệt (Exothermic reaction)**: Giải phóng năng lượng dưới dạng nhiệt ra môi trường xung quanh ($\\Delta_r H^\\circ_{298} < 0$).
  Ví dụ phản ứng đốt cháy methane hoặc nhiệt nhôm giữa Aluminium và Iron(III) oxide:
  $$\\ce{2Al(s) + Fe2O3(s) ->[t^\\circ] Al2O3(s) + 2Fe(s)} \\quad \\Delta_r H^\\circ_{298} = -851,5\\text{ kJ}$$
- **Phản ứng thu nhiệt (Endothermic reaction)**: Hấp thụ năng lượng dưới dạng nhiệt từ môi trường ($\\Delta_r H^\\circ_{298} > 0$).
  Ví dụ nung đá vôi (Calcium carbonate):
  $$\\ce{CaCO3(s) ->[t^\\circ] CaO(s) + CO2(g)} \\quad \\Delta_r H^\\circ_{298} = +178,2\\text{ kJ}$$

### 2. Công thức tính Biến thiên Enthalpy chuẩn
1. **Tính theo Enthalpy tạo thành chuẩn ($\\Delta_f H^\\circ_{298}$)**:
   $$\\Delta_r H^\\circ_{298} = \\sum \\Delta_f H^\\circ_{298}(\\text{sản phẩm}) - \\sum \\Delta_f H^\\circ_{298}(\\text{chất đầu})$$
2. **Tính theo Năng lượng liên kết ($E_b$ — áp dụng cho các chất ở thể khí)**:
   $$\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{chất đầu}) - \\sum E_b(\\text{sản phẩm})$$`,
            keyEquationsJson: JSON.stringify([
              "\\ce{2Al(s) + Fe2O3(s) ->[t^\\circ] Al2O3(s) + 2Fe(s)}",
              "\\ce{CaCO3(s) ->[t^\\circ] CaO(s) + CO2(g)}",
              "\\ce{CH4(g) + 2O2(g) ->[t^\\circ] CO2(g) + 2H2O(l)}",
            ]),
            iupacGlossaryJson: JSON.stringify([
              { old: "Nhôm", iupac: "Aluminium (Al)", pronunciation: "/ˌæljəˈmɪniəm/" },
              { old: "Sắt(III) oxit", iupac: "Iron(III) oxide (Fe2O3)", pronunciation: "/ˈaɪərn θriː ˈɒksaɪd/" },
              { old: "Canxi cacbonat", iupac: "Calcium carbonate (CaCO3)", pronunciation: "/ˈkælsiəm ˈkɑːrbəneɪt/" },
            ]),
            conservationTipsJson: JSON.stringify([
              "Chú ý bẫy Đúng/Sai: Lấy [Tổng ΔfH°(sản phẩm) - Tổng ΔfH°(chất đầu)], NHƯNG với năng lượng liên kết Eb thì phải lấy [Tổng Eb(chất đầu) - Tổng Eb(sản phẩm)].",
              "Đơn chất bền nhất ở điều kiện chuẩn (như O2(g), H2(g), Fe(s), Na(s), C(graphite)) luôn có ΔfH°298 = 0 kJ/mol.",
            ]),
            durationMinutes: 45,
            orderIndex: 1,
          },
        ],
      },
    },
  });

  const topic11Organic = await prisma.topic.create({
    data: {
      code: "CHEM11-CH6-CARBONYL",
      elementSymbol: "Cb",
      atomicNumber: 11,
      atomicMass: "60.05 u",
      title: "Hợp chất Carbonyl (Aldehyde - Ketone) & Carboxylic Acid (Lớp 11)",
      grade: 11,
      textbookSeries: TextbookSeries.CTST,
      colorAccent: "#8B5CF6",
      description:
        "Danh pháp thay thế IUPAC, phản ứng tráng bạc với thuốc thử Tollens, phản ứng tạo iodoform và tính chất của Carboxylic acid.",
      iupacTermsJson: JSON.stringify([
        { symbol: "-CHO", oldName: "Anđehit", iupacName: "Aldehyde (Methanal, Ethanal)" },
        { symbol: ">C=O", oldName: "Xeton", iupacName: "Ketone (Propanone / Acetone)" },
        { symbol: "-COOH", oldName: "Axit cacboxylic", iupacName: "Carboxylic acid (Ethanoic acid / Acetic acid)" },
        { symbol: "Ag", oldName: "Bạc", iupacName: "Silver" },
      ]),
      orderIndex: 2,
      lessons: {
        create: [
          {
            title: "Bài 1: Aldehyde, Ketone và Phản ứng đặc trưng của nhóm Carbonyl",
            slug: "aldehyde-ketone-va-phan-ung-nhom-carbonyl-lop-11",
            summary:
              "Phản ứng oxi hóa Aldehyde bằng thuốc thử Tollens, Cu(OH)2/OH- và phản ứng tạo kết tủa vàng Iodoform (CHI3) của hợp chất chứa nhóm CH3CO-.",
            contentMarkdown: `### 1. Danh pháp IUPAC của Aldehyde và Ketone
- **Aldehyde đơn chức mạch hở**: Tên Hydrocarbon tương ứng (bỏ *e* ở cuối) + **al**.
  + $\\ce{HCHO}$: **Methanal** (Formaldehyde)
  + $\\ce{CH3CHO}$: **Ethanal** (Acetaldehyde)
- **Ketone mạch hở**: Tên Hydrocarbon tương ứng (bỏ *e*) + vị trí nhóm $C=O$ + **one**.
  + $\\ce{CH3COCH3}$: **Propan-2-one** (Propanone / Acetone)

### 2. Phản ứng với thuốc thử Tollens (Phản ứng tráng bạc)
Chỉ các **Aldehyde** (và formic acid / muối, ester của formic acid, glucose, fructose) mới tham gia phản ứng tráng bạc:
$$\\ce{CH3CHO + 2[Ag(NH3)2]OH ->[t^\\circ] CH3COONH4 + 2Ag v + 3NH3 + H2O}$$
Riêng **Methanal ($\\ce{HCHO}$)** tạo tối đa **4 mol Silver ($\\ce{Ag}$)** trên 1 mol $\\ce{HCHO}$:
$$\\ce{HCHO + 4[Ag(NH3)2]OH ->[t^\\circ] (NH4)2CO3 + 4Ag v + 6NH3 + 2H2O}$$

### 3. Phản ứng tạo Iodoform ($\\ce{CHI3}$ kết tủa màu vàng)
Các hợp chất có nhóm **methyl ketone ($\\ce{CH3-C(=O)-}$)** hoặc **ethanal ($\\ce{CH3CHO}$)** phản ứng với $\\ce{I2}$ trong môi trường kiềm $\\ce{NaOH}$ tạo kết tủa vàng $\\ce{CHI3}$:
$$\\ce{CH3COCH3 + 3I2 + 4NaOH -> CH3COONa + CHI3 v + 3NaI + 3H2O}$$`,
            keyEquationsJson: JSON.stringify([
              "\\ce{CH3CHO + 2[Ag(NH3)2]OH ->[t^\\circ] CH3COONH4 + 2Ag v + 3NH3 + H2O}",
              "\\ce{CH3CHO + 2Cu(OH)2 + NaOH ->[t^\\circ] CH3COONa + Cu2O v + 3H2O}",
              "\\ce{CH3COCH3 + 3I2 + 4NaOH -> CH3COONa + CHI3 v + 3NaI + 3H2O}",
            ]),
            iupacGlossaryJson: JSON.stringify([
              { old: "Anđehit fomic", iupac: "Methanal / Formaldehyde (HCHO)", pronunciation: "/ˈmɛθənæl/" },
              { old: "Anđehit axetic", iupac: "Ethanal / Acetaldehyde (CH3CHO)", pronunciation: "/ˈɛθənæl/" },
              { old: "Axeton", iupac: "Propanone / Acetone (CH3COCH3)", pronunciation: "/ˈproʊpənoʊn/" },
              { old: "Axit axetic", iupac: "Ethanoic acid / Acetic acid (CH3COOH)", pronunciation: "/ˌɛθəˈnoʊɪk ˈæsɪd/" },
            ]),
            conservationTipsJson: JSON.stringify([
              "Bảo toàn mol Silver (Ag): n_Ag = 4 * n_HCHO + 2 * n_RCHO (với R != H).",
              "Trong bài toán chuẩn độ acid-base hoặc phản ứng ester hóa của Carboxylic acid, luôn kiểm tra hiệu suất phản ứng H%.",
            ]),
            durationMinutes: 50,
            orderIndex: 1,
          },
        ],
      },
    },
  });

  const topic12Ester = await prisma.topic.create({
    data: {
      code: "CHEM12-CH1-ESTER",
      elementSymbol: "Es",
      atomicNumber: 12,
      atomicMass: "88.11 u",
      title: "Ester — Lipid. Xà phòng và Chất giặt rửa (Lớp 12)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#00F5D4",
      description:
        "Trọng tâm thi Tốt nghiệp THPT 2025: Danh pháp IUPAC của Ester, phản ứng thủy phân trong môi trường acid/kiềm (xà phòng hóa), chất béo (Triglyceride) và bài toán vận dụng thực tiễn.",
      iupacTermsJson: JSON.stringify([
        { symbol: "-COO-", oldName: "Este", iupacName: "Ester (Ethyl ethanoate / Ethyl acetate)" },
        { symbol: "(RCOO)3C3H5", oldName: "Chất béo / Triglixerit", iupacName: "Triglyceride / Triacylglycerol" },
        { symbol: "C3H5(OH)3", oldName: "Glixerol", iupacName: "Glycerol (Propane-1,2,3-triol)" },
        { symbol: "NaOH", oldName: "Natri hiđroxit", iupacName: "Sodium hydroxide" },
      ]),
      orderIndex: 3,
      lessons: {
        create: [
          {
            title: "Bài 1: Ester — Danh pháp IUPAC, Phản ứng Thủy phân & Phương pháp Bảo toàn",
            slug: "ester-danh-phap-iupac-va-phan-ung-thuy-phan-lop-12",
            summary:
              "Nắm vững danh pháp IUPAC của Ester, đặc điểm phản ứng thủy phân một chiều trong dung dịch Sodium hydroxide (NaOH) và các trường hợp Ester đặc biệt (vinyl, phenyl).",
            contentMarkdown: `### 1. Khái niệm và Danh pháp IUPAC của Ester
Khi thay nhóm $-\\ce{OH}$ ở nhóm carboxyl của carboxylic acid bằng nhóm $-\\ce{OR'}$ thì được **Ester**.
- Công thức chung của Ester no, đơn chức, mạch hở: $\\ce{C_nH_{2n}O2}$ ($n \\ge 2$).
- **Quy tắc gọi tên IUPAC**: **[Tên gốc hydrocarbon $R'$]** + **[Tên gốc acid $RCOO^-$ (đuôi *ate*)]**.
  + $\\ce{HCOOCH3}$: **Methyl methanoate** (Methyl formate)
  + $\\ce{CH3COOC2H5}$: **Ethyl ethanoate** (Ethyl acetate)
  + $\\ce{CH2=CHCOOCH3}$: **Methyl propenoate** (Methyl acrylate)
  + $\\ce{CH3COOCH=CH2}$: **Vinyl ethanoate** (Vinyl acetate)
  + $\\ce{CH3COOC6H5}$: **Phenyl ethanoate** (Phenyl acetate)

### 2. Phản ứng Thủy phân Ester
1. **Thủy phân trong môi trường Acid (Phản ứng thuận nghịch)**:
   $$\\ce{CH3COOC2H5 + H2O <=>[H2SO4, t^\\circ] CH3COOH + C2H5OH}$$
2. **Thủy phân trong môi trường Kiềm — Phản ứng Xà phòng hóa (Một chiều)**:
   $$\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}$$
3. **Hai trường hợp Ester đặc biệt hay gặp trong câu hỏi Đúng/Sai**:
   - **Ester của Vinyl** (sinh ra Aldehyde):
     $$\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}$$
   - **Ester của Phenol** (tác dụng với $\\ce{NaOH}$ theo tỉ lệ mol $1:2$, sinh ra 2 muối và nước):
     $$\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}$$`,
            keyEquationsJson: JSON.stringify([
              "\\ce{CH3COOC2H5 + H2O <=>[H2SO4, t^\\circ] CH3COOH + C2H5OH}",
              "\\ce{CH3COOC2H5 + NaOH ->[t^\\circ] CH3COONa + C2H5OH}",
              "\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}",
              "\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}",
              "\\ce{(C17H35COO)3C3H5 + 3NaOH ->[t^\\circ] 3C17H35COONa + C3H5(OH)3}",
            ]),
            iupacGlossaryJson: JSON.stringify([
              { old: "Etyl axetat", iupac: "Ethyl ethanoate / Ethyl acetate", pronunciation: "/ˈɛθəl ˈɛθənoʊeɪt/" },
              { old: "Metyl fomat", iupac: "Methyl methanoate / Methyl formate", pronunciation: "/ˈmɛθəl ˈmɛθənoʊeɪt/" },
              { old: "Tristearin", iupac: "Glyceryl tristearate", pronunciation: "/ˈɡlɪsərɪl traɪˈstɪəreɪt/" },
              { old: "Natri hiđroxit", iupac: "Sodium hydroxide (NaOH)", pronunciation: "/ˈsoʊdiəm haɪˈdrɒksaɪd/" },
            ]),
            conservationTipsJson: JSON.stringify([
              "Bảo toàn khối lượng trong xà phòng hóa Triglyceride: m_chất_béo + m_NaOH = m_muối(xà phòng) + m_glycerol (với n_NaOH = 3 * n_glycerol).",
              "Kiểm tra tỉ lệ n_NaOH / n_Ester: Nếu 1 < T < 2 với hỗn hợp 2 ester đơn chức => Chắc chắn có 1 ester của phenol!",
            ]),
            durationMinutes: 50,
            orderIndex: 1,
          },
        ],
      },
    },
  });

  const topic12Metal = await prisma.topic.create({
    data: {
      code: "CHEM12-CH6-METAL",
      elementSymbol: "Fe",
      atomicNumber: 26,
      atomicMass: "55.85 u",
      title: "Đại cương Kim loại, Thế điện cực chuẩn & Hợp chất Iron - Copper (Lớp 12)",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      colorAccent: "#FF2A85",
      description:
        "Thế điện cực chuẩn E°(M^n+/M), Pin điện hóa Galvani, Điện phân, Ăn mòn kim loại và chuỗi phản ứng oxi hóa - khử của Iron (Fe), Copper (Cu), Chromium (Cr).",
      iupacTermsJson: JSON.stringify([
        { symbol: "Fe", oldName: "Sắt", iupacName: "Iron" },
        { symbol: "Cu", oldName: "Đồng", iupacName: "Copper" },
        { symbol: "Na", oldName: "Natri", iupacName: "Sodium" },
        { symbol: "K", oldName: "Kali", iupacName: "Potassium" },
        { symbol: "Al", oldName: "Nhôm", iupacName: "Aluminium" },
      ]),
      orderIndex: 4,
      lessons: {
        create: [
          {
            title: "Bài 1: Thế điện cực chuẩn, Pin Galvani và Định luật Bảo toàn Electron với Iron & Copper",
            slug: "the-dien-cuc-chuan-pin-galvani-va-bao-toan-electron-lop-12",
            summary:
              "Tính sức điện động chuẩn E°pin = E°cathode - E°anode, quy tắc alpha và giải nhanh bài toán hỗn hợp Iron - Copper tác dụng với HNO3/H2SO4 đặc.",
            contentMarkdown: `### 1. Cặp Oxi hóa - Khử và Thế điện cực chuẩn ($E^\\circ_{\\text{oxh/kh}}$)
- Giá trị $E^\\circ_{\\ce{M^{n+}/M}}$ càng nhỏ thì dạng khử $\\ce{M}$ có tính khử càng mạnh, dạng oxi hóa $\\ce{M^{n+}}$ có tính oxi hóa càng yếu.
- **Sức điện động chuẩn của Pin Galvani**:
  $$E^\\circ_{\\text{pin}} = E^\\circ_{\\text{cathode (+)}} - E^\\circ_{\\text{anode (-)}}$$
  Ví dụ pin $\\ce{Zn - Cu}$ có $E^\\circ_{\\ce{Zn^{2+}/Zn}} = -0,762\\text{ V}$ và $E^\\circ_{\\ce{Cu^{2+}/Cu}} = +0,340\\text{ V}$:
  $$E^\\circ_{\\text{pin Zn-Cu}} = 0,340 - (-0,762) = 1,102\\text{ V}$$

### 2. Phản ứng của Iron ($\\ce{Fe}$) và Oxides của Iron với $\\ce{HNO3}$
Phương trình đặc trưng của **Iron(II,III) oxide ($\\ce{Fe3O4}$)** với $\\ce{HNO3}$ loãng:
$$\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$$
Hoặc khi cho $\\ce{Fe3O4}$ tác dụng với $\\ce{HNO3}$ tạo sản phẩm khử $\\ce{NO}$ theo tỉ lệ tối giản câu dẫn:
$$\\ce{Fe3O4 + 10HNO3(đặc) -> 3Fe(NO3)3 + NO2 ^ + 5H2O}$$
Chú ý khi **Iron ($\\ce{Fe}$)** dư hoặc **Copper ($\\ce{Cu}$)** tác dụng với muối $\\ce{Fe^{3+}}$:
$$\\ce{Cu + 2Fe(NO3)3 -> Cu(NO3)2 + 2Fe(NO3)2}$$`,
            keyEquationsJson: JSON.stringify([
              "\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}",
              "\\ce{Fe3O4 + 10HNO3 -> 3Fe(NO3)3 + NO2 ^ + 5H2O}",
              "\\ce{Cu + 2Fe^{3+} -> Cu^{2+} + 2Fe^{2+}}",
              "\\ce{Fe^{2+} + Ag+ -> Fe^{3+} + Ag v}",
            ]),
            iupacGlossaryJson: JSON.stringify([
              { old: "Sắt", iupac: "Iron (Fe)", pronunciation: "/ˈaɪərn/" },
              { old: "Đồng", iupac: "Copper (Cu)", pronunciation: "/ˈkɒpər/" },
              { old: "Kẽm", iupac: "Zinc (Zn)", pronunciation: "/zɪŋk/" },
              { old: "Axit nitric", iupac: "Nitric acid (HNO3)", pronunciation: "/ˈnaɪtrɪk ˈæsɪd/" },
            ]),
            conservationTipsJson: JSON.stringify([
              "Quy đổi hỗn hợp (Fe, FeO, Fe3O4, Fe2O3) thành 2 nguyên tố: Fe (x mol) và O (y mol). Áp dụng Bảo toàn electron: 3*n_Fe = 2*n_O + 3*n_NO (khi tạo muối Fe3+).",
              "Bảo toàn nguyên tố Nitrogen (N): n_HNO3(phản ứng) = 4*n_NO + 2*n_NO2 + 10*n_N2O + 12*n_N2 + 10*n_NH4NO3 + 2*n_O(trong oxide).",
            ]),
            durationMinutes: 50,
            orderIndex: 1,
          },
        ],
      },
    },
  });

  // ==========================================================================
  // 3. KHỞI TẠO ĐỀ THI TỐT NGHIỆP THPT CHUẨN 2025 (28 CÂU: 18 P1 + 4 P2 + 6 P3)
  // ==========================================================================
  const exam2025 = await prisma.exam.create({
    data: {
      code: "THPT2025-HOA-001",
      title: "Đề Thi Thử Tốt Nghiệp THPT 2025 — Môn Hóa Học (Đề Chuẩn Minh Họa Bộ GD&ĐT - Số 01)",
      description:
        "Cấu trúc chuẩn 2025 gồm 3 phần (50 phút): Phần I (18 câu trắc nghiệm 4 lựa chọn - 4.5đ), Phần II (4 câu Đúng/Sai chùm 4 mệnh đề chấm lũy tiến - 4.0đ), Phần III (6 câu trả lời ngắn điền số - 1.5đ). Áp dụng 100% danh pháp IUPAC mới.",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      durationMinutes: 50,
      totalScore: 10.0,
      isPublished: true,
      isAiGenerated: false,
      createdById: teacherUser.id,
    },
  });

  // Danh sách 18 câu Phần I (MULTIPLE_CHOICE - 0.25đ/câu)
  const part1Questions = [
    {
      orderIndex: 1,
      topicId: topic12Ester.id,
      cognitiveLevel: "NHAN_BIET",
      stem: "Theo danh pháp thay thế IUPAC, ester có công thức cấu tạo $\\ce{CH3COOC2H5}$ có tên gọi là gì?",
      options: {
        A: "Ethyl ethanoate",
        B: "Methyl propanoate",
        C: "Ethyl methanoate",
        D: "Propyl ethanoate",
      },
      correctOption: "A",
      explanation:
        "Ester $\\ce{CH3COOC2H5}$ được tạo bởi gốc ethyl ($-\\ce{C2H5}$) và gốc acid của ethanoic acid ($\\ce{CH3COO-}$) nên có tên IUPAC là **Ethyl ethanoate** (hay ethyl acetate).",
      conservationMethod: "Phân tích cấu tạo gốc Hydrocarbon R' và gốc Carboxylate RCOO-.",
      commonMisconception: "Học sinh hay nhầm thứ tự đọc gốc acid trước gốc alcohol hoặc đếm thiếu nguyên tử C ở gốc ethanoate.",
    },
    {
      orderIndex: 2,
      topicId: topic12Metal.id,
      cognitiveLevel: "NHAN_BIET",
      stem: "Kim loại nào sau đây có tên gọi theo danh pháp IUPAC là **Sodium** và khi đốt nóng cho ngọn lửa màu vàng tươi đặc trưng?",
      options: {
        A: "K (Potassium)",
        B: "Na (Sodium)",
        C: "Cu (Copper)",
        D: "Fe (Iron)",
      },
      correctOption: "B",
      explanation: "Nguyên tố $\\ce{Na}$ có tên chuẩn IUPAC là **Sodium**; hợp chất hoặc đơn chất $\\ce{Na}$ khi đốt trên ngọn lửa đèn khí không màu sẽ cho ngọn lửa màu vàng tươi.",
      conservationMethod: "Nhận diện danh pháp IUPAC kim loại kiềm nhóm IA.",
      commonMisconception: "Nhầm kí hiệu Na (Natrium) với K (Kalium - Potassium cho ngọn lửa màu tím).",
    },
    {
      orderIndex: 3,
      topicId: topic12Ester.id,
      cognitiveLevel: "NHAN_BIET",
      stem: "Thủy phân hoàn toàn triglyceride (chất béo) trong dung dịch $\\ce{NaOH}$ đun nóng luôn thu được muối của acid béo (xà phòng) và hợp chất nào sau đây?",
      options: {
        A: "Ethanol ($\\ce{C2H5OH}$)",
        B: "Ethylene glycol ($\\ce{C2H4(OH)2}$)",
        C: "Glycerol ($\\ce{C3H5(OH)3}$)",
        D: "Methanol ($\\ce{CH3OH}$)",
      },
      correctOption: "C",
      explanation:
        "Phương trình tổng quát: $\\ce{(RCOO)3C3H5 + 3NaOH ->[t^\\circ] 3RCOONa + C3H5(OH)3}$ (Glycerol hay Propane-1,2,3-triol).",
      conservationMethod: "Bảo toàn gốc Glycerol C3H5-.",
      commonMisconception: "Nhầm chất béo là ester của ethylene glycol thay vì glycerol.",
    },
    {
      orderIndex: 4,
      topicId: topic10Atom.id,
      cognitiveLevel: "NHAN_BIET",
      stem: "Cho phương trình nhiệt hóa học của phản ứng nhiệt nhôm: $\\ce{2Al(s) + Fe2O3(s) ->[t^\\circ] Al2O3(s) + 2Fe(s)}$ có $\\Delta_r H^\\circ_{298} = -851,5\\text{ kJ}$. Phát biểu nào sau đây đúng?",
      options: {
        A: "Phản ứng trên là phản ứng thu nhiệt mạnh.",
        B: "Phản ứng trên là phản ứng tỏa nhiệt mạnh.",
        C: "Phản ứng không có sự trao đổi năng lượng với môi trường.",
        D: "Tổng enthalpy tạo thành của sản phẩm lớn hơn của chất đầu.",
      },
      correctOption: "B",
      explanation: "Vì $\\Delta_r H^\\circ_{298} = -851,5\\text{ kJ} < 0$ nên đây là phản ứng **tỏa nhiệt** rất mạnh, được ứng dụng để hàn đường ray tàu hỏa.",
      conservationMethod: "Dấu của biến thiên Enthalpy chuẩn ΔrH°298.",
      commonMisconception: "Thấy cần đun nóng (mồi lửa ban đầu) nên tưởng nhầm là phản ứng thu nhiệt.",
    },
    {
      orderIndex: 5,
      topicId: topic11Organic.id,
      cognitiveLevel: "NHAN_BIET",
      stem: "Hợp chất nào sau đây phản ứng với thuốc thử Tollens (dung dịch $\\ce{[Ag(NH3)2]OH}$) đun nóng tạo kết tủa bạc ($\\ce{Ag}$) sáng bóng trên thành ống nghiệm?",
      options: {
        A: "Propanone ($\\ce{CH3COCH3}$)",
        B: "Ethanal ($\\ce{CH3CHO}$)",
        C: "Ethanoic acid ($\\ce{CH3COOH}$)",
        D: "Ethanol ($\\ce{C2H5OH}$)",
      },
      correctOption: "B",
      explanation:
        "Chỉ aldehyde như **Ethanal ($\\ce{CH3CHO}$)** mới có nhóm chức $-\\ce{CHO}$ bị oxi hóa bởi thuốc thử Tollens tạo kết tủa Silver ($\\ce{Ag}$): $\\ce{CH3CHO + 2[Ag(NH3)2]OH ->[t^\\circ] CH3COONH4 + 2Ag v + 3NH3 + H2O}$.",
      conservationMethod: "Nhận biết nhóm chức -CHO.",
      commonMisconception: "Nhầm Ketone (Propanone) cũng có nhóm C=O nên tham gia phản ứng tráng bạc.",
    },
    {
      orderIndex: 6,
      topicId: topic12Metal.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Trong dung dịch nước, ion kim loại nào sau đây có màu xanh lam đặc trưng của muối **Copper(II) sulfate**?",
      options: {
        A: "$\\ce{Na+ (aq)}$",
        B: "$\\ce{Cu^{2+} (aq)}$",
        C: "$\\ce{Zn^{2+} (aq)}$",
        D: "$\\ce{Al^{3+} (aq)}$",
      },
      correctOption: "B",
      explanation: "Ion $\\ce{Cu^{2+}(aq)}$ (dạng phức aqua $\\ce{[Cu(H2O)6]^{2+}}$) có màu xanh lam đặc trưng.",
      conservationMethod: "Màu sắc đặc trưng của phức chất aqua kim loại chuyển tiếp dãy thứ nhất.",
      commonMisconception: "Nhầm muối CuSO4 khan (màu trắng) với dung dịch CuSO4 hoặc CuSO4.5H2O (màu xanh).",
    },
    {
      orderIndex: 7,
      topicId: topic12Ester.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Thủy phân hoàn toàn ester $\\ce{CH3COOCH=CH2}$ (Vinyl ethanoate) trong dung dịch $\\ce{NaOH}$ vừa đủ, đun nóng, thu được sản phẩm gồm:",
      options: {
        A: "$\\ce{CH3COONa}$ và $\\ce{CH2=CHOH}$",
        B: "$\\ce{CH3COONa}$ và $\\ce{CH3CHO}$",
        C: "$\\ce{CH3COOH}$ và $\\ce{CH3CHO}$",
        D: "$\\ce{CH3COONa}$ và $\\ce{C2H5OH}$",
      },
      correctOption: "B",
      explanation:
        "Alcohol $\\ce{CH2=CH-OH}$ (ethenol) không bền, lập tức chuyển vị thành **Ethanal ($\\ce{CH3CHO}$)**: $\\ce{CH3COOCH=CH2 + NaOH ->[t^\\circ] CH3COONa + CH3CHO}$.",
      conservationMethod: "Quy tắc bền Erlenmeyer của alcohol không no có nhóm -OH gắn vào C=C.",
      commonMisconception: "Chọn đáp án A vì quên mất alcohol vinylic không bền.",
    },
    {
      orderIndex: 8,
      topicId: topic12Metal.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Cho các cặp oxi hóa - khử cùng thế điện cực chuẩn: $E^\\circ_{\\ce{Fe^{2+}/Fe}} = -0,44\\text{ V}$; $E^\\circ_{\\ce{Cu^{2+}/Cu}} = +0,34\\text{ V}$; $E^\\circ_{\\ce{Fe^{3+}/Fe^{2+}}} = +0,77\\text{ V}$; $E^\\circ_{\\ce{Ag+/Ag}} = +0,80\\text{ V}$. Kim loại Copper ($\\ce{Cu}$) khử được ion nào sau đây trong dung dịch?",
      options: {
        A: "Chỉ $\\ce{Fe^{2+}}$",
        B: "Cả $\\ce{Fe^{3+}}$ và $\\ce{Ag+}$",
        C: "Chỉ $\\ce{Ag+}$",
        D: "Cả $\\ce{Fe^{2+}}$ và $\\ce{Fe^{3+}}$",
      },
      correctOption: "B",
      explanation:
        "Theo quy tắc $\\alpha$, vì $E^\\circ_{\\ce{Cu^{2+}/Cu}} = +0,34\\text{ V}$ nhỏ hơn cả $E^\\circ_{\\ce{Fe^{3+}/Fe^{2+}}} (+0,77\\text{ V})$ và $E^\\circ_{\\ce{Ag+/Ag}} (+0,80\\text{ V})$ nên $\\ce{Cu}$ khử được cả $\\ce{Fe^{3+}}$ (xuống $\\ce{Fe^{2+}}$) và $\\ce{Ag+}$ (xuống $\\ce{Ag}$).",
      conservationMethod: "Quy tắc Alpha (α) dựa trên thế điện cực chuẩn E°.",
      commonMisconception: "Quên cặp Fe3+/Fe2+ có E° = +0.77V > +0.34V nên bỏ sót phản ứng Cu + 2Fe3+ -> Cu2+ + 2Fe2+.",
    },
    {
      orderIndex: 9,
      topicId: topic11Organic.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Nhỏ vài giọt dung dịch **Phenolphthalein** vào ống nghiệm đựng dung dịch $\\ce{NaOH}$ $0,1\\text{ M}$ thì dung dịch chuyển sang màu gì?",
      options: {
        A: "Màu xanh đồng sunfat",
        B: "Màu hồng cánh sen",
        C: "Màu vàng da cam",
        D: "Không đổi màu (trong suốt)",
      },
      correctOption: "B",
      explanation: "Dung dịch $\\ce{NaOH}$ $0,1\\text{ M}$ có $\\text{pH} = 13 > 8,3$ (môi trường kiềm mạnh), làm chất chỉ thị Phenolphthalein chuyển sang **màu hồng** đặc trưng.",
      conservationMethod: "Khoảng đổi màu của chỉ thị pH trong chuẩn độ acid-base.",
      commonMisconception: "Nhầm màu của Phenolphthalein với màu của giấy quỳ tím trong kiềm (màu xanh).",
    },
    {
      orderIndex: 10,
      topicId: topic12Metal.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Tổng hệ số cân bằng (các số nguyên, tối giản) của tất cả các chất trong phương trình phản ứng $\\ce{Fe3O4 + HNO3 -> Fe(NO3)3 + NO ^ + H2O}$ là bao nhiêu?",
      options: {
        A: "20",
        B: "55",
        C: "38",
        D: "45",
      },
      correctOption: "B",
      explanation:
        "Bảo toàn electron: $3\\ce{Fe3O4} \\to 9\\ce{Fe^{+3}} + 3\\text{e}$ và $\\ce{N^{+5}} + 3\\text{e} \\to \\ce{N^{+2}}$. Phương trình cân bằng tối giản: $\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$. Tổng hệ số = $3 + 28 + 9 + 1 + 14 = 55$.",
      conservationMethod: "Bảo toàn electron & Bảo toàn nguyên tố Nitrogen (N).",
      commonMisconception: "Viết nhầm sản phẩm khử NO2 (tỉ lệ 1:10:3:1:5, tổng 20) thay vì NO.",
    },
    {
      orderIndex: 11,
      topicId: topic12Ester.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Số đồng phân cấu tạo là **ester** ứng với công thức phân tử $\\ce{C4H8O2}$ là:",
      options: {
        A: "2",
        B: "3",
        C: "4",
        D: "5",
      },
      correctOption: "C",
      explanation:
        "Có $2^{4-2} = 4$ đồng phân ester của $\\ce{C4H8O2}$ gồm: $\\ce{HCOOCH2CH2CH3}$ (propyl methanoate), $\\ce{HCOOCH(CH3)2}$ (isopropyl methanoate), $\\ce{CH3COOC2H5}$ (ethyl ethanoate), và $\\ce{C2H5COOCH3}$ (methyl propanoate).",
      conservationMethod: "Công thức đếm nhanh đồng phân ester no đơn chức mạch hở: 2^(n-2) (với 2 <= n <= 4).",
      commonMisconception: "Bỏ sót đồng phân mạch nhánh isopropyl methanoate HCOOCH(CH3)2.",
    },
    {
      orderIndex: 12,
      topicId: topic12Metal.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Trong quá trình ăn mòn điện hóa hợp kim $\\ce{Fe - Cu}$ ngoài không khí ẩm, tại cực âm (Anode) xảy ra quá trình nào?",
      options: {
        A: "Sự khử ion $\\ce{Fe^{2+}}$",
        B: "Sự oxi hóa kim loại Iron ($\\ce{Fe -> Fe^{2+} + 2e}$)",
        C: "Sự oxi hóa kim loại Copper ($\\ce{Cu -> Cu^{2+} + 2e}$)",
        D: "Sự khử phân tử $\\ce{O2}$ hòa tan",
      },
      correctOption: "B",
      explanation:
        "Kim loại có tính khử mạnh hơn là **Iron ($\\ce{Fe}$)** đóng vai trò cực âm (**Anode**) và bị ăn mòn (bị oxi hóa): $\\ce{Fe -> Fe^{2+} + 2e}$.",
      conservationMethod: "Nguyên tắc Anode oxi hóa - Cathode khử trong Pin điện hóa.",
      commonMisconception: "Nhầm cực âm của pin điện hóa với cực âm của bình điện phân.",
    },
    {
      orderIndex: 13,
      topicId: topic11Organic.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "Hợp chất nào sau đây khi tác dụng với $\\ce{I2}$ trong dung dịch $\\ce{NaOH}$ đun nóng tạo ra kết tủa màu vàng **Iodoform ($\\ce{CHI3}$)**?",
      options: {
        A: "Methanal ($\\ce{HCHO}$)",
        B: "Propanone ($\\ce{CH3COCH3}$)",
        C: "Pentan-3-one ($\\ce{C2H5COC2H5}$)",
        D: "Methanol ($\\ce{CH3OH}$)",
      },
      correctOption: "B",
      explanation:
        "**Propanone ($\\ce{CH3COCH3}$)** có nhóm methyl ketone ($\\ce{CH3-CO-}$) nên tham gia phản ứng iodoform tạo kết tủa vàng $\\ce{CHI3}$.",
      conservationMethod: "Điều kiện phản ứng Iodoform: hợp chất chứa nhóm CH3-C(=O)- hoặc CH3-CH(OH)-.",
      commonMisconception: "Tưởng mọi ketone đều tạo kết tủa CHI3 mà không kiểm tra nhóm CH3- cạnh C=O.",
    },
    {
      orderIndex: 14,
      topicId: topic12Ester.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "Xà phòng hóa hoàn toàn $17,6\\text{ gam}$ **Ethyl ethanoate** ($\\ce{CH3COOC2H5}$, $M = 88$) bằng dung dịch $\\ce{NaOH}$ vừa đủ. Cô cạn dung dịch sau phản ứng thu được bao nhiêu gam muối khan?",
      options: {
        A: "16,4 gam",
        B: "13,6 gam",
        C: "8,2 gam",
        D: "19,2 gam",
      },
      correctOption: "A",
      explanation:
        "Số mol ester: $n_{\\ce{CH3COOC2H5}} = \\frac{17,6}{88} = 0,2\\text{ mol}$. Bảo toàn gốc ethanoate: $n_{\\ce{CH3COONa}} = 0,2\\text{ mol} \\Rightarrow m_{\\text{muối}} = 0,2 \\times 82 = 16,4\\text{ gam}$.",
      conservationMethod: "Bảo toàn mol gốc acid RCOO-.",
      commonMisconception: "Tính nhầm phân tử khối của CH3COONa là 68 (quên cộng nguyên tử khối Na = 23 thay cho H = 1).",
    },
    {
      orderIndex: 15,
      topicId: topic12Metal.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "Hòa tan hoàn toàn $5,6\\text{ gam}$ bột **Iron ($\\ce{Fe}$)** vào dung dịch $\\ce{HNO3}$ loãng, dư, thu được khí $\\ce{NO}$ là sản phẩm khử duy nhất. Thể tích khí $\\ce{NO}$ thu được ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ bar}$) là:",
      options: {
        A: "2,479 L",
        B: "3,7185 L",
        C: "1,2395 L",
        D: "4,958 L",
      },
      correctOption: "A",
      explanation:
        "Số mol $\\ce{Fe} = \\frac{5,6}{56} = 0,1\\text{ mol}$. Do $\\ce{HNO3}$ dư nên $\\ce{Fe}$ lên $\\ce{Fe^{+3}}$. Bảo toàn electron: $3n_{\\ce{Fe}} = 3n_{\\ce{NO}} \\Rightarrow n_{\\ce{NO}} = 0,1\\text{ mol}$. Ở đkc ($25^\\circ\\text{C}, 1\\text{ bar}$), $V_{\\ce{NO}} = 0,1 \\times 24,79 = 2,479\\text{ L}$.",
      conservationMethod: "Bảo toàn electron & Thể tích mol khí ở điều kiện chuẩn 24,79 L/mol.",
      commonMisconception: "Lấy nhầm hằng số 22,4 L/mol (đktc cũ) thay vì 24,79 L/mol theo chương trình GDPT 2018.",
    },
    {
      orderIndex: 16,
      topicId: topic12Ester.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "Cho $0,1\\text{ mol}$ ester **Phenyl ethanoate** ($\\ce{CH3COOC6H5}$) phản ứng hoàn toàn với dung dịch chứa $0,25\\text{ mol}$ $\\ce{NaOH}$ đun nóng. Cô cạn dung dịch sau phản ứng thu được bao nhiêu gam chất rắn khan?",
      options: {
        A: "19,8 gam",
        B: "21,8 gam",
        C: "10,2 gam",
        D: "23,8 gam",
      },
      correctOption: "B",
      explanation:
        "Phương trình: $\\ce{CH3COOC6H5 + 2NaOH ->[t^\\circ] CH3COONa + C6H5ONa + H2O}$. Ta có $n_{\\text{ester}} = 0,1\\text{ mol}$ phản ứng với $0,2\\text{ mol}$ $\\ce{NaOH}$, sinh ra $0,1\\text{ mol}$ $\\ce{H2O}$. Áp dụng **Bảo toàn khối lượng**: $m_{\\text{rắn}} = m_{\\text{ester}} + m_{\\ce{NaOH ban đầu}} - m_{\\ce{H2O}} = 0,1 \\times 136 + 0,25 \\times 40 - 0,1 \\times 18 = 21,8\\text{ gam}$.",
      conservationMethod: "Bảo toàn khối lượng cho ester của phenol.",
      commonMisconception: "Quên mất ester của phenol tác dụng với NaOH theo tỉ lệ 1:2 và sinh ra H2O chứ không sinh ra alcohol.",
    },
    {
      orderIndex: 17,
      topicId: topic10Atom.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "Cho biết năng lượng liên kết ($E_b$) ở điều kiện chuẩn: $E_{\\ce{H-H}} = 436\\text{ kJ/mol}$, $E_{\\ce{Cl-Cl}} = 243\\text{ kJ/mol}$, $E_{\\ce{H-Cl}} = 432\\text{ kJ/mol}$. Biến thiên enthalpy chuẩn ($\\Delta_r H^\\circ_{298}$) của phản ứng $\\ce{H2(g) + Cl2(g) -> 2HCl(g)}$ là:",
      options: {
        A: "-185 kJ",
        B: "+185 kJ",
        C: "-247 kJ",
        D: "+247 kJ",
      },
      correctOption: "A",
      explanation:
        "Áp dụng công thức năng lượng liên kết: $\\Delta_r H^\\circ_{298} = \\sum E_b(\\text{chất đầu}) - \\sum E_b(\\text{sản phẩm}) = (436 + 243) - 2 \\times 432 = 679 - 864 = -185\\text{ kJ}$.",
      conservationMethod: "Bảo toàn năng lượng liên kết hóa học.",
      commonMisconception: "Lấy tổng Eb(sản phẩm) trừ tổng Eb(chất đầu) dẫn đến sai dấu thành +185 kJ.",
    },
    {
      orderIndex: 18,
      topicId: topic12Metal.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "Ngâm một thanh **Zinc ($\\ce{Zn}$, $M = 65$)** dư vào $100\\text{ mL}$ dung dịch $\\ce{CuSO4}$ $1,0\\text{ M}$. Sau khi phản ứng xảy ra hoàn toàn, khối lượng thanh kim loại thay đổi như thế nào (giả sử toàn bộ $\\ce{Cu}$ sinh ra bám hết vào thanh $\\ce{Zn}$)?",
      options: {
        A: "Giảm 0,1 gam",
        B: "Tăng 0,1 gam",
        C: "Giảm 6,5 gam",
        D: "Tăng 6,4 gam",
      },
      correctOption: "A",
      explanation:
        "Phương trình: $\\ce{Zn + CuSO4 -> ZnSO4 + Cu v}$. Số mol $\\ce{CuSO4} = 0,1\\text{ mol}$. Dùng phương pháp **Tăng giảm khối lượng**: Cứ $1\\text{ mol}$ $\\ce{Zn}$ ($65\\text{ g}$) tan ra thì có $1\\text{ mol}$ $\\ce{Cu}$ ($64\\text{ g}$) bám vào $\\Rightarrow$ khối lượng thanh kim loại **giảm**: $\\Delta m = 0,1 \\times (65 - 64) = 0,1\\text{ gam}$.",
      conservationMethod: "Phương pháp Tăng giảm khối lượng kim loại.",
      commonMisconception: "Nhầm M_Cu = 64 lớn hơn M_Zn = 65 nên kết luận khối lượng thanh tăng.",
    },
  ];

  for (const q of part1Questions) {
    await prisma.question.create({
      data: {
        examId: exam2025.id,
        topicId: q.topicId,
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
  }

  // Danh sách 4 câu Phần II (TRUE_FALSE_GROUP - Chấm lũy tiến: 0.1đ / 0.25đ / 0.5đ / 1.0đ)
  const part2Questions = [
    {
      orderIndex: 19,
      topicId: topic12Ester.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "**Câu 1 (Phần II - Đúng/Sai):** Tiến hành thí nghiệm điều chế **Ethyl ethanoate** ($\\ce{CH3COOC2H5}$) trong phòng thí nghiệm bằng cách đun nóng hỗn hợp gồm Ethanol ($\\ce{C2H5OH}$), Ethanoic acid ($\\ce{CH3COOH}$) và vài giọt dung dịch $\\ce{H2SO4}$ đặc. Sau đó làm lạnh và thêm dung dịch $\\ce{NaCl}$ bão hòa vào ống nghiệm thu sản phẩm.",
      statements: [
        {
          key: "a",
          text: "Phản ứng ester hóa giữa ethanoic acid và ethanol là phản ứng thuận nghịch: $\\ce{CH3COOH + C2H5OH <=>[H2SO4 đặc, t^\\circ] CH3COOC2H5 + H2O}$.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG. Phản ứng ester hóa trong môi trường acid luôn là phản ứng thuận nghịch.",
        },
        {
          key: "b",
          text: "Dung dịch $\\ce{H2SO4}$ đặc vừa đóng vai trò chất xúc tác, vừa có tác dụng hút nước để chuyển dịch cân bằng theo chiều tạo thành ester.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG theo nguyên lý chuyển dịch cân bằng Le Chatelier.",
        },
        {
          key: "c",
          text: "Có thể thay dung dịch $\\ce{H2SO4}$ đặc bằng dung dịch $\\ce{H2SO4}$ loãng hoặc dung dịch $\\ce{HNO3}$ đặc thì hiệu suất thu được ester vẫn không đổi.",
          isTrue: false,
          trapExplanation: "BẪY SAI: H2SO4 loãng có nhiều nước làm cân bằng dịch chuyển nghịch, còn HNO3 đặc gây oxi hóa alcohol và dễ bay hơi.",
        },
        {
          key: "d",
          text: "Sau khi thêm dung dịch $\\ce{NaCl}$ bão hòa, hỗn hợp tách thành 2 lớp, trong đó lớp chất lỏng mùi thơm của Ethyl ethanoate nằm ở phía dưới đáy ống nghiệm.",
          isTrue: false,
          trapExplanation: "BẪY SAI: Ethyl ethanoate có khối lượng riêng D ≈ 0,90 g/cm³ nhẹ hơn nước và dung dịch NaCl bão hòa nên phải nổi lên lớp TRÊN.",
        },
      ],
      explanation:
        "Trong thí nghiệm điều chế Ethyl ethanoate, $\\ce{H2SO4}$ đặc làm xúc tác và hút nước; thêm $\\ce{NaCl}$ bão hòa để làm tăng khối lượng riêng của lớp nước và giảm độ tan của ester, giúp lớp ester nhẹ hơn nổi rõ lên phía trên.",
      conservationMethod: "Nguyên lý chuyển dịch cân bằng Le Chatelier & Tách chiết chất hữu cơ.",
      commonMisconception: "Học sinh hay nhầm lớp ester nằm ở dưới đáy ống nghiệm.",
    },
    {
      orderIndex: 20,
      topicId: topic12Metal.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 2 (Phần II - Đúng/Sai):** Thiết lập một pin điện hóa Galvani $\\ce{Zn - Cu}$ ở điều kiện chuẩn ($25^\\circ\\text{C}, 1\\text{ M}$) gồm thanh kẽm (**Zinc**) nhúng trong dung dịch $\\ce{ZnSO4}$ $1\\text{ M}$ và thanh đồng (**Copper**) nhúng trong dung dịch $\\ce{CuSO4}$ $1\\text{ M}$, nối với nhau qua cầu muối. Biết $E^\\circ_{\\ce{Zn^{2+}/Zn}} = -0,762\\text{ V}$ và $E^\\circ_{\\ce{Cu^{2+}/Cu}} = +0,340\\text{ V}$.",
      statements: [
        {
          key: "a",
          text: "Thanh Zinc ($\\ce{Zn}$) đóng vai trò là cực âm (Anode), tại đó xảy ra quá trình oxi hóa $\\ce{Zn -> Zn^{2+} + 2e}$.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG. Vì E°(Zn2+/Zn) < E°(Cu2+/Cu) nên Zn là Anode (-).",
        },
        {
          key: "b",
          text: "Dòng electron ở mạch ngoài di chuyển từ thanh Copper ($\\ce{Cu}$) sang thanh Zinc ($\\ce{Zn}$).",
          isTrue: false,
          trapExplanation: "BẪY SAI: Dòng electron luôn di chuyển từ cực âm Anode (Zn) sang cực dương Cathode (Cu)!",
        },
        {
          key: "c",
          text: "Sức điện động chuẩn của pin Galvani $\\ce{Zn - Cu}$ có giá trị bằng $1,102\\text{ V}$.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG: E°pin = E°cathode - E°anode = 0,340 - (-0,762) = 1,102 V.",
        },
        {
          key: "d",
          text: "Trong quá trình pin hoạt động, khối lượng thanh $\\ce{Zn}$ giảm dần còn màu xanh lam của dung dịch $\\ce{CuSO4}$ nhạt dần.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG: Zn tan ra còn ion Cu2+ (màu xanh lam) bị khử thành Cu bám vào cực dương.",
        },
      ],
      explanation:
        "Pin Galvani $\\ce{Zn-Cu}$: Anode ($-$) là $\\ce{Zn}$, Cathode ($+$) là $\\ce{Cu}$. Electron chạy từ $\\ce{Zn}$ sang $\\ce{Cu}$. $E^\\circ_{\\text{pin}} = 0,340 - (-0,762) = 1,102\\text{ V}$.",
      conservationMethod: "Bảo toàn điện tích qua cầu muối & Thế điện cực chuẩn.",
      commonMisconception: "Nhầm chiều dòng điện quy ước (từ + sang -) với chiều chuyển động của hạt electron (từ - sang +).",
    },
    {
      orderIndex: 21,
      topicId: topic11Organic.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "**Câu 3 (Phần II - Đúng/Sai):** Cho hai hợp chất hữu cơ đơn chức mạch hở: chất $X$ là **Ethanal** ($\\ce{CH3CHO}$) và chất $Y$ là **Propanone** ($\\ce{CH3COCH3}$).",
      statements: [
        {
          key: "a",
          text: "Cả $X$ và $Y$ đều thuộc loại hợp chất carbonyl (chứa nhóm chức $\\ce{>C=O}$ trong phân tử).",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG. Aldehyde và Ketone đều là hợp chất carbonyl.",
        },
        {
          key: "b",
          text: "Có thể phân biệt $X$ và $Y$ bằng thuốc thử Tollens vì chỉ có $X$ tạo kết tủa bạc ($\\ce{Ag}$).",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG. Ethanal tráng bạc còn Propanone không phản ứng.",
        },
        {
          key: "c",
          text: "Khi cho $X$ hoặc $Y$ tác dụng với $\\ce{I2}$ trong dung dịch $\\ce{NaOH}$ đun nóng, cả hai chất đều tạo kết tủa màu vàng $\\ce{CHI3}$.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG (Bẫy nâng cao): Cả CH3CHO và CH3COCH3 đều có cấu trúc CH3-C(=O)- nên đều tạo kết tủa vàng CHI3!",
        },
        {
          key: "d",
          text: "Khử hoàn toàn chất $Y$ (Propanone) bằng $\\ce{NaBH4}$ hoặc $\\ce{LiAlH4}$ thu được alcohol bậc một là Propan-1-ol.",
          isTrue: false,
          trapExplanation: "BẪY SAI: Khử Ketone luôn thu được alcohol bậc HAI (Propan-2-ol: CH3-CH(OH)-CH3).",
        },
      ],
      explanation:
        "Ethanal ($\\ce{CH3CHO}$) và Propanone ($\\ce{CH3COCH3}$) đều có nhóm $\\ce{CH3CO-}$ nên cùng tạo kết tủa vàng $\\ce{CHI3}$. Khử ketone tạo alcohol bậc 2 (Propan-2-ol).",
      conservationMethod: "Bậc của Alcohol tạo thành khi khử hợp chất Carbonyl.",
      commonMisconception: "Nghĩ rằng chỉ có Ketone mới tham gia phản ứng Iodoform mà quên mất Ethanal (CH3CHO) cũng có nhóm CH3-C=O.",
    },
    {
      orderIndex: 22,
      topicId: topic12Metal.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 4 (Phần II - Đúng/Sai):** Cho hỗn hợp rắn $X$ gồm $\\ce{Fe3O4}$ và $\\ce{Cu}$ (tỉ lệ mol $1:1$) vào dung dịch $\\ce{HCl}$ loãng, dư, khuấy đều đến khi các phản ứng xảy ra hoàn toàn thu được dung dịch $Y$.",
      statements: [
        {
          key: "a",
          text: "Khi hòa tan $\\ce{Fe3O4}$ vào dung dịch $\\ce{HCl}$, phản ứng xảy ra là: $\\ce{Fe3O4 + 8HCl -> 2FeCl3 + FeCl2 + 4H2O}$.",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG. Fe3O4 là oxide hỗn tạp FeO.Fe2O3.",
        },
        {
          key: "b",
          text: "Sau khi phản ứng kết thúc, vẫn còn một phần kim loại Copper ($\\ce{Cu}$) không tan lắng dưới đáy cốc.",
          isTrue: false,
          trapExplanation: "BẪY SAI: 1 mol Fe3O4 sinh ra 2 mol Fe3+, vừa đủ hòa tan hết 1 mol Cu theo phương trình Cu + 2Fe3+ -> Cu2+ + 2Fe2+!",
        },
        {
          key: "c",
          text: "Các muối có mặt trong dung dịch $Y$ sau phản ứng gồm $\\ce{FeCl2}$ và $\\ce{CuCl2}$ (không còn $\\ce{FeCl3}$).",
          isTrue: true,
          trapExplanation: "Mệnh đề ĐÚNG. Toàn bộ Fe3+ đã bị Cu khử hết về Fe2+.",
        },
        {
          key: "d",
          text: "Nếu cho dung dịch $\\ce{AgNO3}$ dư vào dung dịch $Y$ thì kết tủa thu được chỉ gồm một chất duy nhất là $\\ce{AgCl}$.",
          isTrue: false,
          trapExplanation: "BẪY SAI: Trong Y có Fe2+ và H+ dư, khi thêm AgNO3 dư sẽ xảy ra phản ứng Fe2+ + Ag+ -> Fe3+ + Ag v (kết tủa gồm cả AgCl và Ag)!",
        },
      ],
      explanation:
        "Với $1\\text{ mol}$ $\\ce{Fe3O4}$ và $1\\text{ mol}$ $\\ce{Cu}$: $\\ce{Fe3O4 + 8H+ -> 2Fe^{3+} + Fe^{2+} + 4H2O}$, sau đó $\\ce{Cu + 2Fe^{3+} -> Cu^{2+} + 2Fe^{2+}}$. Vậy hỗn hợp tan hoàn toàn tạo $\\ce{FeCl2}$ và $\\ce{CuCl2}$.",
      conservationMethod: "Bảo toàn electron & Phản ứng nối tiếp của muối Iron(III).",
      commonMisconception: "Bỏ quên phản ứng khử Fe2+ + Ag+ -> Fe3+ + Ag khi thêm AgNO3 dư.",
    },
  ];

  for (const q of part2Questions) {
    await prisma.question.create({
      data: {
        examId: exam2025.id,
        topicId: q.topicId,
        type: QuestionType.TRUE_FALSE_GROUP,
        partNumber: 2,
        orderIndex: q.orderIndex,
        cognitiveLevel: q.cognitiveLevel,
        stem: q.stem,
        statementsJson: JSON.stringify(q.statements),
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
        commonMisconception: q.commonMisconception,
      },
    });
  }

  // Danh sách 6 câu Phần III (SHORT_ANSWER - 0.25đ/câu, hỗ trợ dung sai dấu chấm/phẩy)
  const part3Questions = [
    {
      orderIndex: 23,
      topicId: topic12Ester.id,
      cognitiveLevel: "THONG_HIEU",
      stem: "**Câu 1 (Phần III - Trả lời ngắn):** Thủy phân hoàn toàn $11,0\\text{ gam}$ **Ethyl ethanoate** ($\\ce{CH3COOC2H5}$, $M = 88$) trong dung dịch $\\ce{NaOH}$ dư đun nóng, thu được bao nhiêu gam **Sodium ethanoate** ($\\ce{CH3COONa}$, $M = 82$)? *(Kết quả làm tròn đến hàng phần mười)*",
      shortAnswerValue: 10.25,
      shortAnswerTolerance: 0.06, // Chấp nhận 10.2, 10.25, 10.3 (cả dấu chấm và dấu phẩy)
      shortAnswerUnit: "gam",
      explanation:
        "Số mol ester: $n = \\frac{11,0}{88} = 0,125\\text{ mol}$. Bảo toàn gốc ethanoate: $n_{\\ce{CH3COONa}} = 0,125\\text{ mol} \\Rightarrow m = 0,125 \\times 82 = 10,25\\text{ gam}$ (làm tròn phần mười là $10,3$ hoặc $10,25$).",
      conservationMethod: "Bảo toàn mol gốc Carboxylate.",
      commonMisconception: "Nhầm phân tử khối của CH3COONa.",
    },
    {
      orderIndex: 24,
      topicId: topic12Metal.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 2 (Phần III - Trả lời ngắn):** Hòa tan hoàn toàn $11,6\\text{ gam}$ **Iron(II,III) oxide** ($\\ce{Fe3O4}$, $M = 232$) trong dung dịch $\\ce{HNO3}$ loãng dư theo phương trình $\\ce{3Fe3O4 + 28HNO3 -> 9Fe(NO3)3 + NO ^ + 14H2O}$. Tính số mol $\\ce{HNO3}$ đã tham gia phản ứng? *(Làm tròn đến hai chữ số thập phân)*",
      shortAnswerValue: 0.47,
      shortAnswerTolerance: 0.01,
      shortAnswerUnit: "mol",
      explanation:
        "Ta có $n_{\\ce{Fe3O4}} = \\frac{11,6}{232} = 0,05\\text{ mol}$. Theo tỉ lệ phương trình (hoặc Bảo toàn nguyên tố N): $n_{\\ce{HNO3}} = \\frac{28}{3} \\times 0,05 = 0,4667\\text{ mol} \\approx 0,47\\text{ mol}$.",
      conservationMethod: "Bảo toàn electron & Bảo toàn nguyên tố Nitrogen (N).",
      commonMisconception: "Quên tính lượng HNO3 đóng vai trò môi trường tạo muối Fe(NO3)3.",
    },
    {
      orderIndex: 25,
      topicId: topic12Ester.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 3 (Phần III - Trả lời ngắn):** Đun nóng $44,5\\text{ gam}$ chất béo **Tristearin** ($\\ce{(C17H35COO)3C3H5}$, $M = 890$) với dung dịch $\\ce{NaOH}$ vừa đủ. Tính khối lượng **Glycerol** ($\\ce{C3H5(OH)3}$, $M = 92$) thu được sau phản ứng (theo đơn vị gam)?",
      shortAnswerValue: 4.6,
      shortAnswerTolerance: 0.05,
      shortAnswerUnit: "gam",
      explanation:
        "Số mol Tristearin: $n = \\frac{44,5}{890} = 0,05\\text{ mol}$. Bảo toàn gốc Glycerol: $n_{\\ce{C3H5(OH)3}} = 0,05\\text{ mol} \\Rightarrow m_{\\text{glycerol}} = 0,05 \\times 92 = 4,6\\text{ gam}$.",
      conservationMethod: "Bảo toàn mol gốc Glycerol.",
      commonMisconception: "Nhân 3 vào số mol Glycerol (nhầm với số mol muối Sodium stearate).",
    },
    {
      orderIndex: 26,
      topicId: topic11Organic.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 4 (Phần III - Trả lời ngắn):** Cho $6,6\\text{ gam}$ **Ethanal** ($\\ce{CH3CHO}$, $M = 44$) phản ứng hoàn toàn với lượng dư thuốc thử Tollens đun nóng. Tính khối lượng kết tủa **Silver** ($\\ce{Ag}$, $M = 108$) thu được (theo đơn vị gam)?",
      shortAnswerValue: 32.4,
      shortAnswerTolerance: 0.05,
      shortAnswerUnit: "gam",
      explanation:
        "Số mol $\\ce{CH3CHO} = \\frac{6,6}{44} = 0,15\\text{ mol}$. Phương trình tráng bạc tạo $2\\text{ mol}$ $\\ce{Ag}$ trên $1\\text{ mol}$ $\\ce{CH3CHO} \\Rightarrow n_{\\ce{Ag}} = 2 \\times 0,15 = 0,3\\text{ mol} \\Rightarrow m_{\\ce{Ag}} = 0,3 \\times 108 = 32,4\\text{ gam}$.",
      conservationMethod: "Bảo toàn electron trong phản ứng tráng bạc (1 -CHO -> 2 Ag).",
      commonMisconception: "Nhầm tỉ lệ 1 mol CH3CHO tạo 4 mol Ag (chỉ đúng với HCHO).",
    },
    {
      orderIndex: 27,
      topicId: topic12Metal.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 5 (Phần III - Trả lời ngắn):** Để khử hoàn toàn $16,0\\text{ gam}$ hỗn hợp các oxide gồm $\\ce{FeO}$, $\\ce{Fe3O4}$, $\\ce{Fe2O3}$ và $\\ce{CuO}$ ở nhiệt độ cao cần vừa đủ $0,22\\text{ mol}$ khí $\\ce{CO}$. Tính khối lượng chất rắn (kim loại $\\ce{Fe}$ và $\\ce{Cu}$) thu được sau phản ứng (theo đơn vị gam)?",
      shortAnswerValue: 12.5,
      shortAnswerTolerance: 0.05,
      shortAnswerUnit: "gam",
      explanation:
        "Bản chất phản ứng khử oxide bằng $\\ce{CO}$ là: $\\ce{CO + O(trong oxide) ->[t^\\circ] CO2}$. Ta có $n_{\\ce{O(trong oxide)}} = n_{\\ce{CO}} = 0,22\\text{ mol}$. Áp dụng **Bảo toàn nguyên tố Oxygen & Bảo toàn khối lượng**: $m_{\\text{kim loại}} = m_{\\text{oxide}} - m_{\\ce{O}} = 16,0 - 0,22 \\times 16 = 16,0 - 3,52 = 12,48\\text{ gam} \\approx 12,5\\text{ gam}$.",
      conservationMethod: "Bảo toàn nguyên tố Oxygen (n_O = n_CO) & Bảo toàn khối lượng.",
      commonMisconception: "Cố gắng lập hệ phương trình cho 4 oxide thay vì dùng phương pháp Bảo toàn nguyên tố O.",
    },
    {
      orderIndex: 28,
      topicId: topic10Atom.id,
      cognitiveLevel: "VAN_DUNG",
      stem: "**Câu 6 (Phần III - Trả lời ngắn):** Biết nhiệt tạo thành chuẩn của các chất: $\\Delta_f H^\\circ_{298}(\\ce{CO2(g)}) = -393,5\\text{ kJ/mol}$; $\\Delta_f H^\\circ_{298}(\\ce{H2O(l)}) = -285,8\\text{ kJ/mol}$; $\\Delta_f H^\\circ_{298}(\\ce{CH4(g)}) = -74,6\\text{ kJ/mol}$. Khi đốt cháy hoàn toàn $1,0\\text{ mol}$ khí Methane ($\\ce{CH4}$) theo phản ứng $\\ce{CH4(g) + 2O2(g) ->[t^\\circ] CO2(g) + 2H2O(l)}$ thì lượng nhiệt tỏa ra là bao nhiêu $\\text{kJ}$? *(Điền giá trị độ lớn dương, làm tròn đến phần nguyên)*",
      shortAnswerValue: 891,
      shortAnswerTolerance: 1.0, // Chấp nhận 890.5 -> 891
      shortAnswerUnit: "kJ",
      explanation:
        "Ta có $\\Delta_r H^\\circ_{298} = [(-393,5) + 2 \\times (-285,8)] - [-74,6 + 0] = -965,1 + 74,6 = -890,5\\text{ kJ}$. Vậy lượng nhiệt tỏa ra là $890,5\\text{ kJ} \\approx 891\\text{ kJ}$.",
      conservationMethod: "Định luật Hess — Tính biến thiên Enthalpy theo nhiệt tạo thành chuẩn.",
      commonMisconception: "Quên nhân hệ số 2 vào ΔfH°298 của H2O(l).",
    },
  ];

  for (const q of part3Questions) {
    await prisma.question.create({
      data: {
        examId: exam2025.id,
        topicId: q.topicId,
        type: QuestionType.SHORT_ANSWER,
        partNumber: 3,
        orderIndex: q.orderIndex,
        cognitiveLevel: q.cognitiveLevel,
        stem: q.stem,
        shortAnswerValue: q.shortAnswerValue,
        shortAnswerTolerance: q.shortAnswerTolerance,
        shortAnswerUnit: q.shortAnswerUnit,
        explanation: q.explanation,
        conservationMethod: q.conservationMethod,
        commonMisconception: q.commonMisconception,
      },
    });
  }

  // Khởi tạo thêm chuyên đề GDPT 2018 và Đề thi số 02
  await seedTopics(prisma);
  const exam2 = await seedExam2(prisma, teacherUser.id);

  // Tạo thêm học sinh để danh sách lớp và bảng xếp hạng phong phú, thực tế
  const student12BUser = await prisma.user.create({
    data: {
      email: "thaovy12a1.chemverse@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "Nguyễn Thảo Vy (Lớp 12A1 - Chuyên Hóa)",
      role: Role.STUDENT,
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      isEmailVerified: true,
      isLocked: false,
    },
  });

  const student12CUser = await prisma.user.create({
    data: {
      email: "giahuy12a1.chemverse@gmail.com",
      passwordHash: defaultPasswordHash,
      fullName: "Trần Gia Huy (Lớp 12A1 - Chuyên Hóa)",
      role: Role.STUDENT,
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      isEmailVerified: true,
      isLocked: false,
    },
  });

  // ==========================================================================
  // 4. KHỞI TẠO EMAIL GIẢ LẬP IN-APP MẪU & BÀI NỘP MẪU (EXAM SUBMISSION)
  // ==========================================================================
  await prisma.simulatedEmail.createMany({
    data: [
      {
        userId: student12User.id,
        toEmail: "hocsinh12.chemverse@gmail.com",
        subject: "[ChemVerse VN] Mã OTP Xác Thực Tài Khoản (684219)",
        category: "REGISTER_OTP",
        otpCodeDisplay: "684219",
        htmlContent: `
          <div style="font-family:'Be Vietnam Pro',Inter,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;">
            <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;padding:24px;">
              <h2 style="color:#0F172A;margin-top:0;font-size:18px;">ChemVerse VN — Xác thực đăng ký tài khoản</h2>
              <p style="color:#475569;font-size:14px;">Xin chào <strong style="color:#0F172A;">Lê Minh Khôi</strong>,</p>
              <p style="color:#475569;font-size:14px;">Mã OTP 6 chữ số để kích hoạt tài khoản học tập Hóa học THPT của bạn là:</p>
              <div style="font-family:'JetBrains Mono',monospace;font-size:28px;font-weight:800;letter-spacing:8px;color:#2563EB;background-color:#F8FAFC;border:2px solid #2563EB;padding:14px 24px;border-radius:12px;display:inline-block;">684219</div>
              <p style="font-size:12px;color:#64748B;margin-top:16px;">Mã có hiệu lực trong 5 phút. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>
            </div>
          </div>
        `,
        isRead: true,
      },
      {
        userId: student12User.id,
        toEmail: "hocsinh12.chemverse@gmail.com",
        subject: "[CẢNH BÁO BẢO MẬT] Tài khoản vừa đăng nhập trên thiết bị mới",
        category: "SECURITY_NEW_DEVICE_ALERT",
        htmlContent: `
          <div style="font-family:'Be Vietnam Pro',Inter,sans-serif;background-color:#F8FAFC;color:#0F172A;padding:24px;">
            <div style="background-color:#FFFFFF;border:1px solid #E2E8F0;border-top:4px solid #E11D48;border-radius:16px;padding:24px;">
              <h2 style="color:#E11D48;margin-top:0;font-size:18px;">Cảnh báo đăng nhập thiết bị mới (Single-Device Lock)</h2>
              <p style="color:#475569;font-size:14px;">Tài khoản <strong style="color:#0F172A;">hocsinh12.chemverse@gmail.com</strong> vừa được đăng nhập từ một thiết bị mới:</p>
              <ul style="background-color:#F8FAFC;border:1px solid #E2E8F0;border-left:4px solid #E11D48;padding:16px 32px;border-radius:10px;color:#475569;font-size:13px;">
                <li><strong style="color:#0F172A;">Thiết bị mới:</strong> Windows Desktop - Edge 134</li>
                <li><strong style="color:#0F172A;">Hệ điều hành:</strong> Windows 11 Pro</li>
                <li><strong style="color:#0F172A;">Địa chỉ IP:</strong> 127.0.0.1</li>
                <li><strong style="color:#0F172A;">Phiên bị ngắt:</strong> iPhone 15 Pro - Mobile Safari (iOS 18.2)</li>
              </ul>
              <p style="color:#475569;font-size:13px;">Theo chính sách <strong style="color:#0F172A;">Single-Device Active Session Lock</strong> của ChemVerse VN, phiên làm việc trên thiết bị cũ đã bị khóa tức thời.</p>
            </div>
          </div>
        `,
        deviceMetaJson: JSON.stringify({
          newDevice: "Windows Desktop - Edge 134",
          revokedDevice: "iPhone 15 Pro - Mobile Safari",
          ip: "127.0.0.1",
        }),
        isRead: false,
      },
    ],
  });

  await prisma.examSubmission.create({
    data: {
      examId: exam2025.id,
      userId: student12User.id,
      answersJson: JSON.stringify({
        part1: { "1": "A", "2": "B", "3": "C", "4": "B", "5": "B", "6": "B", "7": "B", "8": "B", "9": "B", "10": "B", "11": "C", "12": "B", "13": "B", "14": "A", "15": "A", "16": "B", "17": "A", "18": "A" },
        part2: {
          "19": { a: true, b: true, c: false, d: false },
          "20": { a: true, b: false, c: true, d: true },
          "21": { a: true, b: true, c: true, d: false },
          "22": { a: true, b: false, c: true, d: true }, // Sai ý d -> Đúng 3 ý = 0.5đ
        },
        part3: { "23": "10,25", "24": "0,47", "25": "4.6", "26": "32,4", "27": "12,5", "28": "891" },
      }),
      part1Score: 4.5,
      part2Score: 3.5, // 3 câu 1.0đ + 1 câu đúng 3 ý (0.5đ) = 3.5đ
      part3Score: 1.5,
      totalScore: 9.5,
      correctCountPart1: 18,
      correctStatementsPart2: 15,
      correctCountPart3: 6,
      timeSpentSeconds: 2420,
      misconceptionAnalysis: JSON.stringify({
        strengths: [
          "Nắm rất vững danh pháp IUPAC của Ester, Aldehyde, Ketone và các kim loại chuyển tiếp.",
          "Áp dụng thành thạo Định luật Bảo toàn nguyên tố Oxygen (Câu 27) và Bảo toàn khối lượng (Câu 16).",
        ],
        misconceptions: [
          "Ở Câu 4 Phần II (mệnh đề d): Quên mất phản ứng oxi hóa - khử giữa ion Fe2+ và Ag+ trong môi trường acid tạo thêm kết tủa kim loại Silver (Ag) bên cạnh AgCl.",
        ],
        recommendedTopics: ["CHEM12-CH6-METAL"],
      }),
    },
  });

  // Bài nộp của các học sinh khác trong lớp 12A1 để phục vụ Bảng điểm & Bảng xếp hạng
  await prisma.examSubmission.create({
    data: {
      examId: exam2025.id,
      userId: student12BUser.id,
      answersJson: JSON.stringify({
        part1: { "1": "A", "2": "B", "3": "C", "4": "B", "5": "B", "6": "B", "7": "B", "8": "B", "9": "B", "10": "B", "11": "C", "12": "B", "13": "B", "14": "A", "15": "A", "16": "A", "17": "A", "18": "A" },
        part2: {
          "19": { a: true, b: true, c: false, d: false },
          "20": { a: true, b: false, c: true, d: true },
          "21": { a: true, b: true, c: false, d: false },
          "22": { a: true, b: false, c: true, d: true },
        },
        part3: { "23": "10,25", "24": "0,47", "25": "4.6", "26": "32,4", "27": "12,5", "28": "890" },
      }),
      part1Score: 4.25,
      part2Score: 3.0,
      part3Score: 1.5,
      totalScore: 8.75,
      correctCountPart1: 17,
      correctStatementsPart2: 14,
      correctCountPart3: 6,
      timeSpentSeconds: 2680,
      misconceptionAnalysis: JSON.stringify({
        strengths: ["Kỹ năng giải toán vận dụng Phần III bằng phương pháp bảo toàn rất chính xác."],
        misconceptions: ["Nhầm lẫn ester của phenol ở câu 16 và phản ứng Iodoform của Ethanal ở câu 21c."],
        recommendedTopics: ["CHEM12-CH1-ESTER", "CHEM11-CH6-CARBONYL"],
      }),
    },
  });

  await prisma.examSubmission.create({
    data: {
      examId: exam2.id,
      userId: student12User.id,
      answersJson: JSON.stringify({}),
      part1Score: 4.25,
      part2Score: 3.5,
      part3Score: 1.25,
      totalScore: 9.0,
      correctCountPart1: 17,
      correctStatementsPart2: 15,
      correctCountPart3: 5,
      timeSpentSeconds: 2510,
      misconceptionAnalysis: JSON.stringify({
        strengths: ["Nắm chắc điện phân dung dịch và quy tắc bảo vệ kim loại bằng phương pháp điện hóa."],
        misconceptions: ["Tính thiếu lượng nước tạo thành trong thủy phân peptide với kiềm."],
        recommendedTopics: ["CHEM12-CH6-METAL"],
      }),
    },
  });

  // ==========================================================================
  // 5. KHỞI TẠO HỆ THỐNG LỚP HỌC TRỰC TUYẾN MẪU (2 LỚP HỌC)
  // ==========================================================================
  const classroom12 = await prisma.classroom.create({
    data: {
      name: "Hóa 12A1 - Luyện thi THPT 2025",
      classCode: "CHEM12",
      grade: 12,
      textbookSeries: TextbookSeries.KNTT,
      description:
        "Lớp mũi nhọn luyện thi Tốt nghiệp THPT 2025 môn Hóa học theo cấu trúc 3 phần Bộ GD&ĐT. Trọng tâm: Ester - Lipid, Kim loại chuyển tiếp và 4 Định luật Bảo toàn.",
      teacherId: teacherUser.id,
      isActive: true,
    },
  });

  const classroom11 = await prisma.classroom.create({
    data: {
      name: "Hóa 11B2 - Chuyên đề Hữu cơ & Carbonyl",
      classCode: "CHEM11",
      grade: 11,
      textbookSeries: TextbookSeries.CTST,
      description:
        "Lớp học tăng cường Hóa học Hữu cơ lớp 11 (Chân trời sáng tạo): Hydrocarbon, Dẫn xuất Halogen, Alcohol - Phenol, Aldehyde - Ketone và Carboxylic acid.",
      teacherId: teacherUser.id,
      isActive: true,
    },
  });

  // Thành viên trong Lớp 12A1 (CHEM12)
  await prisma.classroomMember.createMany({
    data: [
      {
        classroomId: classroom12.id,
        studentId: student12User.id,
        status: ClassroomMemberStatus.APPROVED,
        joinedAt: new Date(Date.now() - 86400 * 1000 * 14),
      },
      {
        classroomId: classroom12.id,
        studentId: student12BUser.id,
        status: ClassroomMemberStatus.APPROVED,
        joinedAt: new Date(Date.now() - 86400 * 1000 * 12),
      },
      {
        classroomId: classroom12.id,
        studentId: student12CUser.id,
        status: ClassroomMemberStatus.PENDING,
        joinedAt: new Date(Date.now() - 3600 * 1000 * 6),
      },
    ],
  });

  // Thành viên trong Lớp 11B2 (CHEM11)
  await prisma.classroomMember.createMany({
    data: [
      {
        classroomId: classroom11.id,
        studentId: student11User.id,
        status: ClassroomMemberStatus.APPROVED,
        joinedAt: new Date(Date.now() - 86400 * 1000 * 10),
      },
      {
        classroomId: classroom11.id,
        studentId: student12User.id,
        status: ClassroomMemberStatus.APPROVED,
        joinedAt: new Date(Date.now() - 86400 * 1000 * 8),
      },
      {
        classroomId: classroom11.id,
        studentId: student10User.id,
        status: ClassroomMemberStatus.PENDING,
        joinedAt: new Date(Date.now() - 3600 * 1000 * 3),
      },
    ],
  });

  // Bài kiểm tra đã giao cho 2 lớp (ClassroomAssignment)
  await prisma.classroomAssignment.createMany({
    data: [
      {
        classroomId: classroom12.id,
        examId: exam2025.id,
        title: "Bài Kiểm Tra Định Kỳ Số 01 — Tổng Ôn Ester, Kim Loại & Bảo Toàn Electron",
        instructions:
          "Các em hoàn thành đủ 28 câu trong 50 phút. Chú ý kiểm tra kỹ các mệnh đề Đúng/Sai ở Phần II (chấm điểm lũy tiến) và điền đúng định dạng số ở Phần III.",
        startTime: new Date(Date.now() - 86400 * 1000 * 7),
        dueDate: new Date(Date.now() + 86400 * 1000 * 7),
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
      },
      {
        classroomId: classroom12.id,
        examId: exam2.id,
        title: "Bài Kiểm Tra Chuyên Đề Số 02 — Điện Hóa Học, Polymer & Amine - Amino Acid",
        instructions:
          "Đề rèn luyện kỹ năng giải nhanh bằng Định luật Faraday và Bảo toàn khối lượng. Khuyến khích làm bài nghiêm túc trước hạn nộp.",
        startTime: new Date(Date.now() - 86400 * 1000 * 2),
        dueDate: new Date(Date.now() + 86400 * 1000 * 10),
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
      },
      {
        classroomId: classroom11.id,
        examId: exam2025.id,
        title: "Đề Khảo Sát Năng Lực Hóa Hữu Cơ & Nhiệt Hóa Học Chuẩn THPT 2025",
        instructions:
          "Các em lớp 11 tập trung làm kỹ các câu thuộc chuyên đề Enthalpy, Hợp chất Carbonyl (Aldehyde - Ketone) và Ester cơ bản.",
        startTime: new Date(Date.now() - 86400 * 1000 * 5),
        dueDate: new Date(Date.now() + 86400 * 1000 * 14),
        allowLateSubmission: true,
        showAnswerAfterSubmit: true,
      },
    ],
  });

  // Bảng tin / Thông báo lớp học (ClassroomAnnouncement)
  await prisma.classroomAnnouncement.createMany({
    data: [
      {
        classroomId: classroom12.id,
        authorId: teacherUser.id,
        content:
          "Chào các em lớp Hóa 12A1! Cô đã giao Đề Thi Thử Tốt Nghiệp THPT 2025 Số 01 và Số 02 lên lớp. Các em lưu ý ôn kỹ phần Danh pháp IUPAC của Ester (Ethyl ethanoate, Vinyl ethanoate, Phenyl ethanoate) và quy tắc Alpha trong Pin điện hóa Galvani trước khi làm bài nhé.",
        attachmentUrl: "/tools/chem-reference",
      },
      {
        classroomId: classroom12.id,
        authorId: teacherUser.id,
        content:
          "Tài liệu tóm tắt 4 Định luật Bảo toàn (Bảo toàn khối lượng, Bảo toàn nguyên tố, Bảo toàn điện tích, Bảo toàn electron) và bảng tra cứu Thế điện cực chuẩn đã được cập nhật. Các em có thể sử dụng Phòng Thí Nghiệm Ảo để quan sát trực tiếp màu kết tủa trước buổi học chiều thứ Sáu.",
        attachmentUrl: "/student/virtual-lab",
      },
      {
        classroomId: classroom11.id,
        authorId: teacherUser.id,
        content:
          "Thông báo lớp Hóa 11B2: Tuần này chúng ta trọng tâm vào phản ứng tráng bạc (Thuốc thử Tollens) và phản ứng tạo kết tủa vàng Iodoform (CHI3) của hợp chất chứa nhóm CH3CO-. Các em hoàn thành bài khảo sát đúng hạn nhé!",
        attachmentUrl: "/student/reaction-chains",
      },
    ],
  });

  console.log("✅ [ChemVerse VN] Hoàn tất khởi tạo dữ liệu mẫu!");
  console.log("   - Tài khoản Học sinh : hocsinh12.chemverse@gmail.com | Mật khẩu: ChemVerse@2025");
  console.log("   - Tài khoản Giáo viên: gv.hoahoc.thpt@gmail.com      | Mật khẩu: ChemVerse@2025");
  console.log("   - Tài khoản Admin    : admin.chemverse@gmail.com     | Mật khẩu: ChemVerse@2025");
  console.log("   - Mã lớp học mẫu     : CHEM12 (Lớp 12A1) & CHEM11 (Lớp 11B2)");
}

main()
  .catch((e) => {
    console.error("❌ Lỗi khi seed dữ liệu:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
