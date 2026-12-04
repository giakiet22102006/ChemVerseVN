interface PdfParserInstance {
  load(): Promise<void>;
  getText(): Promise<string>;
}

type PdfParserConstructor = new (buf: Buffer) => PdfParserInstance;

interface PdfParseModuleShape {
  PDFParse?: PdfParserConstructor;
  default?: { PDFParse?: PdfParserConstructor } | PdfParserConstructor;
}

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

/**
 * Trích xuất nội dung văn bản thuần túy từ Buffer của file upload (.docx, .pdf, .txt, .json)
 * Từ chối định dạng Word nhị phân cũ (.doc / OLE2 0xD0 0xCF 0x11 0xE0) để tránh rơi về UTF-8 rác.
 */
export async function extractTextFromFile(buffer: Buffer, fileName: string): Promise<string> {
  const lowerName = fileName.toLowerCase().trim();

  const hasOle2Signature =
    buffer.length >= 4 &&
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0;

  if (hasOle2Signature || lowerName.endsWith(".doc")) {
    throw new Error(
      "Định dạng Word cũ (.doc / binary OLE2) không được hỗ trợ. Vui lòng mở file và lưu lại dưới dạng .docx hoặc .pdf trước khi tải lên."
    );
  }

  // 1. File Microsoft Word (.docx)
  if (lowerName.endsWith(".docx")) {
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    } catch (docxErr: unknown) {
      throw new Error(
        `Không thể đọc file .docx (${getErrorMessage(docxErr, "lỗi cấu trúc file")}). Vui lòng lưu lại file dưới dạng .docx chuẩn hoặc .pdf.`
      );
    }
  }

  // 2. File PDF (.pdf)
  if (lowerName.endsWith(".pdf")) {
    try {
      const pdfModule = (await import("pdf-parse")) as unknown as PdfParseModuleShape;
      const defaultExport = pdfModule.default;
      const PDFParse: PdfParserConstructor | null =
        pdfModule.PDFParse ||
        (defaultExport && typeof defaultExport === "object" ? defaultExport.PDFParse : undefined) ||
        (typeof defaultExport === "function" ? defaultExport : null);
      if (PDFParse) {
        const parser = new PDFParse(buffer);
        await parser.load();
        const text = await parser.getText();
        if (text && text.trim().length > 0) return text;
      }
    } catch (pdfErr: unknown) {
      throw new Error(
        `Không thể trích xuất văn bản từ file .pdf (${getErrorMessage(pdfErr, "file bị lỗi hoặc mã hóa")}).`
      );
    }
    throw new Error("File .pdf không chứa văn bản có thể đọc (có thể là ảnh scan).");
  }

  // 3. File văn bản thuần (.txt, .json, .csv...)
  return buffer.toString("utf-8");
}
