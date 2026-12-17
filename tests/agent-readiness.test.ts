import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";
import { GET as getMcp, POST as postMcp } from "../src/app/api/mcp/route";
import sitemap from "../src/app/sitemap";

describe("Agent Readiness & Ora Audit Fixes", () => {
  // =========================================================================
  // 1. Agent-friendly 404s (Essential)
  // =========================================================================
  describe("1. Agent-Friendly 404s", () => {
    it("returns HTTP 404 with Markdown body and Vary: Accept for nonexistent probe paths", async () => {
      const probeUrl = "https://chem-verse-vn.vercel.app/__ora-404-probe-3cu3xa72";
      const req = new NextRequest(probeUrl, {
        headers: {
          accept: "text/markdown",
        },
      });

      const res = await middleware(req);
      assert.equal(res.status, 404, "Must return HTTP 404 status");
      assert.ok(
        res.headers.get("content-type")?.includes("text/markdown"),
        "Must return Content-Type: text/markdown"
      );
      assert.ok(
        res.headers.get("vary")?.includes("Accept"),
        "Must include Vary: Accept"
      );

      const body = await res.text();
      assert.ok(
        body.length >= 20,
        `Markdown body length (${body.length}) must be at least 20 characters`
      );
      assert.ok(
        body.includes("404") || body.includes("Not Found"),
        "Body must explain the 404 error"
      );
      assert.ok(
        body.includes("llms.txt") || body.includes("sitemap.xml"),
        "Body must link to docs, sitemap, or llms.txt"
      );
    });
  });

  // =========================================================================
  // 2. Content is available without JavaScript & Heading hierarchy
  // =========================================================================
  describe("2. Heading Hierarchy & HTML Content", () => {
    it("ensures homepage H1 exists and HeroFeatureSlider uses sequential H2", () => {
      const pagePath = path.join(process.cwd(), "src/app/page.tsx");
      const heroPath = path.join(process.cwd(), "src/components/home/HeroFeatureSlider.tsx");
      
      const pageCode = fs.readFileSync(pagePath, "utf-8");
      const heroCode = fs.readFileSync(heroPath, "utf-8");

      assert.ok(pageCode.includes("<h1"), "Homepage must have an H1 tag");
      assert.ok(pageCode.includes("ChemVerse VN"), "H1 must clearly include product brand ChemVerse VN");

      // Verify HeroFeatureSlider does NOT use H3 immediately under H1
      assert.ok(
        !heroCode.includes("<h3"),
        "HeroFeatureSlider must not jump from H1 directly to H3"
      );
      assert.ok(
        heroCode.includes("<h2 className=\"font-display"),
        "HeroFeatureSlider must use H2 to preserve sequential heading hierarchy"
      );
    });
  });

  // =========================================================================
  // 3. Markdown content negotiation (acceptmarkdown.com)
  // =========================================================================
  describe("3. Markdown Content Negotiation", () => {
    it("returns Markdown body with Content-Type: text/markdown and Vary: Accept when Accept: text/markdown is sent to /", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/", {
        headers: {
          accept: "text/markdown",
        },
      });

      const res = await middleware(req);
      assert.equal(res.status, 200, "Must return HTTP 200");
      assert.ok(
        res.headers.get("content-type")?.includes("text/markdown"),
        "Content-Type must be text/markdown"
      );
      assert.ok(
        res.headers.get("vary")?.includes("Accept"),
        "Vary header must include Accept"
      );

      const body = await res.text();
      assert.ok(body.length > 100, "Markdown body must not be empty");
      assert.ok(body.includes("ChemVerse VN"), "Markdown body must describe ChemVerse VN");
      assert.ok(body.includes("/student/learn"), "Markdown body must include navigation links");
    });

    it("passes through to HTML with Vary: Accept and unique per-request nonce CSP when Accept: text/html is sent to /", async () => {
      const req1 = new NextRequest("https://chem-verse-vn.vercel.app/", {
        headers: {
          accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });
      const req2 = new NextRequest("https://chem-verse-vn.vercel.app/", {
        headers: {
          accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });

      const res1 = await middleware(req1);
      const res2 = await middleware(req2);
      assert.equal(res1.status, 200);
      assert.ok(
        res1.headers.get("vary")?.includes("Accept"),
        "Vary header must include Accept for HTML requests"
      );

      const csp1 = res1.headers.get("content-security-policy") ?? "";
      const csp2 = res2.headers.get("content-security-policy") ?? "";
      assert.ok(csp1.includes("default-src 'none'"), "CSP must lock down default-src to 'none'");
      assert.ok(csp1.includes("'strict-dynamic'"), "CSP script-src must include 'strict-dynamic'");
      const scriptSrc = csp1.split(";").find((d) => d.trim().startsWith("script-src")) ?? "";
      assert.ok(!scriptSrc.includes("'unsafe-inline'"), "CSP script-src must NOT contain 'unsafe-inline'");

      const nonce1 = csp1.match(/'nonce-([^']+)'/)?.[1];
      const nonce2 = csp2.match(/'nonce-([^']+)'/)?.[1];
      assert.ok(nonce1 && nonce1.length >= 16, "CSP must contain a cryptographic nonce");
      assert.notEqual(nonce1, nonce2, "Each request must receive a fresh unique CSP nonce");
      assert.equal(
        res1.headers.get("cross-origin-opener-policy"),
        "same-origin-allow-popups",
        "COOP must be set to same-origin-allow-popups for OAuth compatibility"
      );
    });
  });

  // =========================================================================
  // 4 & 5. Developer resource & Brand name discoverability
  // =========================================================================
  describe("4 & 5. Developer Resources & Brand Name Discoverability", () => {
    it("ensures /docs and /openapi.json exist and are documented in llms.txt", () => {
      const docsPath = path.join(process.cwd(), "src/app/docs/page.tsx");
      const openapiPath = path.join(process.cwd(), "public/openapi.json");
      const llmsPath = path.join(process.cwd(), "public/llms.txt");

      assert.ok(fs.existsSync(docsPath), "/docs page must exist");
      assert.ok(fs.existsSync(openapiPath), "/openapi.json must exist in public/");
      assert.ok(fs.existsSync(llmsPath), "/llms.txt must exist in public/");

      const llmsContent = fs.readFileSync(llmsPath, "utf-8");
      assert.ok(llmsContent.includes("/docs"), "llms.txt must link to /docs");
      assert.ok(llmsContent.includes("openapi.json"), "llms.txt must link to openapi.json");
      assert.ok(llmsContent.includes("ChemVerse VN"), "llms.txt must clearly state ChemVerse VN brand name");
    });
  });

  // =========================================================================
  // 6 & 9. JSON-LD structured data & Organization completeness
  // =========================================================================
  describe("6 & 9. JSON-LD Structured Data & Organization Completeness", () => {
    it("includes SoftwareApplication and Organization with contactPoint and PostalAddress", () => {
      const layoutPath = path.join(process.cwd(), "src/app/layout.tsx");
      const layoutContent = fs.readFileSync(layoutPath, "utf-8");

      assert.ok(layoutContent.includes("application/ld+json"), "Layout must contain JSON-LD script");
      assert.ok(layoutContent.includes('"SoftwareApplication"'), "JSON-LD must include SoftwareApplication");
      assert.ok(layoutContent.includes('"Organization"'), "JSON-LD must include Organization");
      assert.ok(layoutContent.includes('"ContactPoint"'), "JSON-LD must include ContactPoint");
      assert.ok(layoutContent.includes('"support@chemverse.vn"'), "ContactPoint must have email");
      assert.ok(layoutContent.includes("+84-24-3869-2025"), "ContactPoint must have phone");
      assert.ok(layoutContent.includes('"PostalAddress"'), "Organization must include PostalAddress");
      assert.ok(layoutContent.includes("Hà Nội"), "PostalAddress must have locality/region");
    });
  });

  // =========================================================================
  // 7. Agent instruction / when-to-use
  // =========================================================================
  describe("7. Agent Instruction / When-To-Use", () => {
    it("contains dedicated when-to-use and how-to-call sections in llms.txt", () => {
      const llmsPath = path.join(process.cwd(), "public/llms.txt");
      const content = fs.readFileSync(llmsPath, "utf-8");

      assert.ok(
        content.includes("## When to Use ChemVerse VN"),
        "llms.txt must have 'When to Use' section"
      );
      assert.ok(
        content.includes("## When NOT to Use ChemVerse VN"),
        "llms.txt must have 'When NOT to Use' section"
      );
      assert.ok(
        content.includes("## How AI Agents Should Call ChemVerse VN"),
        "llms.txt must explain how agents should call the system"
      );
      assert.ok(content.length >= 500, "llms.txt must contain detailed guidance >= 500 characters");
    });
  });

  // =========================================================================
  // 8. Sitemap exists
  // =========================================================================
  describe("8. Sitemap & Robots.txt", () => {
    it("generates a valid sitemap with all public pages and lastModified", async () => {
      const sitemapEntries = await sitemap();
      assert.ok(Array.isArray(sitemapEntries), "Sitemap must return an array of entries");
      assert.ok(sitemapEntries.length >= 10, "Sitemap must list all indexable URLs (>= 10 entries)");

      const urls = sitemapEntries.map((e) => e.url);
      assert.ok(urls.includes("https://chem-verse-vn.vercel.app/"), "Sitemap must include root URL");
      assert.ok(urls.includes("https://chem-verse-vn.vercel.app/about"), "Sitemap must include /about");
      assert.ok(urls.includes("https://chem-verse-vn.vercel.app/contact"), "Sitemap must include /contact");
      assert.ok(urls.includes("https://chem-verse-vn.vercel.app/privacy"), "Sitemap must include /privacy");
      assert.ok(urls.includes("https://chem-verse-vn.vercel.app/docs"), "Sitemap must include /docs");

      // Verify robots.txt points to sitemap
      const robotsPath = path.join(process.cwd(), "public/robots.txt");
      const robotsContent = fs.readFileSync(robotsPath, "utf-8");
      assert.ok(
        robotsContent.includes("https://chem-verse-vn.vercel.app/sitemap.xml"),
        "robots.txt must declare Sitemap URL"
      );
    });
  });

  // =========================================================================
  // 10. Trust anchor pages (About, Contact, Privacy)
  // =========================================================================
  describe("10. Trust Anchor Pages", () => {
    it("ensures /about, /contact, and /privacy have at least 500 characters each", () => {
      const about = fs.readFileSync(path.join(process.cwd(), "src/app/about/page.tsx"), "utf-8");
      const contact = fs.readFileSync(path.join(process.cwd(), "src/app/contact/page.tsx"), "utf-8");
      const privacy = fs.readFileSync(path.join(process.cwd(), "src/app/privacy/page.tsx"), "utf-8");

      assert.ok(about.length >= 500, `/about content must be >= 500 chars (got ${about.length})`);
      assert.ok(contact.length >= 500, `/contact content must be >= 500 chars (got ${contact.length})`);
      assert.ok(privacy.length >= 500, `/privacy content must be >= 500 chars (got ${privacy.length})`);

      assert.ok(about.includes("<h1"), "/about must have an H1");
      assert.ok(contact.includes("<h1"), "/contact must have an H1");
      assert.ok(privacy.includes("<h1"), "/privacy must have an H1");
    });
  });

  // =========================================================================
  // 11. Metadata completeness
  // =========================================================================
  describe("11. Metadata Completeness", () => {
    it("declares canonical, og:image, og:type, and html lang", () => {
      const layoutContent = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf-8");
      assert.ok(layoutContent.includes('canonical: "https://chem-verse-vn.vercel.app"'), "Canonical URL must be configured");
      assert.ok(layoutContent.includes('type: "website"'), "og:type must be set to 'website'");
      assert.ok(
        fs.existsSync(path.join(process.cwd(), "src/app/opengraph-image.tsx")),
        "Dynamic opengraph-image.tsx must exist"
      );
      assert.ok(
        fs.existsSync(path.join(process.cwd(), "src/app/twitter-image.tsx")),
        "Dynamic twitter-image.tsx must exist"
      );
      assert.ok(layoutContent.includes('<html lang="vi"'), "html lang attribute must be 'vi'");
    });
  });

  // =========================================================================
  // 12. Model Context Protocol (MCP) Server & Manifest
  // =========================================================================
  describe("12. Model Context Protocol (MCP) Server", () => {
    it("handles GET discovery manifest at /.well-known/mcp / /api/mcp", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp");
      const res = await getMcp(req);
      assert.equal(res.status, 200);

      const data = await res.json();
      assert.equal(data.name, "chemverse-mcp");
      assert.equal(data.protocolVersion, "2024-11-05");
      assert.ok(Array.isArray(data.tools), "Must expose tools array");
      assert.ok(data.tools.some((t: { name: string }) => t.name === "search_chemical_element"));
      assert.ok(data.tools.some((t: { name: string }) => t.name === "check_solubility"));
      assert.ok(data.tools.some((t: { name: string }) => t.name === "get_exam_structure_2025"));
      assert.ok(data.tools.some((t: { name: string }) => t.name === "balance_redox_reaction"));
    });

    it("performs live protocol handshake (initialize) via POST JSON-RPC 2.0", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            clientInfo: { name: "ora-audit-agent", version: "1.0.0" },
          },
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.jsonrpc, "2.0");
      assert.equal(data.id, 1);
      assert.equal(data.result.protocolVersion, "2024-11-05");
      assert.equal(data.result.serverInfo.name, "chemverse-mcp");
    });

    it("handles tools/list request", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/list",
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.result.tools.length >= 4);
    });

    it("handles tools/call for search_chemical_element (e.g. Fe / Iron)", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "search_chemical_element",
            arguments: { query: "Fe" },
          },
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      const content = JSON.parse(data.result.content[0].text);
      assert.equal(content.found, true);
      assert.equal(content.element.symbol, "Fe");
      assert.equal(content.element.atomicNumber, 26);
    });

    it("handles tools/call for check_solubility (e.g. Ba2+ and SO4 2-)", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "check_solubility",
            arguments: { cation: "Ba^{2+}", anion: "SO4^{2-}" },
          },
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      const content = JSON.parse(data.result.content[0].text);
      assert.equal(content.status, "K"); // Không tan (Insoluble)
    });

    it("handles tools/call for get_exam_structure_2025", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 5,
          method: "tools/call",
          params: {
            name: "get_exam_structure_2025",
            arguments: {},
          },
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      const content = JSON.parse(data.result.content[0].text);
      assert.equal(content.totalQuestions, 28);
      assert.equal(content.sections.length, 3);
    });

    it("handles resources/list and returns at least one exposed resource (Essential Check)", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 6,
          method: "resources/list",
          params: {},
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.result, "Must return result for resources/list");
      assert.ok(Array.isArray(data.result.resources), "resources must be an array");
      assert.ok(data.result.resources.length >= 4, "Must expose at least 4 MCP resources");
      const uris = data.result.resources.map((r: { uri: string }) => r.uri);
      assert.ok(uris.includes("chemverse://elements/periodic-table"));
      assert.ok(uris.includes("chemverse://data/solubility-rules"));
    });

    it("handles resources/read for a specific resource URI", async () => {
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 7,
          method: "resources/read",
          params: {
            uri: "chemverse://guides/when-to-use",
          },
        }),
      });

      const res = await postMcp(req);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.result.contents, "Must return contents array");
      assert.equal(data.result.contents[0].uri, "chemverse://guides/when-to-use");
      assert.ok(data.result.contents[0].text.includes("ChemVerse VN"));
      assert.ok(data.result.contents[0].text.includes("When to Use"));
    });
  });

  // =========================================================================
  // 13. REST Typed Error Model & Function Calling (OpenAPI 3.1 Spec)
  // =========================================================================
  describe("13. OpenAPI 3.1 Spec, Operation IDs & Typed Error Model", () => {
    it("ensures 100% of operations have unique operationIds and typed schemas", () => {
      const openapiPath = path.join(process.cwd(), "public/openapi.json");
      const openapi = JSON.parse(fs.readFileSync(openapiPath, "utf-8"));

      assert.equal(openapi.openapi, "3.1.0");
      assert.ok(openapi.paths, "Paths must exist");

      const operationIds: string[] = [];
      let totalOps = 0;

      for (const [pathKey, pathItem] of Object.entries(openapi.paths)) {
        for (const [method, op] of Object.entries(
          pathItem as Record<string, { operationId?: string; description?: string; responses?: Record<string, unknown> }>
        )) {
          if (["get", "post", "put", "delete", "patch"].includes(method.toLowerCase())) {
            totalOps++;
            assert.ok(
              op.operationId,
              `Operation ${method.toUpperCase()} ${pathKey} is missing an operationId`
            );
            assert.ok(
              !operationIds.includes(op.operationId),
              `Duplicate operationId: ${op.operationId}`
            );
            operationIds.push(op.operationId);
            assert.ok(
              op.description && op.description.length > 10,
              `Operation ${op.operationId} must have a descriptive description for LLM function calling`
            );

            // Verify error responses have schema
            assert.ok(
              op.responses && (op.responses["400"] || op.responses["500"]),
              `Operation ${op.operationId} must document 4xx/5xx error responses`
            );
          }
        }
      }

      assert.ok(totalOps >= 5, "Must document at least 5 operations across REST and MCP");
      assert.equal(operationIds.length, totalOps, "100% of operations must have unique operationIds");

      // Verify RFC 9457 ProblemDetails schema exists
      assert.ok(
        openapi.components?.schemas?.ProblemDetails,
        "Components must define RFC 9457 ProblemDetails schema"
      );
      assert.ok(
        openapi.components?.schemas?.ErrorResponse,
        "Components must define ErrorResponse schema"
      );
    });
  });

  // =========================================================================
  // 14. CLI Tool Availability
  // =========================================================================
  describe("14. CLI Tool Availability", () => {
    it("ensures package.json registers official bin CLI executable", () => {
      const pkgPath = path.join(process.cwd(), "package.json");
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));

      assert.ok(pkg.bin, "package.json must contain bin field");
      assert.ok(pkg.bin.chemverse, "bin must register 'chemverse'");
      assert.ok(pkg.bin["chemverse-vn"], "bin must register 'chemverse-vn'");

      const cliPath = path.join(process.cwd(), pkg.bin.chemverse);
      assert.ok(fs.existsSync(cliPath), `CLI binary file ${cliPath} must exist`);
      const cliContent = fs.readFileSync(cliPath, "utf-8");
      assert.ok(cliContent.startsWith("#!/usr/bin/env node"), "CLI must have node shebang");
    });
  });

  // =========================================================================
  // 15. REST v1 Endpoints & Rate Limit Headers
  // =========================================================================
  describe("15. REST v1 Endpoints & Rate Limit Headers", () => {
    it("serves /api/v1/elements with middleware rate limit and handler version headers", async () => {
      const { GET: getElements } = await import("../src/app/api/v1/elements/route");
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/v1/elements?query=Fe");
      const mwRes = await middleware(req);
      const res = await getElements(req);

      assert.equal(mwRes.status, 200);
      assert.equal(mwRes.headers.get("RateLimit-Limit"), "180", "Middleware must return RateLimit-Limit: 180");
      assert.ok(mwRes.headers.get("RateLimit-Remaining"), "Middleware must return RateLimit-Remaining header");
      assert.ok(mwRes.headers.get("RateLimit-Reset"), "Middleware must return RateLimit-Reset header");

      assert.equal(res.status, 200);
      assert.equal(res.headers.get("X-API-Version"), "1.0");
      assert.equal(
        res.headers.get("RateLimit-Limit"),
        null,
        "Handler must not hardcode fake RateLimit-Limit headers"
      );

      const data = await res.json();
      assert.equal(data.version, "v1");
      assert.ok(data.totalMatches >= 1);
      assert.equal(data.data[0].symbol, "Fe");
      assert.equal(data.data[0].z, 26);
    });

    it("returns RFC 9457 typed 404 ProblemDetails when element is not found", async () => {
      const { GET: getElements } = await import("../src/app/api/v1/elements/route");
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/v1/elements?query=UnknownElement999");
      const res = await getElements(req);

      assert.equal(res.status, 404);
      assert.ok(
        res.headers.get("content-type")?.includes("application/problem+json"),
        "Content-Type must be application/problem+json"
      );
      const problem = await res.json();
      assert.equal(problem.type, "https://chem-verse-vn.vercel.app/docs#errors");
      assert.equal(problem.status, 404);
      assert.equal(problem.code, "ELEMENT_NOT_FOUND");
    });

    it("serves /api/v1/solubility with valid parameters", async () => {
      const { GET: getSolubility } = await import("../src/app/api/v1/solubility/route");
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/v1/solubility?cation=Ba^{2+}&anion=SO4^{2-}");
      const res = await getSolubility(req);

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.version, "v1");
      assert.equal(data.data.status, "K"); // Insoluble
    });

    it("returns RFC 9457 typed 400 ProblemDetails when parameters are missing on /solubility", async () => {
      const { GET: getSolubility } = await import("../src/app/api/v1/solubility/route");
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/v1/solubility");
      const res = await getSolubility(req);

      assert.equal(res.status, 400);
      assert.ok(
        res.headers.get("content-type")?.includes("application/problem+json"),
        "Content-Type must be application/problem+json"
      );
      const problem = await res.json();
      assert.equal(problem.status, 400);
      assert.equal(problem.code, "INVALID_PARAMETERS");
    });

    it("serves /api/v1/exam-structure", async () => {
      const { GET: getExamStructure } = await import("../src/app/api/v1/exam-structure/route");
      const req = new NextRequest("https://chem-verse-vn.vercel.app/api/v1/exam-structure");
      const res = await getExamStructure(req);

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.version, "v1");
      assert.equal(data.data.totalQuestions, 28);
      assert.equal(data.data.sections.length, 3);
    });
  });
});
