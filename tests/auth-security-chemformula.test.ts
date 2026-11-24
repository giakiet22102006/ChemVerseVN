import { describe, it } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { renderChemFormulaHtml } from "../src/components/chem/ChemFormula";
import {
  SIM_REG_COOKIE_NAME,
  appendEmailToEmergencyLockUrl,
  escapeHtml,
  signSimRegInboxCookie,
  verifySimRegInboxCookie,
} from "../src/lib/mailer";

describe("ChemFormula XSS escaping (renderChemFormulaHtml)", () => {
  it("renders valid chemistry KaTeX/mhchem equations without errors", () => {
    const html = renderChemFormulaHtml(
      "$\\ce{C2H5OH + CH3COOH <=>[H2SO4, t^\\circ] CH3COOC2H5 + H2O}$"
    );
    assert.ok(html.includes("katex"));
    assert.equal(html.includes("katex-error"), false);
  });

  it("escapes & < > \" ' in katex-error fallback branch", () => {
    const payload = "$\\ce{<img src=x onerror=\"alert('xss')\"> & \\unknownChemMacro}$";
    const html = renderChemFormulaHtml(payload);

    assert.equal(html.includes("<img"), false);
    assert.equal(html.includes("onerror=\"alert"), false);
    assert.ok(html.includes("&lt;img"));
    assert.ok(html.includes("&amp;"));
    assert.ok(html.includes("&quot;"));
    assert.ok(html.includes("&#39;"));
    assert.ok(html.includes("&gt;"));
  });

  it("escapes & < > \" ' in catch fallback when katex throws unexpectedly", () => {
    const originalRenderToString = katex.renderToString;
    katex.renderToString = () => {
      throw new Error("Simulated KaTeX internal crash");
    };

    try {
      const payload = "$\\ce{<script>alert(\"pwn\" & '1')</script>}$";
      const html = renderChemFormulaHtml(payload);

      assert.equal(html.includes("<script>"), false);
      assert.ok(html.includes("&lt;script&gt;"));
      assert.ok(html.includes("&quot;pwn&quot;"));
      assert.ok(html.includes("&amp;"));
      assert.ok(html.includes("&#39;1&#39;"));
    } finally {
      katex.renderToString = originalRenderToString;
    }
  });

  it("escapes HTML and blocks dangerous links in mixed Markdown text", () => {
    const payload = [
      "<script>alert(1)</script>",
      "[Click me](javascript:alert(1))",
      "`<img src=x onerror=alert('x')>`",
      "```\n<svg onload=\"alert(1)\">\n```",
    ].join("\n");

    const html = renderChemFormulaHtml(payload);
    assert.equal(html.includes("<script>"), false);
    assert.equal(html.includes("<img"), false);
    assert.equal(html.includes("<svg"), false);
    assert.equal(html.includes("javascript:"), false);
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(html.includes("&lt;img"));
    assert.ok(html.includes("&lt;svg"));
  });
});

describe("Simulated Registration Inbox HMAC Cookie & Mailer helpers", () => {
  it("uses expected cookie name and round-trips normalized gmail addresses", () => {
    assert.equal(SIM_REG_COOKIE_NAME, "chemverse_sim_reg");

    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "unit-test-hmac-secret";
    try {
      const token = signSimRegInboxCookie("  HocSinh.Test@Gmail.COM ");
      const verified = verifySimRegInboxCookie(token);
      assert.deepEqual(verified, { email: "hocsinh.test@gmail.com" });
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("works with fallback dev secret when JWT_SECRET is unset and rejects cross-secret tokens", () => {
    const prevSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    try {
      const devToken = signSimRegInboxCookie("devuser@gmail.com");
      assert.deepEqual(verifySimRegInboxCookie(devToken), { email: "devuser@gmail.com" });

      process.env.JWT_SECRET = "different-secret-key";
      assert.equal(verifySimRegInboxCookie(devToken), null);
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("rejects tampered payloads, tampered signatures, and malformed tokens", () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "tamper-test-secret";

    try {
      const token = signSimRegInboxCookie("victim@gmail.com");
      const [payloadB64, sigB64] = token.split(".");

      // 1. Tampered payload (trying to read another user's inbox)
      const forgedPayloadB64 = Buffer.from(
        JSON.stringify({ email: "other@gmail.com", exp: Date.now() + 600_000 }),
        "utf8"
      ).toString("base64url");
      assert.equal(verifySimRegInboxCookie(`${forgedPayloadB64}.${sigB64}`), null);

      // 2. Tampered signature
      const badSig = (sigB64[0] === "A" ? "B" : "A") + sigB64.slice(1);
      assert.equal(verifySimRegInboxCookie(`${payloadB64}.${badSig}`), null);

      // 3. Malformed inputs
      assert.equal(verifySimRegInboxCookie(""), null);
      assert.equal(verifySimRegInboxCookie("not-a-valid-token"), null);
      assert.equal(verifySimRegInboxCookie("a.b.c"), null);
      assert.equal(verifySimRegInboxCookie(`${payloadB64}.`), null);
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("expires tokens cleanly after 10 minutes", () => {
    const prevSecret = process.env.JWT_SECRET;
    const originalNow = Date.now;
    process.env.JWT_SECRET = "expiry-test-secret";

    const t0 = 1_750_000_000_000;
    try {
      Date.now = () => t0;
      const token = signSimRegInboxCookie("timed@gmail.com");

      // Valid at 9m 59.999s
      Date.now = () => t0 + 10 * 60 * 1000 - 1;
      assert.deepEqual(verifySimRegInboxCookie(token), { email: "timed@gmail.com" });

      // Expired at exactly 10m
      Date.now = () => t0 + 10 * 60 * 1000;
      assert.equal(verifySimRegInboxCookie(token), null);
    } finally {
      Date.now = originalNow;
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("appends &email= to emergency lock URL without duplicating existing email param", () => {
    const base = "https://chemverse.vn/auth/emergency-lock?token=abc.def.ghi";
    const withEmail = appendEmailToEmergencyLockUrl(base, "Student@Gmail.COM");
    assert.equal(withEmail, `${base}&email=student%40gmail.com`);

    // Calling again should not duplicate
    assert.equal(appendEmailToEmergencyLockUrl(withEmail, "student@gmail.com"), withEmail);
  });

  it("escapes HTML special characters in mailer escapeHtml helper", () => {
    assert.equal(
      escapeHtml(`<div onclick="x('1')">&</div>`),
      "&lt;div onclick=&quot;x(&#39;1&#39;)&quot;&gt;&amp;&lt;/div&gt;"
    );
  });
});
