import { isValidStandardEmail, normalizeGmail } from "./auth-shared";

/**
 * CHEMVERSE VN — ENGINE NHẬP DANH SÁCH HỌC SINH HÀNG LOẠT QUA CSV (40–200 HS/LỚP)
 * Tương thích 100% với cả Browser Client, Next.js Edge và Node.js Server (WebCrypto).
 * Hỗ trợ UTF-8 BOM, dấu phân cách `,` hoặc `;` (Excel tiếng Việt), trường có dấu ngoặc kép,
 * khử trùng lặp email và sinh mật khẩu tạm thời an toàn mật mã học.
 */

export const MAX_CSV_IMPORT_ROWS = 200;

// Bỏ các ký tự dễ nhìn nhầm trên giấy in (0, O, 1, l, I) để học sinh nhập lần đầu chính xác
const READABLE_ALPHANUMERIC = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

const FULL_NAME_HEADER_ALIASES = new Set([
  "fullname",
  "full_name",
  "ho_ten",
  "hoten",
  "ho_va_ten",
  "hovaten",
  "ten",
  "ten_hoc_sinh",
  "ho_ten_hoc_sinh",
  "name",
  "student_name",
]);

const EMAIL_HEADER_ALIASES = new Set([
  "email",
  "gmail",
  "dia_chi_email",
  "dia_chi_gmail",
  "thu_dien_tu",
  "student_email",
  "tai_khoan_gmail",
  "e_mail",
]);

const PASSWORD_HEADER_ALIASES = new Set([
  "password",
  "mat_khau",
  "matkhau",
  "pass",
  "pwd",
  "temp_password",
  "mat_khau_tam",
]);

const SCHOOL_HEADER_ALIASES = new Set([
  "school",
  "truong",
  "truong_thpt",
  "truong_hoc",
  "don_vi",
]);

const PHONE_HEADER_ALIASES = new Set([
  "phonenumber",
  "phone_number",
  "phone",
  "sdt",
  "so_dien_thoai",
  "dien_thoai",
  "mobile",
]);

export interface ParsedStudentCsvRow {
  rowNumber: number;
  fullName: string;
  email: string;
  password: string;
  isGeneratedPassword: boolean;
  school: string | null;
  phoneNumber: string | null;
}

export interface CsvImportRowIssue {
  rowNumber: number;
  email: string;
  fullName: string;
  reason: string;
}

export interface ImportedCredentialRow {
  fullName: string;
  email: string;
  tempPassword: string;
  school?: string | null;
}

export interface ParseStudentRosterResult {
  ok: boolean;
  fatalError?: string;
  delimiter: "," | ";";
  totalDataRows: number;
  rows: ParsedStudentCsvRow[];
  duplicates: CsvImportRowIssue[];
  errors: CsvImportRowIssue[];
}

/**
 * Sinh mật khẩu tạm thời dễ đọc (VD: `Chem@K8mP4x`) bằng CSPRNG WebCrypto,
 * dùng rejection sampling để tránh modulo bias trên tập ký tự 57 phần tử.
 */
export function generateTempStudentPassword(randomLength = 6): string {
  const safeLen = Math.max(6, Math.min(24, Math.floor(randomLength)));
  const alphabetLen = READABLE_ALPHANUMERIC.length;
  const maxUnbiased = Math.floor(256 / alphabetLen) * alphabetLen; // 228 cho alphabetLen = 57
  const buf = new Uint8Array(safeLen * 2);

  let chars = "";
  while (chars.length < safeLen) {
    globalThis.crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && chars.length < safeLen; i++) {
      const byte = buf[i];
      if (byte < maxUnbiased) {
        chars += READABLE_ALPHANUMERIC[byte % alphabetLen];
      }
    }
  }

  return `Chem@${chars}`;
}

/**
 * Chuẩn hóa tiêu đề cột CSV: bỏ dấu tiếng Việt, chuyển chữ thường, gom ký tự đặc biệt thành `_`.
 */
export function normalizeCsvHeaderKey(rawHeader: string): string {
  return String(rawHeader || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Tự động nhận diện dấu phân cách `,` hoặc `;` trên dòng tiêu đề đầu tiên (bỏ qua phần nằm trong dấu ngoặc kép).
 */
export function detectCsvDelimiter(headerLine: string): "," | ";" {
  let commaCount = 0;
  let semicolonCount = 0;
  let inQuotes = false;

  for (let i = 0; i < headerLine.length; i++) {
    const ch = headerLine[i];
    if (ch === '"') {
      if (inQuotes && headerLine[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes) {
      if (ch === ",") commaCount++;
      else if (ch === ";") semicolonCount++;
    }
  }

  return semicolonCount > commaCount ? ";" : ",";
}

interface RawCsvRecord {
  lineNumber: number;
  cells: string[];
}

/**
 * State-machine phân tích cú pháp CSV chuẩn RFC 4180 (hỗ trợ CRLF/LF, dấu ngoặc kép `""`, dấu phẩy bên trong tên).
 */
function parseRawCsvRecords(cleanText: string, delimiter: "," | ";"): RawCsvRecord[] {
  const records: RawCsvRecord[] = [];
  let currentCells: string[] = [];
  let currentField = "";
  let inQuotes = false;
  let currentLine = 1;
  let recordStartLine = 1;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") {
          currentLine++;
        } else if (ch === "\r") {
          currentLine++;
          if (cleanText[i + 1] === "\n") {
            currentField += "\r\n";
            i++;
            continue;
          }
        }
        currentField += ch;
      }
      continue;
    }

    if (ch === '"' && currentField.trim() === "") {
      currentField = "";
      inQuotes = true;
      continue;
    }

    if (ch === delimiter) {
      currentCells.push(currentField.trim());
      currentField = "";
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && cleanText[i + 1] === "\n") {
        i++;
      }
      currentCells.push(currentField.trim());
      records.push({ lineNumber: recordStartLine, cells: currentCells });
      currentCells = [];
      currentField = "";
      currentLine++;
      recordStartLine = currentLine;
      continue;
    }

    currentField += ch;
  }

  if (currentField.length > 0 || currentCells.length > 0) {
    currentCells.push(currentField.trim());
    records.push({ lineNumber: recordStartLine, cells: currentCells });
  }

  return records.filter((rec) => rec.cells.some((c) => c.length > 0));
}

export function parseStudentRosterCsv(rawCsvText: string): ParseStudentRosterResult {
  const stripped = String(rawCsvText || "").replace(/^\uFEFF/, "");
  const firstNonEmptyLine =
    stripped
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) || "";

  if (!firstNonEmptyLine) {
    return {
      ok: false,
      fatalError: "Nội dung CSV đang trống. Vui lòng tải file CSV hoặc dán danh sách học sinh.",
      delimiter: ",",
      totalDataRows: 0,
      rows: [],
      duplicates: [],
      errors: [],
    };
  }

  const delimiter = detectCsvDelimiter(firstNonEmptyLine);
  const allRecords = parseRawCsvRecords(stripped, delimiter);

  if (allRecords.length === 0) {
    return {
      ok: false,
      fatalError: "Không đọc được dữ liệu từ file CSV.",
      delimiter,
      totalDataRows: 0,
      rows: [],
      duplicates: [],
      errors: [],
    };
  }

  const headerCells = allRecords[0].cells.map(normalizeCsvHeaderKey);
  const fullNameIdx = headerCells.findIndex((h) => FULL_NAME_HEADER_ALIASES.has(h));
  const emailIdx = headerCells.findIndex((h) => EMAIL_HEADER_ALIASES.has(h));
  const passwordIdx = headerCells.findIndex((h) => PASSWORD_HEADER_ALIASES.has(h));
  const schoolIdx = headerCells.findIndex((h) => SCHOOL_HEADER_ALIASES.has(h));
  const phoneIdx = headerCells.findIndex((h) => PHONE_HEADER_ALIASES.has(h));

  if (fullNameIdx === -1 || emailIdx === -1) {
    return {
      ok: false,
      fatalError:
        "Thiếu cột tiêu đề bắt buộc. File CSV cần có ít nhất 2 cột 'fullName' (hoặc 'ho_ten' / 'Họ và tên') và 'email' (hoặc 'gmail').",
      delimiter,
      totalDataRows: 0,
      rows: [],
      duplicates: [],
      errors: [],
    };
  }

  const dataRecords = allRecords.slice(1);
  if (dataRecords.length === 0) {
    return {
      ok: false,
      fatalError: "File CSV chỉ có dòng tiêu đề, chưa có dữ liệu học sinh nào.",
      delimiter,
      totalDataRows: 0,
      rows: [],
      duplicates: [],
      errors: [],
    };
  }

  if (dataRecords.length > MAX_CSV_IMPORT_ROWS) {
    return {
      ok: false,
      fatalError: `Vượt quá giới hạn tối đa ${MAX_CSV_IMPORT_ROWS} học sinh mỗi lần nhập (hiện có ${dataRecords.length} dòng). Vui lòng chia nhỏ file CSV.`,
      delimiter,
      totalDataRows: dataRecords.length,
      rows: [],
      duplicates: [],
      errors: [],
    };
  }

  const rows: ParsedStudentCsvRow[] = [];
  const duplicates: CsvImportRowIssue[] = [];
  const errors: CsvImportRowIssue[] = [];
  const seenEmails = new Set<string>();

  for (const record of dataRecords) {
    const rowNumber = record.lineNumber;
    const rawFullName = (record.cells[fullNameIdx] ?? "").replace(/\s+/g, " ").trim();
    const rawEmail = normalizeGmail(record.cells[emailIdx] ?? "");
    const rawPassword = passwordIdx >= 0 ? (record.cells[passwordIdx] ?? "").trim() : "";
    const rawSchool = schoolIdx >= 0 ? (record.cells[schoolIdx] ?? "").trim() : "";
    const rawPhone = phoneIdx >= 0 ? (record.cells[phoneIdx] ?? "").trim() : "";

    if (rawFullName.length < 2 || rawFullName.length > 120) {
      errors.push({
        rowNumber,
        email: rawEmail,
        fullName: rawFullName,
        reason: "Họ và tên học sinh phải từ 2 đến 120 ký tự.",
      });
      continue;
    }

    if (!isValidStandardEmail(rawEmail)) {
      errors.push({
        rowNumber,
        email: rawEmail,
        fullName: rawFullName,
        reason: "Địa chỉ email không đúng định dạng chuẩn (VD: hocsinh@gmail.com hoặc hocsinh@truong.edu.vn).",
      });
      continue;
    }

    if (seenEmails.has(rawEmail)) {
      duplicates.push({
        rowNumber,
        email: rawEmail,
        fullName: rawFullName,
        reason: "Trùng lặp email với một dòng trước đó trong cùng file CSV.",
      });
      continue;
    }

    if (rawPassword.length > 0 && rawPassword.length < 8) {
      errors.push({
        rowNumber,
        email: rawEmail,
        fullName: rawFullName,
        reason: "Mật khẩu tùy chỉnh phải có tối thiểu 8 ký tự (hoặc để trống để hệ thống tự sinh).",
      });
      continue;
    }

    seenEmails.add(rawEmail);
    const isGeneratedPassword = rawPassword.length === 0;
    const finalPassword = isGeneratedPassword ? generateTempStudentPassword() : rawPassword;

    rows.push({
      rowNumber,
      fullName: rawFullName,
      email: rawEmail,
      password: finalPassword,
      isGeneratedPassword,
      school: rawSchool ? rawSchool.slice(0, 150) : null,
      phoneNumber: rawPhone ? rawPhone.slice(0, 25) : null,
    });
  }

  return {
    ok: true,
    delimiter,
    totalDataRows: dataRecords.length,
    rows,
    duplicates,
    errors,
  };
}

function escapeCsvCell(value: string | null | undefined, sanitizeFormula = false): string {
  let str = value === null || value === undefined ? "" : String(value);
  if (sanitizeFormula && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes(";") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Xuất file CSV mẫu (kèm UTF-8 BOM `\uFEFF` để mở trực tiếp trên Microsoft Excel không lỗi font tiếng Việt).
 */
export function buildSampleRosterCsv(): string {
  const headers = ["fullName", "email", "school", "phoneNumber", "password"];
  const sampleRows = [
    ["Nguyễn Minh Khôi", "khoi.nguyen12a1@gmail.com", "THPT Chuyên Hà Nội - Amsterdam", "0912345678", ""],
    ["Trần Ngọc Bảo Trâm", "tram.tnb@thpt-lequydon.edu.vn", "THPT Lê Quý Đôn", "0987654321", ""],
    ["Lê Hoàng Nam", "nam.lehoang2k8@gmail.com", "THPT Chu Văn An", "", ""],
  ];

  const lines = [
    headers.join(","),
    ...sampleRows.map((row) => row.map((cell) => escapeCsvCell(cell, false)).join(",")),
  ];

  return "\uFEFF" + lines.join("\r\n");
}

/**
 * Xuất file CSV danh sách mật khẩu tạm của các tài khoản học sinh vừa khởi tạo mới (kèm UTF-8 BOM).
 */
export function buildImportedCredentialsCsv(rows: ImportedCredentialRow[]): string {
  const headers = ["STT", "Họ và Tên", "Email Đăng Nhập", "Mật Khẩu Tạm Thời", "Trường Học"];
  const lines = [headers.map((h) => escapeCsvCell(h, false)).join(",")];

  rows.forEach((row, index) => {
    const cells = [
      String(index + 1),
      escapeCsvCell(row.fullName, true),
      escapeCsvCell(row.email, false),
      escapeCsvCell(row.tempPassword, false),
      escapeCsvCell(row.school ?? "", true),
    ];
    lines.push(cells.join(","));
  });

  return "\uFEFF" + lines.join("\r\n");
}
