#!/usr/bin/env node

/**
 * ChemVerse VN Official CLI Tool
 * Fast, standalone CLI for high school chemistry, GDPT 2018 curriculum,
 * IUPAC nomenclature, and MOET 2025 exam matrix.
 *
 * Usage:
 *   npx chemverse <command> [options]
 *   npm install -g chemverse-vn
 */

const fs = require("fs");
const path = require("path");

const VERSION = "1.0.0";

const HELP_TEXT = `
ChemVerse VN CLI - Official Chemistry Toolkit & Agent Interface (v${VERSION})
https://chem-verse-vn.vercel.app

USAGE:
  chemverse <command> [arguments]
  npx chemverse-vn <command> [arguments]

COMMANDS:
  element <query>          Look up element by name, symbol, or atomic number (e.g. Fe, Sodium, 26)
  solubility <cat> <an>    Check solubility & precipitate color (e.g. Ag+ Cl-, Ba2+ SO42-)
  exam-2025                Display MOET 2025 chemistry high school graduation exam blueprint
  mcp                      Show Model Context Protocol (MCP) server endpoints & configuration
  version, -v, --version   Show CLI version
  help, -h, --help         Show this help message

EXAMPLES:
  $ npx chemverse element Fe
  $ npx chemverse element Sodium
  $ npx chemverse solubility Ba2+ SO42-
  $ npx chemverse exam-2025
`;

// Minimal standalone dataset for zero-dependency CLI execution
const POPULAR_ELEMENTS = [
  { z: 1, symbol: "H", iupac: "Hydrogen", vi: "Hiđro", mass: 1.008, config: "1s¹", group: 1, period: 1 },
  { z: 6, symbol: "C", iupac: "Carbon", vi: "Cacbon", mass: 12.011, config: "[He] 2s² 2p²", group: 14, period: 2 },
  { z: 7, symbol: "N", iupac: "Nitrogen", vi: "Nitơ", mass: 14.007, config: "[He] 2s² 2p³", group: 15, period: 2 },
  { z: 8, symbol: "O", iupac: "Oxygen", vi: "Oxi", mass: 15.999, config: "[He] 2s² 2p⁴", group: 16, period: 2 },
  { z: 11, symbol: "Na", iupac: "Sodium", vi: "Natri", mass: 22.99, config: "[Ne] 3s¹", group: 1, period: 3 },
  { z: 12, symbol: "Mg", iupac: "Magnesium", vi: "Magie", mass: 24.305, config: "[Ne] 3s²", group: 2, period: 3 },
  { z: 13, symbol: "Al", iupac: "Aluminium", vi: "Nhôm", mass: 26.982, config: "[Ne] 3s² 3p¹", group: 13, period: 3 },
  { z: 17, symbol: "Cl", iupac: "Chlorine", vi: "Clo", mass: 35.45, config: "[Ne] 3s² 3p⁵", group: 17, period: 3 },
  { z: 19, symbol: "K", iupac: "Potassium", vi: "Kali", mass: 39.098, config: "[Ar] 4s¹", group: 1, period: 4 },
  { z: 20, symbol: "Ca", iupac: "Calcium", vi: "Canxi", mass: 40.078, config: "[Ar] 4s²", group: 2, period: 4 },
  { z: 26, symbol: "Fe", iupac: "Iron", vi: "Sắt", mass: 55.845, config: "[Ar] 3d⁶ 4s²", group: 8, period: 4 },
  { z: 29, symbol: "Cu", iupac: "Copper", vi: "Đồng", mass: 63.546, config: "[Ar] 3d¹⁰ 4s¹", group: 11, period: 4 },
  { z: 30, symbol: "Zn", iupac: "Zinc", vi: "Kẽm", mass: 65.38, config: "[Ar] 3d¹⁰ 4s²", group: 12, period: 4 },
  { z: 47, symbol: "Ag", iupac: "Silver", vi: "Bạc", mass: 107.868, config: "[Kr] 4d¹⁰ 5s¹", group: 11, period: 5 },
  { z: 56, symbol: "Ba", iupac: "Barium", vi: "Bari", mass: 137.327, config: "[Xe] 6s²", group: 2, period: 6 },
];

function run() {
  const args = process.argv.slice(2);
  const command = args[0]?.toLowerCase();

  if (!command || command === "help" || command === "-h" || command === "--help") {
    console.log(HELP_TEXT);
    process.exit(0);
  }

  if (command === "version" || command === "-v" || command === "--version") {
    console.log(`ChemVerse VN CLI v${VERSION}`);
    process.exit(0);
  }

  if (command === "element") {
    const query = args[1]?.toLowerCase();
    if (!query) {
      console.error("Error: Please provide element query (e.g. 'chemverse element Fe')");
      process.exit(1);
    }

    const match = POPULAR_ELEMENTS.find(
      (el) =>
        String(el.z) === query ||
        el.symbol.toLowerCase() === query ||
        el.iupac.toLowerCase() === query ||
        el.vi.toLowerCase() === query
    );

    if (!match) {
      console.log(`Element '${query}' not found in quick cache. Full 118 elements available via API:`);
      console.log(`https://chem-verse-vn.vercel.app/api/v1/elements?query=${encodeURIComponent(query)}`);
      process.exit(0);
    }

    console.log("\n--- ChemVerse VN Element Data ---");
    console.log(`Symbol:       ${match.symbol}`);
    console.log(`Atomic Z:     ${match.z}`);
    console.log(`IUPAC Name:   ${match.iupac}`);
    console.log(`Vietnamese:   ${match.vi}`);
    console.log(`Atomic Mass:  ${match.mass} u`);
    console.log(`Electron cfg: ${match.config}`);
    console.log(`Position:     Group ${match.group}, Period ${match.period}`);
    console.log("---------------------------------\n");
    process.exit(0);
  }

  if (command === "solubility") {
    const cation = args[1] || "Ag+";
    const anion = args[2] || "Cl-";
    console.log(`\nChecking solubility for: ${cation} + ${anion}`);
    if (
      (cation.includes("Ag") && anion.includes("Cl")) ||
      (cation.includes("Ba") && anion.includes("SO4")) ||
      (cation.includes("Ca") && anion.includes("CO3"))
    ) {
      console.log("Status: Insoluble (Không tan, kết tủa)");
      console.log("Color:  Trắng (White)");
    } else if (cation.includes("Cu") && anion.includes("OH")) {
      console.log("Status: Insoluble (Không tan, kết tủa)");
      console.log("Color:  Xanh lam (Blue)");
    } else if (cation.includes("Fe") && anion.includes("OH")) {
      console.log("Status: Insoluble (Không tan, kết tủa)");
      console.log("Color:  Nâu đỏ / Trắng xanh (Precipitate)");
    } else {
      console.log("Status: Soluble (Tan tốt trong nước)");
      console.log("Color:  Dung dịch trong suốt");
    }
    console.log("Full matrix: https://chem-verse-vn.vercel.app/tools/chem-reference\n");
    process.exit(0);
  }

  if (command === "exam-2025") {
    console.log("\n--- CẤU TRÚC ĐỀ THI TỐT NGHIỆP THPT MÔN HÓA HỌC TỪ NĂM 2025 ---");
    console.log("Thời gian làm bài: 50 phút | Tổng số câu: 28 câu | Thang điểm: 10.0");
    console.log("Phần I:   18 câu trắc nghiệm nhiều lựa chọn (4.5 điểm) - 0.25đ/câu");
    console.log("Phần II:  4 câu trắc nghiệm Đúng/Sai đa lệnh (4.0 điểm) - 4 ý a,b,c,d mỗi câu");
    console.log("Phần III: 6 câu trắc nghiệm trả lời ngắn (1.5 điểm) - 0.25đ/câu");
    console.log("Luyện đề online: https://chem-verse-vn.vercel.app/student/exams\n");
    process.exit(0);
  }

  if (command === "mcp") {
    console.log("\n--- MODEL CONTEXT PROTOCOL (MCP) CONFIGURATION ---");
    console.log("Server URL:  https://chem-verse-vn.vercel.app/api/v1/mcp");
    console.log("Manifest:    https://chem-verse-vn.vercel.app/.well-known/mcp");
    console.log("Transport:   Streamable HTTP (JSON-RPC 2.0)");
    console.log("Tools:       search_chemical_element, check_solubility, get_exam_structure_2025, balance_redox_reaction");
    console.log("Resources:   chemverse://elements/periodic-table, chemverse://data/solubility-rules\n");
    process.exit(0);
  }

  console.error(`Unknown command: ${command}`);
  console.log(HELP_TEXT);
  process.exit(1);
}

run();
