import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_CSV_IMPORT_ROWS,
  buildImportedCredentialsCsv,
  buildSampleRosterCsv,
  generateTempStudentPassword,
  parseStudentRosterCsv,
} from "../src/lib/csv-student-import";
import {
  getAllowedEmailDomainsLabel,
  isValidGmailAddress,
  isValidStandardEmail,
} from "../src/lib/auth-shared";
import {
  getAllowedEmailDomainsLabel as serverGetAllowedEmailDomainsLabel,
  isValidGmailAddress as serverIsValidGmailAddress,
  isValidStandardEmail as serverIsValidStandardEmail,
  normalizeGmail as serverNormalizeGmail,
} from "../src/lib/auth";
import {
  buildRegisterOtpEmailHtml,
  isSimulatedInboxAllowed,
  redactOtpForSimulatedStorage,
  signSimRegInboxCookie,
  verifySimRegInboxCookie,
} from "../src/lib/mailer";

const mutableEnv = process.env as Record<string, string | undefined>;

function withEnv(overrides: Record<string, string | undefined>, fn: () => void): void {
  const previous: Record<string, string | undefined> = {};
  for (const key of Object.keys(overrides)) {
    previous[key] = mutableEnv[key];
    const nextVal = overrides[key];
    if (nextVal === undefined) {
      delete mutableEnv[key];
    } else {
      mutableEnv[key] = nextVal;
    }
  }
  try {
    fn();
  } finally {
    for (const key of Object.keys(overrides)) {
      if (previous[key] === undefined) {
        delete mutableEnv[key];
      } else {
        mutableEnv[key] = previous[key];
      }
    }
  }
}

describe("CSV Student Roster Bulk Import Engine", () => {
  it("parses UTF-8 BOM, CRLF, flexible Vietnamese headers, and auto-generates passwords", () => {
    const csv =
      "\uFEFFHọ và tên,Gmail,Trường THPT,SĐT,Mật khẩu\r\n" +
      "Nguyễn Minh Khôi,Khoi.Nguyen12A1@gmail.com,THPT Chu Văn An,0912345678,\r\n" +
      "Trần Bảo Trâm,tram.tnb@thpt-chuyen.edu.vn,THPT Chuyên Hà Nội - Amsterdam,0987654321,CustomPass@2026\r\n";

    const result = parseStudentRosterCsv(csv);
    assert.equal(result.ok, true);
    assert.equal(result.delimiter, ",");
    assert.equal(result.totalDataRows, 2);
    assert.equal(result.rows.length, 2);
    assert.equal(result.errors.length, 0);
    assert.equal(result.duplicates.length, 0);

    assert.equal(result.rows[0].fullName, "Nguyễn Minh Khôi");
    assert.equal(result.rows[0].email, "khoi.nguyen12a1@gmail.com");
    assert.equal(result.rows[0].school, "THPT Chu Văn An");
    assert.equal(result.rows[0].phoneNumber, "0912345678");
    assert.equal(result.rows[0].isGeneratedPassword, true);
    assert.match(result.rows[0].password, /^Chem@[A-Za-z0-9]{6}$/);

    assert.equal(result.rows[1].email, "tram.tnb@thpt-chuyen.edu.vn");
    assert.equal(result.rows[1].isGeneratedPassword, false);
    assert.equal(result.rows[1].password, "CustomPass@2026");
  });

  it("auto-detects semicolon (;) delimiter exported by Vietnamese Excel", () => {
    const excelCsv = [
      "\uFEFFho_ten;email;truong;sdt",
      "Lê Hoàng Nam;nam.lh@hanoi.edu.vn;THPT Việt Đức;0901112233",
      "Phạm Thu Hà;ha.pham@gmail.com;THPT Kim Liên;",
    ].join("\r\n");

    const result = parseStudentRosterCsv(excelCsv);
    assert.equal(result.ok, true);
    assert.equal(result.delimiter, ";");
    assert.equal(result.rows.length, 2);
    assert.equal(result.rows[0].fullName, "Lê Hoàng Nam");
    assert.equal(result.rows[0].email, "nam.lh@hanoi.edu.vn");
    assert.equal(result.rows[1].email, "ha.pham@gmail.com");
  });

  it("handles quoted fields containing commas and escaped double quotes", () => {
    const quotedCsv = [
      "fullName,email,school",
      '"Nguyễn Văn An, Lớp Trưởng",an.nv@gmail.com,"THPT ""Chuyên"" Khoa Học Tự Nhiên"',
    ].join("\n");

    const result = parseStudentRosterCsv(quotedCsv);
    assert.equal(result.ok, true);
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0].fullName, "Nguyễn Văn An, Lớp Trưởng");
    assert.equal(result.rows[0].school, 'THPT "Chuyên" Khoa Học Tự Nhiên');
  });

  it("captures invalid emails, short custom passwords, and deduplicates emails within the same CSV", () => {
    const mixedCsv = [
      "fullName,email,password",
      "Học Sinh Hợp Lệ,DupStudent@Gmail.com,",
      "Bản Sao Trùng Email,dupstudent@gmail.com,",
      "Email Sai Định Dạng,not-an-email,",
      "Email Dấu Chấm Đầu,.leadingdot@edu.vn,",
      "Mật Khẩu Ngắn,valid.shortpw@edu.vn,12345",
      "X,too.short.name@gmail.com,",
    ].join("\n");

    const result = parseStudentRosterCsv(mixedCsv);
    assert.equal(result.ok, true);
    assert.equal(result.totalDataRows, 6);
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0].email, "dupstudent@gmail.com");

    assert.equal(result.duplicates.length, 1);
    assert.equal(result.duplicates[0].rowNumber, 3);
    assert.equal(result.duplicates[0].email, "dupstudent@gmail.com");

    assert.equal(result.errors.length, 4);
    assert.deepEqual(
      result.errors.map((e) => e.rowNumber),
      [4, 5, 6, 7]
    );
  });

  it("enforces the 200-row bulk import cap", () => {
    const header = "fullName,email";
    const exactMaxLines = [header];
    for (let i = 1; i <= MAX_CSV_IMPORT_ROWS; i++) {
      exactMaxLines.push(`Học Sinh Số ${i},hocsinh${i}@thpt.edu.vn`);
    }
    const okResult = parseStudentRosterCsv(exactMaxLines.join("\n"));
    assert.equal(okResult.ok, true);
    assert.equal(okResult.rows.length, 200);

    const overMaxLines = [...exactMaxLines, "Học Sinh Thứ 201,hocsinh201@thpt.edu.vn"];
    const failResult = parseStudentRosterCsv(overMaxLines.join("\n"));
    assert.equal(failResult.ok, false);
    assert.ok(failResult.fatalError?.includes("200"));
  });

  it("generates strong readable temporary passwords and safe UTF-8 BOM CSV exports", () => {
    const generated = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const pw = generateTempStudentPassword();
      assert.match(pw, /^Chem@[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789]{6}$/);
      generated.add(pw);
    }
    assert.ok(generated.size > 35);

    const sampleCsv = buildSampleRosterCsv();
    assert.equal(sampleCsv.startsWith("\uFEFF"), true);
    assert.equal(parseStudentRosterCsv(sampleCsv).ok, true);

    const credCsv = buildImportedCredentialsCsv([
      {
        fullName: "=CMD|' /C calc'!A0",
        email: "safe@thpt.edu.vn",
        tempPassword: "Chem@Ab3Def",
        school: "THPT Chu Văn An, Hà Nội",
      },
    ]);
    assert.equal(credCsv.startsWith("\uFEFF"), true);
    assert.ok(credCsv.includes("'=CMD|"));
    assert.ok(credCsv.includes('"THPT Chu Văn An, Hà Nội"'));
  });
});

describe("Configurable School Email Domains (auth-shared)", () => {
  it("stays strictly @gmail.com backward-compatible when ALLOWED_EMAIL_DOMAINS is unset", () => {
    withEnv({ ALLOWED_EMAIL_DOMAINS: undefined }, () => {
      assert.equal(isValidGmailAddress("student.chem12@gmail.com"), true);
      assert.equal(isValidGmailAddress("  Teacher+Lab@GMAIL.COM "), true);
      assert.equal(isValidGmailAddress("student@thpt-chuyen.edu.vn"), false);
      assert.equal(isValidGmailAddress("student@sub.gmail.com"), false);
      assert.equal(isValidGmailAddress(".leading@gmail.com"), false);
      assert.equal(isValidGmailAddress("trailing.@gmail.com"), false);
      assert.equal(isValidGmailAddress("double..dot@gmail.com"), false);
      assert.equal(getAllowedEmailDomainsLabel(), "@gmail.com");
    });
  });

  it("supports comma-separated school domains and .edu.vn suffix matching", () => {
    withEnv({ ALLOWED_EMAIL_DOMAINS: "gmail.com, edu.vn, .schooldomain.org" }, () => {
      assert.equal(isValidGmailAddress("hs1@gmail.com"), true);
      assert.equal(isValidGmailAddress("hs2@thpt-chuyen.edu.vn"), true);
      assert.equal(isValidGmailAddress("hs3@hn.edu.vn"), true);
      assert.equal(isValidGmailAddress("hs4@campus.schooldomain.org"), true);
      assert.equal(isValidGmailAddress("hs5@schooldomain.org"), false);
      assert.equal(isValidGmailAddress("hs6@fakeedu.vn"), false);
      assert.equal(isValidGmailAddress("hs7@outlook.com"), false);
      assert.equal(isValidGmailAddress(".badlocal@thpt-chuyen.edu.vn"), false);
    });
  });

  it("supports wildcard '*' for any valid standard email while rejecting malformed addresses", () => {
    withEnv({ ALLOWED_EMAIL_DOMAINS: "*" }, () => {
      assert.equal(isValidGmailAddress("teacher@harvard.edu"), true);
      assert.equal(isValidGmailAddress("student@outlook.com"), true);
      assert.equal(isValidGmailAddress("bad..local@outlook.com"), false);
      assert.equal(isValidGmailAddress("bad@localhost"), false);
      assert.equal(isValidGmailAddress("bad@-invalid.com"), false);
      assert.equal(isValidStandardEmail("valid.user@school.edu.vn"), true);
      assert.equal(getAllowedEmailDomainsLabel(), "mọi địa chỉ email hợp lệ");
    });
  });

  it("re-exports unified ALLOWED_EMAIL_DOMAINS and standard email validators from server src/lib/auth.ts", () => {
    assert.equal(serverIsValidGmailAddress, isValidGmailAddress);
    assert.equal(serverIsValidStandardEmail, isValidStandardEmail);
    assert.equal(serverGetAllowedEmailDomainsLabel, getAllowedEmailDomainsLabel);
    assert.equal(serverNormalizeGmail("  Tram.TNB@THPT-LeQuyDon.edu.vn "), "tram.tnb@thpt-lequydon.edu.vn");

    withEnv({ ALLOWED_EMAIL_DOMAINS: "gmail.com,edu.vn" }, () => {
      assert.equal(serverIsValidGmailAddress("tram.tnb@thpt-lequydon.edu.vn"), true);
      assert.equal(serverIsValidGmailAddress("intruder@yahoo.com"), false);
    });

    // Even when ALLOWED_EMAIL_DOMAINS is default (@gmail.com), isValidStandardEmail allows CSV-imported school emails to log in / reset password
    withEnv({ ALLOWED_EMAIL_DOMAINS: undefined }, () => {
      assert.equal(serverIsValidGmailAddress("tram.tnb@thpt-lequydon.edu.vn"), false);
      assert.equal(serverIsValidStandardEmail("tram.tnb@thpt-lequydon.edu.vn"), true);
      assert.equal(serverIsValidStandardEmail(".bad@thpt-lequydon.edu.vn"), false);
    });
  });
});

describe("Production Mailer & Simulated Email Inbox Hardening", () => {
  it("blocks simulated inbox in production unless ALLOW_SIMULATED_EMAIL='true'", () => {
    withEnv(
      { NODE_ENV: "production", ALLOW_SIMULATED_EMAIL: undefined, SMTP_PASS: "" },
      () => {
        assert.equal(isSimulatedInboxAllowed(), false);
      }
    );

    withEnv(
      { NODE_ENV: "production", ALLOW_SIMULATED_EMAIL: "false", SMTP_PASS: "" },
      () => {
        assert.equal(isSimulatedInboxAllowed(), false);
      }
    );

    withEnv(
      { NODE_ENV: "production", ALLOW_SIMULATED_EMAIL: "true", SMTP_PASS: "" },
      () => {
        assert.equal(isSimulatedInboxAllowed(), true);
      }
    );

    withEnv(
      { NODE_ENV: "production", ALLOW_SIMULATED_EMAIL: "true", SMTP_PASS: "real-gmail-app-password" },
      () => {
        assert.equal(isSimulatedInboxAllowed(), false);
      }
    );

    withEnv(
      { NODE_ENV: "development", ALLOW_SIMULATED_EMAIL: undefined, SMTP_PASS: "" },
      () => {
        assert.equal(isSimulatedInboxAllowed(), true);
      }
    );
  });

  it("throws in production when JWT_SECRET is missing for SIM_REG HMAC cookie", () => {
    withEnv({ NODE_ENV: "production", JWT_SECRET: undefined }, () => {
      assert.throws(() => signSimRegInboxCookie("student@gmail.com"), /JWT_SECRET/);
      assert.equal(verifySimRegInboxCookie("anything.here"), null);
    });
  });

  it("redacts plaintext OTP in SimulatedEmail storage payload while preserving CSS hex colors", () => {
    const rawHtml = buildRegisterOtpEmailHtml({
      fullName: "Nguyễn Minh Khôi",
      email: "khoi@gmail.com",
      otpCode: "482915",
      expiresInMinutes: 5,
      roleLabel: "Học sinh Khối 12",
    });

    const redacted = redactOtpForSimulatedStorage({
      subject: "[ChemVerse VN] Mã OTP Xác Thực Đăng Ký Gmail (482915)",
      htmlContent: rawHtml,
      otpCodeDisplay: "482915",
      category: "REGISTER_OTP",
    });

    assert.equal(redacted.otpCodeDisplay, null);
    assert.equal(redacted.subject.includes("482915"), false);
    assert.equal(redacted.htmlContent.includes("482915"), false);
    assert.ok(redacted.htmlContent.includes("******"));
    // Hex colors like #475569 must remain intact
    assert.ok(redacted.htmlContent.includes("#475569"));
    assert.ok(redacted.htmlContent.includes("#64748B"));
  });

  it("enforces Vibrant Lab Studio light theme (no legacy #0A0F1D or #00F5D4) in mailer-templates.ts", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const source = fs.readFileSync(
      path.join(process.cwd(), "src/lib/mailer-templates.ts"),
      "utf-8"
    );

    assert.equal(source.includes("#0A0F1D"), false, "mailer-templates.ts must not use legacy dark #0A0F1D");
    assert.equal(source.includes("#00F5D4"), false, "mailer-templates.ts must not use legacy neon #00F5D4");
    assert.equal(source.includes("#FF2A85"), false, "mailer-templates.ts must not use legacy neon #FF2A85");
    assert.ok(source.includes("#F8FAFC"), "mailer-templates.ts must use light canvas #F8FAFC");
    assert.ok(source.includes("#FFFFFF"), "mailer-templates.ts must use card surface #FFFFFF");
  });
});
