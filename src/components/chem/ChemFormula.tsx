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
      // Thay thế ký hiệu nhiệt độ thông thường sang KaTeX
      t = t.replace(/\[t°\]/g, "[t^\\circ]");
      t = t.replace(/t°/g, "t^\\circ");
      return t;
    };

    // Trường hợp 1: Chuỗi bắt đầu trực tiếp bằng \ce{...} không có dấu bao $
    if (raw.startsWith("\\ce{") && !raw.includes("$")) {
      try {
        return katex.renderToString(normalizeChemTex(raw), {
          displayMode: block,
          throwOnError: false,
          strict: false,
        });
      } catch {
        return raw;
      }
    }

    // Trường hợp 2: Chuỗi là công thức dạng $$...$$ hoặc $...$
    if ((raw.startsWith("$$") && raw.endsWith("$$")) || (raw.startsWith("$") && raw.endsWith("$"))) {
      const isDisplay = raw.startsWith("$$") || block;
      const inner = raw.startsWith("$$") ? raw.slice(2, -2).trim() : raw.slice(1, -1).trim();
      try {
        return katex.renderToString(normalizeChemTex(inner), {
          displayMode: isDisplay,
          throwOnError: false,
          strict: false,
        });
      } catch {
        return raw;
      }
    }

    // Trường hợp 3: Chuỗi hỗn hợp chứa văn bản thường kèm các khối $$...$$ hoặc $...$
    const tokenRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
    const parts = content.split(tokenRegex);

    return parts
      .map((part) => {
        if (part.startsWith("$$") && part.endsWith("$$")) {
          const tex = part.slice(2, -2).trim();
          try {
            return katex.renderToString(normalizeChemTex(tex), {
              displayMode: true,
              throwOnError: false,
              strict: false,
            });
          } catch {
            return part;
          }
        }
        if (part.startsWith("$") && part.endsWith("$")) {
          const tex = part.slice(1, -1).trim();
          try {
            return katex.renderToString(normalizeChemTex(tex), {
              displayMode: false,
              throwOnError: false,
              strict: false,
            });
          } catch {
            return part;
          }
        }
        // Text thông thường
        return part
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\*\*(.+?)\*\*/g, "<strong class='text-white font-semibold'>$1</strong>")
          .replace(/\n/g, "<br/>");
      })
      .join("");
  }, [content, block]);

  return (
    <span
      className={`chem-formula-container inline-block align-middle font-normal ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
