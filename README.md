<div align="center">
  <img src="./public/logo.svg" alt="ChemVerse VN Logo" width="72" height="72" />

  <h1>ChemVerse VN</h1>

  <p>
    <strong>Interactive 3D Chemistry Lab, GDPT 2018 Curriculum &amp; THPT 2025 Exam Platform</strong><br />
    Full-stack EdTech platform built with Next.js 15, React 19, Three.js, KaTeX, Prisma 6 &amp; PostgreSQL 16 — engineered with Single-Device Session Lock, Live Exam Proctoring, Socratic AI Tutor, and native Model Context Protocol (MCP) support.
  </p>

  <p>
    <a href="https://chem-verse-vn.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/giakiet22102006/ChemVerseVN/actions/workflows/ci.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/giakiet22102006/ChemVerseVN/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI%2FCD" alt="CI/CD Status" />
    </a>
    <a href="./tests">
      <img src="https://img.shields.io/badge/Automated_Tests-102_Passed-16A34A?style=for-the-badge&logo=node.js&logoColor=white" alt="102 Automated Tests" />
    </a>
    <a href="https://chem-verse-vn.vercel.app/docs">
      <img src="https://img.shields.io/badge/MCP_%26_OpenAPI-3.1_Ready-2563EB?style=for-the-badge&logo=openapiinitiative&logoColor=white" alt="MCP and OpenAPI 3.1" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Prisma-6.6-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 6" />
    <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
    <img src="https://img.shields.io/badge/Three.js-WebGL_3D-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/Gemini_AI-Socratic_Tutor-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini AI" />
    <img src="https://img.shields.io/badge/Docker-Standalone-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="#ui-showcase">UI Showcase</a> •
    <a href="#core-features">Core Features</a> •
    <a href="#system-architecture">Architecture</a> •
    <a href="#engineering--security-highlights">Security &amp; SRE</a> •
    <a href="#ai-agent-readiness-mcp-rest-v1--cli">MCP &amp; CLI</a> •
    <a href="#quick-start">Quick Start</a> •
    <a href="#project-structure">Project Structure</a>
  </p>
</div>

---

> [!IMPORTANT]
> **For Technical Reviewers & Hiring Managers:**
> Start with the [**Reviewer Guide (`docs/REVIEWER_GUIDE.md`)**](./docs/REVIEWER_GUIDE.md) for a 10-minute walkthrough covering the 3-portal architecture, Single-Device Session Lock flow, and THPT 2025 grading engine.
> Deep-dive engineering docs: [**Architecture Decisions (ADRs)**](./docs/DECISIONS.md) · [**System Specifications (16 Models / 58 APIs)**](./docs/SPECIFICATIONS.md) · [**Design System (`Vibrant Lab Studio`)**](./docs/DESIGN.md) · [**Security Policy**](./SECURITY.md) · [**AI Agent Spec (`/llms.txt`)**](./public/llms.txt).

---

## UI Showcase

Captured directly from the live production deployment at [`https://chem-verse-vn.vercel.app`](https://chem-verse-vn.vercel.app) (`1440×900` desktop viewport):

<table>
  <tr>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app">
        <img src="./docs/screenshots/01-homepage.png" alt="ChemVerse VN Landing Page & Interactive 3D Hero" />
      </a>
      <br />
      <sub><strong>Landing &amp; 3D Hero Stage</strong> — Vibrant Lab Studio design system, interactive WebGL Benzene molecule, and live lab preview tabs.</sub>
    </td>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app/student/molecular-3d">
        <img src="./docs/screenshots/02-molecular-3d.png" alt="3D Molecular Studio & VSEPR Viewer" />
      </a>
      <br />
      <sub><strong>3D Molecular Studio (Guest Accessible)</strong> — 58 THPT compounds with WebGL ball-and-stick/space-filling modes and VSEPR geometry breakdown.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app/tools/periodic-table">
        <img src="./docs/screenshots/03-periodic-table.png" alt="Interactive 118-Element IUPAC Periodic Table" />
      </a>
      <br />
      <sub><strong>118-Element IUPAC Periodic Table</strong> — Atomic mass, electronegativity, electron configuration, state filters, and Web Speech IUPAC pronunciation.</sub>
    </td>
    <td width="50%">
      <a href="https://chem-verse-vn.vercel.app/tools/chem-reference">
        <img src="./docs/screenshots/04-chem-reference.png" alt="Solubility Matrix, Precipitate Colors & Electrochemistry Reference" />
      </a>
      <br />
      <sub><strong>Solubility &amp; Electrochemistry Reference</strong> — Interactive cation-anion precipitate matrix with KaTeX net ionic equations and Galvanic cell EMF simulator.</sub>
    </td>
  </tr>
</table>

---

## Core Features

### 1. Aligned with Vietnam GDPT 2018 & MOET THPT 2025 Exam Matrix
- **Complete 3-Part THPT 2025 Exam Engine (`src/lib/exam-grading.ts`):**
  - **Part I (`MULTIPLE_CHOICE`):** 18 questions × `0.25` pts (`4.5` pts max).
  - **Part II (`TRUE_FALSE_GROUP`):** 4 multi-statement groups (`a, b, c, d`) scored progressively (`1 → 0.1`, `2 → 0.25`, `3 → 0.5`, `4 → 1.0` pt; `4.0` pts max) with keyword **Trap Detector**.
  - **Part III (`SHORT_ANSWER`):** 6 numeric response questions (`1.5` pts max) accepting both Vietnamese decimal comma (`,`) and dot (`.`) within configurable rounding tolerance.
- **IUPAC Nomenclature & KaTeX (`mhchem`):** Full transition from legacy Vietnamese names (*Natri → Sodium, Sắt → Iron, Axit → Acid*) across all 3 official textbook series (`KNTT`, `CTST`, `CD`) for Grades 10–12.
- **Exact Rational Redox Balancer (`src/lib/chem-redox/`):** Gaussian elimination using exact `Fraction` arithmetic (zero IEEE-754 floating-point drift).

### 2. Three Isolated Portals + Open Chemistry Tools (41 Pages, 58 API Routes)
- **Student Portal (`/student/*`):** Curriculum roadmap, timed 50-minute THPT 2025 exam room, Virtual Titration Lab, 3D Molecular Studio, Reaction Chains, ChemBattle, Classrooms, and Socratic AI Tutor.
- **Teacher Portal (`/teacher/*`):** Online classroom management, CSV bulk student roster import, Smart `.docx`/`.pdf` exam parser (`mammoth` + `pdf-parse`), AI exam generator, gradebook/misconception analytics, and **Live Exam Proctoring** dashboard.
- **Admin Portal (`/admin-portal/*`):** User governance, exam bank moderation, classroom oversight, and real-time security/concurrent-login audit logs.

### 3. Socratic AI Tutor & Classroom Proctoring
- **Socratic Pedagogy (`@google/genai`):** Guides students using the 4 Fundamental Conservation Laws (*Mass, Mole/Element, Charge, Electron*) with server-verified page context and role-isolated tool calling (`STUDENT` vs `TEACHER`).
- **Live Proctoring (`LiveProctorSession`):** Monitors tab switches, integrity score (`0–100`), camera status, and teacher interventions (`WARNING` / `FORCE_SUBMIT`) with automatic snapshot offload to Vercel Blob Storage.

---

## System Architecture

```mermaid
flowchart LR
  Client["Web Client (Desktop / Mobile)<br/>Next.js 15 RSC + Three.js + KaTeX"]
  Agent["AI Agents & Official CLI<br/>npx chemverse-vn / MCP Client"]

  subgraph Edge["Edge Middleware (src/middleware.ts)"]
    CSP["128-bit Per-Request Nonce CSP"]
    RateLimit["Distributed Rate Limiter<br/>Upstash Redis REST / Memory Fallback"]
    EdgeAuth["WebCrypto HS256 JWT +<br/>3-Portal Route Isolation"]
    Negotiation["Markdown Negotiation &<br/>/.well-known/mcp Rewrite"]
  end

  subgraph App["Next.js 15 App Router (41 Pages · 58 API Routes)"]
    Portals["Student · Teacher · Admin · Public Tools"]
    Engines["Exam Grading · Redox Matrix · Smart Parser · Socratic AI"]
    Session["Single-Device Session Guard + SSE Kick-out Stream"]
  end

  DB[("PostgreSQL 16 + Prisma 6<br/>16 Models · 6 Enums")]
  Redis[("Upstash Redis REST<br/>Rate Limits & Revocations")]
  Blob[("Vercel Blob Storage<br/>Proctoring Snapshots")]
  Obs["Sentry HTTP Envelope<br/>(Zero-SDK + Secret Scrubbing)"]

  Client --> Edge
  Agent --> Edge
  Edge --> App
  App --> DB
  Session --> Redis
  Engines --> Blob
  App --> Obs
```

---

## Engineering & Security Highlights

| Domain | Implementation | Key Source Files |
| --- | --- | --- |
| **Single-Device Session Lock** | Edge WebCrypto HS256 verification + DB `activeSessionId` match + cross-Lambda SSE revocation via Upstash Redis REST + 1-click Emergency Account Lock token. | [`src/lib/auth-shared.ts`](./src/lib/auth-shared.ts), [`src/lib/session-guard.ts`](./src/lib/session-guard.ts), [`src/lib/redis.ts`](./src/lib/redis.ts) |
| **OTP & Credential Hardening** | Cryptographic 6-digit OTP (`crypto.randomInt`), SHA-256 hashed storage, `crypto.timingSafeEqual` verification, 5-min TTL, max 5 attempts, `bcryptjs` password hashing. | [`src/lib/auth.ts`](./src/lib/auth.ts), [`src/app/api/auth/`](./src/app/api/auth) |
| **Per-Request Nonce CSP & Headers** | 128-bit `crypto.getRandomValues` nonce per HTML request (`script-src 'self' 'nonce-...' 'strict-dynamic'`), strict API CSP (`default-src 'none'`), HSTS, `Permissions-Policy`. | [`src/middleware.ts`](./src/middleware.ts), [`next.config.ts`](./next.config.ts) |
| **Zero-SDK Cloud Primitives** | Native `fetch` + `AbortSignal.timeout` for Upstash Redis `/pipeline` (fail-open bounded `Map`), Vercel Blob REST `PUT` (200 KB pre-allocation cap), and Sentry HTTP Envelope with recursive secret scrubbing. | [`src/lib/redis.ts`](./src/lib/redis.ts), [`src/lib/proctor-storage.ts`](./src/lib/proctor-storage.ts), [`src/lib/observability.ts`](./src/lib/observability.ts) |
| **Automated Verification & CI** | GitHub Actions pipeline running `prisma generate`, `tsc --noEmit`, `eslint`, **102 unit/integration tests across 25 suites**, and full production `next build`. | [`.github/workflows/ci.yml`](./.github/workflows/ci.yml), [`tests/`](./tests) |

---

## AI Agent Readiness (MCP, REST v1 & CLI)

ChemVerse VN exposes machine-readable chemistry knowledge directly to coding agents (Claude, Gemini, Cursor) and terminal workflows:

- **Official CLI (`bin/chemverse.js`):**
  ```bash
  npx chemverse-vn element Fe
  npx chemverse-vn solubility Ba2+ SO42-
  npx chemverse-vn exam-2025
  npx chemverse-vn mcp
  ```
- **Model Context Protocol (Streamable HTTP / JSON-RPC 2.0):**
  - Endpoint: `https://chem-verse-vn.vercel.app/.well-known/mcp` (or `/api/v1/mcp`)
  - **Tools:** `search_chemical_element`, `check_solubility`, `get_exam_structure_2025`, `balance_redox_reaction`
  - **Resources:** `chemverse://elements/periodic-table`, `chemverse://data/solubility-rules`, `chemverse://curriculum/exam-matrix-2025`, `chemverse://guides/when-to-use`
- **Versioned REST API v1 & Standards:**
  - `GET /api/v1/elements?query=Fe` · `GET /api/v1/solubility?cation=Ag%2B&anion=Cl-` · `GET /api/v1/exam-structure`
  - OpenAPI 3.1 Spec: [`/openapi.json`](./public/openapi.json) · Agent Guide: [`/llms.txt`](./public/llms.txt) · Markdown Negotiation via `Accept: text/markdown` · RFC 9457 `application/problem+json` errors.

---

## Quick Start

### Option 1: Docker Compose (Recommended for Local Evaluation)

Requires Docker Desktop / Docker Engine with Compose v2:

```bash
git clone https://github.com/giakiet22102006/ChemVerseVN.git
cd ChemVerseVN
cp .env.example .env
docker compose up -d --build
```

The standalone Next.js production container starts at `http://localhost:3000` (health check at `GET /api/health`) backed by `postgres:16-alpine`.

To initialize tables and demo seed data on a **fresh local Docker database** (never run `db:seed` against a shared/production database as it resets tables):

```bash
docker compose exec app npx prisma db push
docker compose exec app npm run db:seed
```

### Option 2: Local Node.js Development

Requires **Node.js 22+** and a running PostgreSQL 16 database:

```bash
git clone https://github.com/giakiet22102006/ChemVerseVN.git
cd ChemVerseVN
npm ci
cp .env.example .env
# Edit .env with your local DATABASE_URL and JWT_SECRET (min 32 chars)
npx prisma generate
npx prisma migrate deploy
npm run dev
```

### Verification Commands

```bash
npx tsc --noEmit     # TypeScript strict typecheck
npm run lint         # ESLint across src/ and tests/
npm run test         # 102 automated tests across 25 suites
npm run build        # Prisma Client + Next.js production standalone build
```

---

## Project Structure

```text
ChemVerseVN/
├── .github/
│   ├── ISSUE_TEMPLATE/        # Bug report & feature request forms
│   ├── workflows/ci.yml       # Typecheck, lint, test & build CI pipeline
│   ├── dependabot.yml         # Automated monthly dependency & Docker updates
│   └── pull_request_template.md
├── bin/
│   └── chemverse.js           # Official CLI (`npx chemverse-vn`)
├── docs/
│   ├── screenshots/           # Live production UI screenshots (1440x900)
│   ├── DECISIONS.md           # 10 Architectural Decision Records (ADRs)
│   ├── DESIGN.md              # "Vibrant Lab Studio" design system tokens
│   ├── REVIEWER_GUIDE.md      # 10-minute reviewer guide & sequence diagrams
│   └── SPECIFICATIONS.md      # 16 Prisma models, 58 APIs, MCP & env specs
├── prisma/
│   ├── migrations/            # Versioned PostgreSQL SQL migrations
│   ├── schema.prisma          # 16 models & 6 enums (GDPT 2018 + Proctoring + AI)
│   └── seed.ts                # Local demo data seeder
├── public/
│   ├── llms.txt & llms-full.txt
│   ├── logo.svg & og-image.png
│   └── openapi.json           # OpenAPI 3.1 machine-readable specification
├── scripts/
│   └── create-admin.ts        # CLI helper to provision an Admin account
├── src/
│   ├── app/                   # 41 pages & 58 API route handlers (Student/Teacher/Admin/v1)
│   ├── components/            # BrandLogo, BrandSplash, 3D viewers, Exam UI, Proctoring UI
│   ├── lib/                   # Auth, Redis, Proctoring Blob, Grading, Redox, AI Tools, Observability
│   ├── instrumentation.ts     # Next.js 15 onRequestError Sentry envelope hook
│   └── middleware.ts          # Edge Nonce CSP, distributed rate limit, RBAC, Markdown negotiation
├── tests/                     # 11 test modules (25 suites, 102 test cases)
├── Dockerfile                 # Multi-stage node:22-alpine non-root standalone build
├── docker-compose.yml         # PostgreSQL 16 + Next.js production stack
├── LICENSE                    # MIT License
└── SECURITY.md                # Defense-in-depth overview & responsible disclosure
```

---

## Roadmap

- [x] **Phase 1 — Core EdTech & Security:** 3-portal RBAC, THPT 2025 3-part grading engine, 3D Molecular Studio, Virtual Lab, 118-element Periodic Table, Single-Device Session Lock + SSE Kick-out, Agent Readiness (MCP/OpenAPI/CLI).
- [x] **Phase 2 — Production Hardening & Vibrant Lab Studio:** Versioned Prisma migrations, Upstash Redis REST distributed rate limit & revocation, Vercel Blob proctoring offload, CSV student bulk import, Zero-SDK Sentry observability, configurable school email domains, unified Hex-Flask branding & BrandSplash GPU optimization.
- [ ] **Phase 3 — School Scale & Interactive Lab Expansion:** Playwright E2E browser regression suite in CI, offline-resilient PWA exam autosave, expanded organic reaction mechanism 3D animations, and LMS export (PDF/Excel gradebook certificates).

---

## License

Released under the [MIT License](./LICENSE) — Copyright © 2026 Nguyễn Gia Kiệt.
