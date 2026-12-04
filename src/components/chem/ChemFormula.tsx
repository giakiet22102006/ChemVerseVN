"use client";

import React, { useMemo } from "react";
import "katex/dist/katex.min.css";
import { renderChemFormulaHtml } from "@/lib/chem-formula";

export { renderChemFormulaHtml };

interface ChemFormulaProps {
  content: string;
  className?: string;
  block?: boolean;
}

/**
 * Component hiển thị công thức Hóa học & phương trình phản ứng chuẩn xác
 * sử dụng KaTeX kết hợp thư viện mở rộng \mhchem (\ce{...}).
 * CSS của KaTeX được import trực tiếp tại đây để Next.js code-split theo route,
 * tránh ép tải 10+ file font KaTeX trên trang chủ landing page.
 */
export function ChemFormula({ content, className = "", block = false }: ChemFormulaProps) {
  const renderedHtml = useMemo(() => renderChemFormulaHtml(content, block), [content, block]);

  if (block) {
    return (
      <div
        className={`chem-formula-block ${className}`.trim()}
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />
    );
  }

  return (
    <span
      className={`chem-formula-container ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
