"use client";

import React, { useMemo } from "react";
import katex from "katex";
import "katex/contrib/mhchem";

interface ChemFormulaProps {
  content: string;
  className?: string;
  block?: boolean;
}

/**
 * Component hiển thị công thức Hóa học & phương trình phản ứng chuẩn xác
 * sử dụng KaTeX kết hợp thư viện mở rộng \mhchem (\ce{...}).
 * Hỗ trợ các ký hiệu hóa học đặc thù:
 * - Điều kiện nhiệt độ: t°, t^\circ, \xrightarrow{t^\circ}
 * - Kết tủa: \downarrow, v
 * - Chất khí bay hơi: \uparrow, ^
 * - Mũi tên một chiều (->) và thuận nghịch (<=>, \rightleftharpoons)
 */
export function ChemFormula({ content, className = "", block = false }: ChemFormulaProps) {
  const renderedHtml = useMemo(() => {
    if (!content) return "";

    const raw = content.trim();

    // Chuẩn hóa một số ký hiệu phổ biến trước khi render
    const normalizeChemTex = (tex: string) => {
      let t = tex;
      // Khôi phục ký tự điều khiển JS bị lỗi escape khi lưu trong DB (VD: \text -> \t + ext)
      t = t.replace(/\t(?=(?:ext|imes|o|heta|au|riangle)\b)/g, "\\t");
      t = t.replace(/\f(?=(?:rac)\b)/g, "\\f");
      t = t.replace(/\r(?=(?:ightarrow|ightleftharpoons|ho)\b)/g, "\\r");
      t = t.replace(/\x08(?=(?:eta)\b)/g, "\\b");
      // Thay thế ký hiệu nhiệt độ thông thường sang KaTeX
      t = t.replace(/\[t°\]/g, "[t^\\circ]");
      t = t.replace(/t°/g, "t^\\circ");
      return t;
    };

    const safeRender = (tex: string, isBlock: boolean) => {
      try {
        const out = katex.renderToString(normalizeChemTex(tex), {
          displayMode: isBlock,
          throwOnError: false,
          strict: false,
        });
        if (out.includes("katex-error")) {
          // Fallback an toàn: Loại bỏ \ce{}, \text{} và hiển thị chuỗi chữ rõ ràng
          const cleanText = tex
            .replace(/\\ce\{([^}]+)\}/g, "$1")
            .replace(/\\text\{([^}]+)\}/g, "$1")
            .replace(/\\mathrm\{([^}]+)\}/g, "$1")
            .replace(/[{}]/g, "");
          return `<span class="inline-block font-sans font-semibold">${cleanText}</span>`;
        }
        return out;
      } catch {
        const cleanText = tex
          .replace(/\\ce\{([^}]+)\}/g, "$1")
          .replace(/\\text\{([^}]+)\}/g, "$1")
          .replace(/[{}]/g, "");
        return `<span class="inline-block font-sans font-semibold">${cleanText}</span>`;
      }
    };

    // Trường hợp 1: Chuỗi bắt đầu trực tiếp bằng \ce{...} không có dấu bao $
    if (raw.startsWith("\\ce{") && !raw.includes("$")) {
      return safeRender(raw, block);
    }

    // Trường hợp 2: Chuỗi là một công thức duy nhất dạng $$...$$ hoặc $...$
    if (raw.startsWith("$$") && raw.endsWith("$$") && raw.length > 4 && !raw.slice(2, -2).includes("$$")) {
      return safeRender(raw.slice(2, -2).trim(), true);
    }
    if (
      raw.startsWith("$") &&
      !raw.startsWith("$$") &&
      raw.endsWith("$") &&
      raw.length > 2 &&
      !raw.slice(1, -1).includes("$")
    ) {
      return safeRender(raw.slice(1, -1).trim(), block);
    }

    // Trường hợp 3: Chuỗi hỗn hợp chứa văn bản thường kèm các khối $$...$$ hoặc $...$
    // Tách và render công thức thành placeholder PUA trước để Markdown (**bold**, *italic*) bọc được cả inline math
    const tokenRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
    const mathHtmls: string[] = [];
    const withPlaceholders = content.replace(tokenRegex, (match) => {
      const isDisplay = match.startsWith("$$") && match.endsWith("$$");
      const tex = isDisplay ? match.slice(2, -2).trim() : match.slice(1, -1).trim();
      const idx = mathHtmls.length;
      mathHtmls.push(safeRender(tex, isDisplay));
      return `\uE000MATH${idx}\uE001`;
    });

    const formattedText = withPlaceholders
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
      .replace(/(?<!\*)\*(?!\s|\*)([^*\n]+?)(?<!\s)\*(?!\*)/g, '<em class="text-cyan-200 italic">$1</em>')
      .replace(/`([^`\n]+)`/g, '<code class="px-1 py-0.5 rounded bg-slate-800/80 font-mono text-cyan-300 text-[0.9em]">$1</code>')
      .replace(/\n/g, "<br/>");

    return formattedText.replace(/\uE000MATH(\d+)\uE001/g, (_, i) => mathHtmls[Number(i)] ?? "");
  }, [content, block]);

  return (
    <span
      className={`chem-formula-container inline-block align-middle font-normal ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
