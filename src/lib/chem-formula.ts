import katex from "katex";
import "katex/contrib/mhchem";

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Chuẩn hóa và render công thức Hóa học KaTeX/mhchem + Markdown rút gọn thành HTML an toàn.
 * Tách khỏi component UI (không import CSS) để các unit test Node/tsx chạy trực tiếp
 * và Next.js chỉ đóng gói `katex.min.css` trên những route thật sự mount `ChemFormula`.
 */
export function renderChemFormulaHtml(text: string, block = false): string {
  if (!text) return "";

  const sanitizedInput = text.replace(/[\uE000\uE001]/g, "");
  const raw = sanitizedInput.trim();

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

  const formatFallbackText = (tex: string) =>
    escapeHtml(
      tex
        .replace(/\\ce\{([^}]+)\}/g, "$1")
        .replace(/\\text\{([^}]+)\}/g, "$1")
        .replace(/\\mathrm\{([^}]+)\}/g, "$1")
        .replace(/[{}]/g, "")
    );

  const safeRender = (tex: string, isBlock: boolean) => {
    try {
      const out = katex.renderToString(normalizeChemTex(tex), {
        displayMode: isBlock,
        throwOnError: false,
        strict: false,
        trust: false,
      });
      if (out.includes("katex-error")) {
        // Fallback an toàn: Escape HTML trước khi bọc span
        return `<span class="font-sans font-semibold">${formatFallbackText(tex)}</span>`;
      }
      return out;
    } catch {
      return `<span class="font-sans font-semibold">${formatFallbackText(tex)}</span>`;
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
  // 1) Tách fenced code block ```...``` trước để không bị parse nhầm KaTeX ($), bold/italic hay list
  const codeBlocks: string[] = [];
  const withCodePlaceholders = sanitizedInput.replace(
    /```(?:[a-zA-Z0-9_-]+[ \t]*\r?\n|\r?\n)?([\s\S]*?)```/g,
    (_, code: string) => {
      const escapedCode = escapeHtml(code.replace(/\r?\n$/, ""));
      const idx = codeBlocks.length;
      codeBlocks.push(
        `<pre class="surface-optical text-optical-ink font-code border border-line-strong p-3 my-2 rounded-xl overflow-x-auto text-xs"><code>${escapedCode}</code></pre>`
      );
      return `\n\uE000CODE${idx}\uE001\n`;
    }
  );

  // 2) Tách và render công thức thành placeholder PUA trước để Markdown (**bold**, *italic*) bọc được cả inline math
  const tokenRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
  const mathHtmls: string[] = [];
  const withPlaceholders = withCodePlaceholders.replace(tokenRegex, (match) => {
    const isDisplay = match.startsWith("$$") && match.endsWith("$$");
    const tex = isDisplay ? match.slice(2, -2).trim() : match.slice(1, -1).trim();
    const idx = mathHtmls.length;
    mathHtmls.push(safeRender(tex, isDisplay));
    return `\uE000MATH${idx}\uE001`;
  });

  // 3) Escape toàn bộ ký tự HTML (& < > " ') trước khi parse Markdown
  const escapedText = escapeHtml(withPlaceholders);

  const sanitizeUrl = (rawUrl: string): string | null => {
    const url = rawUrl.trim();
    if (!url || /[\s\x00-\x1f]/.test(url)) return null;
    const isInternal = url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\");
    const isExternal = /^https?:\/\//i.test(url);
    if (!isInternal && !isExternal) return null;
    return url.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };

  const formatEmphasis = (input: string) =>
    input
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>')
      .replace(/(?<!\*)\*(?!\s|\*)([^*\n]+?)(?<!\s)\*(?!\*)/g, '<em class="italic opacity-95">$1</em>');

  const formatInline = (line: string) => {
    const inlineCodes: string[] = [];
    const withInlineCode = line.replace(/`([^`\n]+)`/g, (_, code: string) => {
      const idx = inlineCodes.length;
      inlineCodes.push(
        `<code class="px-1.5 py-0.5 rounded bg-subtle text-ink border border-line font-code text-[0.9em]">${code}</code>`
      );
      return `\uE000ICODE${idx}\uE001`;
    });

    const links: string[] = [];
    const withLinks = withInlineCode.replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      (_, rawLabel: string, rawUrl: string) => {
        const safeHref = sanitizeUrl(rawUrl);
        const labelHtml = formatEmphasis(rawLabel);
        if (!safeHref) return labelHtml;
        const isInternal = safeHref.startsWith("/") && !safeHref.startsWith("//");
        const anchor = isInternal
          ? `<a href="${safeHref}" class="inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded-lg bg-accent-soft border border-accent/25 text-accent-ink font-semibold hover:bg-accent/15 transition-colors underline-offset-2">${labelHtml}</a>`
          : `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="text-accent hover:text-accent-hover underline underline-offset-2 transition-colors">${labelHtml}</a>`;
        const idx = links.length;
        links.push(anchor);
        return `\uE000LINK${idx}\uE001`;
      }
    );

    return formatEmphasis(withLinks)
      .replace(/\uE000LINK(\d+)\uE001/g, (_, i) => links[Number(i)] ?? "")
      .replace(/\uE000ICODE(\d+)\uE001/g, (_, i) => inlineCodes[Number(i)] ?? "");
  };

  // 4) Parse theo từng dòng (headings, bullet/numbered list, code block, đoạn văn)
  const lines = escapedText.split(/\r?\n/);
  const blocks: Array<{ type: "html" | "text"; content: string }> = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];
  let textBuffer: string[] = [];

  const flushText = () => {
    if (textBuffer.length > 0) {
      blocks.push({ type: "text", content: textBuffer.join("<br/>") });
      textBuffer = [];
    }
  };

  const flushList = () => {
    if (listType && listItems.length > 0) {
      const cls =
        listType === "ul"
          ? "list-disc pl-5 my-1.5 space-y-1"
          : "list-decimal pl-5 my-1.5 space-y-1";
      blocks.push({ type: "html", content: `<${listType} class="${cls}">${listItems.join("")}</${listType}>` });
    }
    listType = null;
    listItems = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^\uE000CODE\d+\uE001$/.test(trimmed)) {
      flushText();
      flushList();
      blocks.push({ type: "html", content: trimmed });
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushText();
      flushList();
      blocks.push({
        type: "html",
        content: `<div class="font-bold mt-2 mb-1">${formatInline(headingMatch[2])}</div>`,
      });
      continue;
    }

    const ulMatch = line.match(/^\s*[-*]\s+(.+)$/);
    if (ulMatch) {
      flushText();
      if (listType !== "ul") {
        flushList();
        listType = "ul";
      }
      listItems.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (olMatch) {
      flushText();
      if (listType !== "ol") {
        flushList();
        listType = "ol";
      }
      listItems.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    if (trimmed === "") {
      flushList();
      if (textBuffer.length > 0) {
        flushText();
        blocks.push({ type: "html", content: '<div class="h-1.5"></div>' });
      }
      continue;
    }

    flushList();
    textBuffer.push(formatInline(line));
  }

  flushText();
  flushList();

  // Trim trailing spacer div if any
  if (blocks.length > 0 && blocks[blocks.length - 1].content === '<div class="h-1.5"></div>') {
    blocks.pop();
  }

  const formattedText = blocks.map((b) => b.content).join("");

  return formattedText
    .replace(/\uE000CODE(\d+)\uE001/g, (_, i) => codeBlocks[Number(i)] ?? "")
    .replace(/\uE000MATH(\d+)\uE001/g, (_, i) => mathHtmls[Number(i)] ?? "");
}
