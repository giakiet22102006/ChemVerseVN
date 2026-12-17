<div align="center">

<img src="./public/logo.svg" alt="ChemVerse VN Logo" width="72" height="72" />

# ChemVerse VN

**Full-stack 3D Chemistry Lab & THPT 2025 Exam Platform featuring 58 VSEPR 3D molecules, Single-Device Session Lock, Live Proctoring, Gemini Socratic AI, and a Streamable HTTP MCP Server.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://chem-verse-vn.vercel.app)
[![CI/CD](https://img.shields.io/github/actions/workflow/status/giakietdev/ChemVerseVN/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI%2FCD)](https://github.com/giakietdev/ChemVerseVN/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/Automated_Tests-102%2B_Passed-16A34A?style=for-the-badge&logo=node.js&logoColor=white)](./docs/REVIEWER_GUIDE.md)
[![MCP & OpenAPI 3.1](https://img.shields.io/badge/MCP_%26_OpenAPI-3.1_Ready-2563EB?style=for-the-badge&logo=openapiinitiative&logoColor=white)](https://chem-verse-vn.vercel.app/docs)

![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL_3D-000000?style=flat-square&logo=threedotjs&logoColor=white)
![KaTeX](https://img.shields.io/badge/KaTeX-mhchem-329988?style=flat-square)
![Prisma 6](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Upstash Redis](https://img.shields.io/badge/Upstash_Redis-REST-00E9A3?style=flat-square&logo=redis&logoColor=black)
![Vercel Blob](https://img.shields.io/badge/Vercel_Blob-Proctoring-000000?style=flat-square&logo=vercel&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-16A34A?style=flat-square)](./LICENSE)

</div>

---

## Showcase

<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/01-homepage.png" alt="ChemVerse VN 3D Benzene Hero & Vibrant Lab Studio" /></td>
    <td width="50%"><img src="./docs/screenshots/02-molecular-3d.png" alt="58 VSEPR 3D Molecular Lab" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Vibrant Lab Studio &amp; Interactive 3D Hero</b></sub></td>
    <td align="center"><sub><b>58 VSEPR 3D Molecules (Ball-and-Stick / Space-Filling)</b></sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="./docs/screenshots/03-periodic-table.png" alt="118-Element IUPAC Periodic Table" /></td>
    <td width="50%"><img src="./docs/screenshots/04-chem-reference.png" alt="Solubility Matrix & Galvanic Cell Simulator" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>118-Element IUPAC Periodic Table</b></sub></td>
    <td align="center"><sub><b>Solubility Matrix &amp; Electrochemistry Tools</b></sub></td>
  </tr>
</table>

---

## Key Highlights

- **Platform Scale & Quality:** **43+ pages · 64 APIs · 19 Prisma models · 150+ tests** across 3 isolated RBAC portals (Student, Teacher, Admin with Curriculum CMS & Contact Inbox) plus open chemistry utilities.
- **Interactive 3D Chemistry & IUPAC Reference:** **58 VSEPR 3D molecules** (Three.js), **118-element IUPAC periodic table**, **13/13 GDPT 2018 topics**, virtual titration lab, KaTeX (`mhchem`), and exact rational-number Gaussian redox balancer.
- **THPT 2025 3-Part Exam Engine, DB Gamification & Socratic AI:** **4 THPT 2025 exams** with automated 3-part grading (MCQ, progressive True/False groups with trap detection, numeric short-answer), persistent DB gamification (XP, streaks, `LessonProgress`), `.docx`/`.pdf` smart parser, and role-scoped Gemini Socratic AI tutor.
- **Exam Integrity & 128-bit Nonce CSP:** **Single-Device Session Lock** (WebCrypto HS256 + SSE/Upstash Redis multi-instance kick-out + 1-click lock), **Live Proctoring** (integrity score, `WARNING`/`FORCE_SUBMIT`, Vercel Blob snapshots), and per-request **128-bit Nonce CSP**.
- **AI-Agent Native (MCP, OpenAPI 3.1 & Local SSOT CLI):** Streamable HTTP **MCP Server** (`/.well-known/mcp` with real mathematical `balance_redox_reaction` & full 154-pair `check_solubility`), versioned REST v1 with **OpenAPI 3.1** + RFC 9457 errors, Markdown negotiation, and local SSOT CLI (`npm run cli -- <command>` / `node bin/chemverse.js <command>` for all 118 elements, 154-pair solubility, and redox balancing).

---

## Architecture

```mermaid
flowchart LR
    Client["Browser (3D WebGL / KaTeX) & Local CLI (npm run cli)"] --> Edge["Edge Middleware<br/>128-bit Nonce CSP · WebCrypto JWT · Redis Rate Limit · MCP Rewrite"]
    Edge --> App["Next.js 15 App Router<br/>43+ Pages · 64 APIs (Student / Teacher / Admin CMS / v1 MCP)"]
    App --> Engines["Domain Engines<br/>THPT 2025 Grading · Redox · DB Gamification · Socratic AI · Live Proctoring"]
    App --> DB[("PostgreSQL 16 + Prisma 6<br/>19 Models · 7 Enums")]
    App --> Redis[("Upstash Redis REST<br/>Single-Device Lock & SSE Kick-Out")]
    Engines --> Blob[("Vercel Blob Storage<br/>Proctoring Snapshots")]
```

---

## Quick Start

```bash
git clone https://github.com/giakietdev/ChemVerseVN.git
cd ChemVerseVN && cp .env.example .env
# Starts PostgreSQL 16, runs versioned `prisma migrate deploy` via the `migrate` service, then boots Next.js:
docker compose up -d --build
# Optional (fresh local DB only): seed sample GDPT 2018 data via opt-in profile:
docker compose --profile seed run --rm seed
```

Open `http://localhost:3000` (health check: `GET /api/health`) or query directly via the local SSOT CLI: `npm run cli -- element Au`, `npm run cli -- solubility Ba2+ SO42-`, or `npm run cli -- redox "Cu + HNO3 -> Cu(NO3)2 + NO + H2O"` (or `node bin/chemverse.js <command>`). *(Only run the `seed` profile on a fresh local database.)*

---

## Documentation Index

| Document | Description |
| :--- | :--- |
| [**Reviewer Guide**](./docs/REVIEWER_GUIDE.md) | 10-minute walkthrough of 3 portals, Single-Device Session Lock, and THPT 2025 grading |
| [**System Specifications**](./docs/SPECIFICATIONS.md) | 19 Prisma models, 64 APIs, MCP tools/resources, local SSOT CLI, and environment variables |
| [**Architectural Decisions (10 ADRs)**](./docs/DECISIONS.md) | Trade-offs for zero-SDK cloud primitives, SSE session revocation, and exact redox math |
| [**Design System (`Vibrant Lab Studio`)**](./docs/DESIGN.md) | Visual tokens, typography, 3D hero stage, and motion architecture |
| [**OpenAPI 3.1**](./public/openapi.json) · [**Agent Context (`/llms.txt`)**](./public/llms.txt) | Machine-readable API specification and AI agent discovery guide |
| [**Security Policy**](./SECURITY.md) · [**MIT License**](./LICENSE) | Defense-in-depth architecture, responsible disclosure, and licensing |

---

<div align="center">
Built by <strong>Gia Kiet</strong> (<a href="https://github.com/giakietdev">@giakietdev</a>) · <a href="./LICENSE">MIT License</a>
</div>
