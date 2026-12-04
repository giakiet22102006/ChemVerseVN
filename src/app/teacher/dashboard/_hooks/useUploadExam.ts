import React, { useCallback, useState } from "react";
import {
  ExamQuestionItem,
  PublishedExamSummary,
  SAMPLE_EXAM_TEXT,
  TextbookSeries,
  getErrorMessage,
  isTextbookSeries,
} from "../_types";

export function useUploadExam(onPublished: () => void) {
  const [uploadRawText, setUploadRawText] = useState("");
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadTitle, setUploadTitle] = useState(
    "Đề Khảo Sát Năng Lực Hóa Học THPT 2025"
  );
  const [uploadDesc, setUploadDesc] = useState(
    "Đề thi trắc nghiệm Hóa học cấu trúc 3 phần chuẩn Bộ Giáo dục & Đào tạo 2025"
  );
  const [uploadGrade, setUploadGrade] = useState<number>(12);
  const [uploadSeries, setUploadSeries] = useState<TextbookSeries>("KNTT");
  const [uploadDuration, setUploadDuration] = useState<number>(50);
  const [isParsing, setIsParsing] = useState(false);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [parseBanner, setParseBanner] = useState<string | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<ExamQuestionItem[]>([]);
  const [publishedExamResult, setPublishedExamResult] =
    useState<PublishedExamSummary | null>(null);

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploadFileName(file.name);
      setParseBanner(null);
      const lowerName = file.name.toLowerCase();

      if (
        lowerName.endsWith(".docx") ||
        lowerName.endsWith(".doc") ||
        lowerName.endsWith(".pdf")
      ) {
        setIsExtractingFile(true);
        try {
          const formData = new FormData();
          formData.append("file", file);
          const res = await fetch("/api/teacher/upload-exam", {
            method: "POST",
            body: formData,
          });
          const data: {
            ok?: boolean;
            rawText?: string;
            suggestedTitle?: string;
            suggestedGrade?: number;
            suggestedSeries?: string;
            durationMinutes?: number;
            error?: string;
          } = await res.json();

          if (data.ok && data.rawText) {
            setUploadRawText(data.rawText);
            if (data.suggestedTitle) setUploadTitle(data.suggestedTitle);
            if (data.suggestedGrade) setUploadGrade(data.suggestedGrade);
            if (data.suggestedSeries && isTextbookSeries(data.suggestedSeries)) {
              setUploadSeries(data.suggestedSeries);
            }
            if (data.durationMinutes) setUploadDuration(data.durationMinutes);
            setParseBanner(
              `Đã đọc thành công ${data.rawText.length} ký tự từ file ${file.name}. Bấm nút "Phân Tích Cấu Trúc Đề Thi" bên dưới để trích xuất câu hỏi.`
            );
          } else {
            alert(
              "Lỗi trích xuất file: " + (data.error || "Không thể đọc nội dung file")
            );
          }
        } catch (err: unknown) {
          alert(`Lỗi kết nối khi trích xuất file: ${getErrorMessage(err)}`);
        } finally {
          setIsExtractingFile(false);
          e.target.value = "";
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const content = typeof ev.target?.result === "string" ? ev.target.result : "";
        if (content) {
          setUploadRawText(content);
          setParseBanner(
            `Đã nạp file văn bản ${file.name} (${content.length} ký tự).`
          );
        }
      };
      reader.readAsText(file, "UTF-8");
      e.target.value = "";
    },
    []
  );

  const handleLoadSample = useCallback(() => {
    setUploadFileName("Mau_De_Thi_THPT_2025.txt");
    setUploadTitle(
      "Đề Thi Thử Hóa Học THPT 2025 — Chuyên Đề Ester & Hóa Học Hữu Cơ"
    );
    setUploadRawText(SAMPLE_EXAM_TEXT);
    setParseBanner(
      "Đã nạp đề mẫu chuẩn Bộ GD&ĐT 2025. Hãy bấm 'Phân Tích Cấu Trúc Đề Thi' bên dưới."
    );
  }, []);

  const handleClearUpload = useCallback(() => {
    setUploadRawText("");
    setUploadFileName("");
    setParseBanner(null);
  }, []);

  const handleParseExam = useCallback(async () => {
    if (!uploadRawText.trim()) {
      alert(
        "Vui lòng chọn file hoặc dán nội dung đề thi trước khi bấm phân tích."
      );
      return;
    }
    setIsParsing(true);
    setPublishedExamResult(null);
    setParseBanner(null);
    setParseWarnings([]);
    try {
      const res = await fetch("/api/teacher/upload-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "parse", rawText: uploadRawText }),
      });
      const json: {
        ok?: boolean;
        questions?: ExamQuestionItem[];
        suggestedTitle?: string;
        title?: string;
        suggestedGrade?: number;
        grade?: number;
        suggestedSeries?: string;
        textbookSeries?: string;
        durationMinutes?: number;
        warnings?: string[];
        parsedVia?: string;
        missingAnswerCount?: number;
        error?: string;
      } = await res.json();

      if (json.ok) {
        setParsedQuestions(Array.isArray(json.questions) ? json.questions : []);
        if (json.suggestedTitle || json.title) {
          setUploadTitle(json.suggestedTitle || json.title || "");
        }
        if (json.suggestedGrade || json.grade) {
          setUploadGrade(json.suggestedGrade || json.grade || 12);
        }
        const seriesCandidate = json.suggestedSeries || json.textbookSeries;
        if (seriesCandidate && isTextbookSeries(seriesCandidate)) {
          setUploadSeries(seriesCandidate);
        }
        if (json.durationMinutes) setUploadDuration(json.durationMinutes);
        setParseWarnings(Array.isArray(json.warnings) ? json.warnings : []);

        const engineLabel =
          json.parsedVia === "GEMINI_AI"
            ? "Trí tuệ nhân tạo Gemini AI"
            : json.parsedVia === "JSON_DIRECT"
            ? "Định dạng JSON có sẵn"
            : "Bộ phân tích thông minh chuẩn Bộ GD&ĐT 2025";
        const missingNote =
          (json.missingAnswerCount || 0) > 0
            ? ` ⚠️ Lưu ý: Có ${json.missingAnswerCount} câu hỏi chưa có đáp án chuẩn trong file nguồn, vui lòng kiểm tra và bổ sung.`
            : "";
        setParseBanner(
          `Thành công! Đã trích xuất ${json.questions?.length || 0} câu hỏi bằng ${engineLabel}.${missingNote}`
        );
      } else {
        alert("Lỗi phân tích đề thi: " + (json.error || "Không xác định"));
      }
    } catch (err: unknown) {
      alert(`Lỗi kết nối máy chủ: ${getErrorMessage(err)}`);
    } finally {
      setIsParsing(false);
    }
  }, [uploadRawText]);

  const handlePublishExam = useCallback(async () => {
    if (parsedQuestions.length === 0) {
      alert(
        "Vui lòng phân tích đề thi để trích xuất ít nhất 1 câu hỏi trước khi xuất bản."
      );
      return;
    }
    setIsPublishing(true);
    try {
      const res = await fetch("/api/teacher/upload-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          title: uploadTitle,
          description: uploadDesc,
          grade: uploadGrade,
          textbookSeries: uploadSeries,
          durationMinutes: uploadDuration,
          questions: parsedQuestions,
        }),
      });
      const json: {
        ok?: boolean;
        exam?: PublishedExamSummary;
        error?: string;
      } = await res.json();
      if (json.ok && json.exam) {
        setPublishedExamResult(json.exam);
        onPublished();
      } else {
        alert("Lỗi xuất bản đề thi: " + (json.error || "Không xác định"));
      }
    } catch (err: unknown) {
      alert(`Lỗi kết nối: ${getErrorMessage(err)}`);
    } finally {
      setIsPublishing(false);
    }
  }, [
    onPublished,
    parsedQuestions,
    uploadDesc,
    uploadDuration,
    uploadGrade,
    uploadSeries,
    uploadTitle,
  ]);

  return {
    uploadRawText,
    setUploadRawText,
    uploadFileName,
    uploadTitle,
    setUploadTitle,
    uploadDesc,
    setUploadDesc,
    uploadGrade,
    setUploadGrade,
    uploadSeries,
    setUploadSeries,
    uploadDuration,
    setUploadDuration,
    isParsing,
    isExtractingFile,
    parseBanner,
    parseWarnings,
    isPublishing,
    parsedQuestions,
    publishedExamResult,
    handleFileUpload,
    handleLoadSample,
    handleClearUpload,
    handleParseExam,
    handlePublishExam,
  };
}
