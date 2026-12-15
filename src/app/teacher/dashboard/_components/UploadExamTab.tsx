"use client";

import React from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  FileUp,
  RefreshCw,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { ChemFormula } from "@/components/chem/ChemFormula";
import {
  COGNITIVE_LEVEL_LABELS,
  EditingExamState,
  ExamQuestionItem,
  PublishedExamSummary,
  TeacherExamSummary,
  TextbookSeries,
  isTextbookSeries,
} from "../_types";
import { MyExamsSection } from "./MyExamsSection";

interface UploadExamTabProps {
  uploadRawText: string;
  onChangeUploadRawText: (val: string) => void;
  uploadFileName: string;
  uploadTitle: string;
  onChangeUploadTitle: (val: string) => void;
  uploadDesc: string;
  onChangeUploadDesc: (val: string) => void;
  uploadGrade: number;
  onChangeUploadGrade: (val: number) => void;
  uploadSeries: TextbookSeries;
  onChangeUploadSeries: (val: TextbookSeries) => void;
  uploadDuration: number;
  onChangeUploadDuration: (val: number) => void;
  isParsing: boolean;
  isExtractingFile: boolean;
  parseBanner: string | null;
  parseWarnings: string[];
  isPublishing: boolean;
  parsedQuestions: ExamQuestionItem[];
  publishedExamResult: PublishedExamSummary | null;
  copiedLink: boolean;
  copiedExamId: string | null;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLoadSample: () => void;
  onClearUpload: () => void;
  onParseExam: () => void;
  onPublishExam: () => void;
  myExams: TeacherExamSummary[];
  loadingMyExams: boolean;
  myExamsError: string | null;
  onRefreshMyExams: () => void;
  onEditExam: (exam: EditingExamState) => void;
  onCopyShareLink: (examId: string) => void;
  onDeleteExam: (examId: string) => void;
}

export function UploadExamTab({
  uploadRawText,
  onChangeUploadRawText,
  uploadFileName,
  uploadTitle,
  onChangeUploadTitle,
  uploadDesc,
  onChangeUploadDesc,
  uploadGrade,
  onChangeUploadGrade,
  uploadSeries,
  onChangeUploadSeries,
  uploadDuration,
  onChangeUploadDuration,
  isParsing,
  isExtractingFile,
  parseBanner,
  parseWarnings,
  isPublishing,
  parsedQuestions,
  publishedExamResult,
  copiedLink,
  copiedExamId,
  onFileUpload,
  onLoadSample,
  onClearUpload,
  onParseExam,
  onPublishExam,
  myExams,
  loadingMyExams,
  myExamsError,
  onRefreshMyExams,
  onEditExam,
  onCopyShareLink,
  onDeleteExam,
}: UploadExamTabProps) {
  return (
    <div className="space-y-8 animate-panel-in">
      {/* Banner thông báo khi vừa xuất bản thành công */}
      {publishedExamResult && (
        <div className="p-6 rounded-3xl bg-success-soft border border-success/35 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-success shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  Xuất bản đề thi thành công cho học sinh
                </h3>
                <p className="text-sm text-ink-secondary mt-1">
                  Đề thi <strong className="text-ink font-semibold">{publishedExamResult.title}</strong> (Mã đề:{" "}
                  <span className="font-code text-accent-ink font-semibold">
                    {publishedExamResult.code}
                  </span>
                  ) gồm{" "}
                  <strong className="text-ink font-semibold tabular-nums">
                    {publishedExamResult.questionCount} câu hỏi
                  </strong>{" "}
                  đã được mở trên hệ thống. Học sinh có thể làm trực tuyến ngay.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onCopyShareLink(publishedExamResult.id)}
                className="btn-secondary !min-h-10 !py-2 !px-3.5 !text-xs"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-success" />
                    <span className="text-success-ink">Đã sao chép link</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-ink-muted" />
                    <span>Sao chép link học sinh</span>
                  </>
                )}
              </button>

              <a
                href={`/student/exam/${publishedExamResult.id}`}
                target="_blank"
                rel="noreferrer"
                className="btn-primary !min-h-10 !py-2 !px-4 !text-xs"
              >
                <span>Làm thử đề thi</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* KHỐI 1: FORM TẢI LÊN & CÀI ĐẶT ĐỀ THI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <section className="surface-card rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-ink font-display font-bold text-base">
                <UploadCloud className="w-5 h-5 text-accent" />
                <span>Nạp file hoặc dán nội dung</span>
              </div>
              <button
                type="button"
                onClick={onLoadSample}
                className="text-xs text-accent-ink hover:underline font-semibold cursor-pointer"
              >
                + Nạp đề mẫu Bộ GD&amp;ĐT
              </button>
            </div>

            {/* File Upload Box */}
            <div className="relative border-2 border-dashed border-line-strong hover:border-accent rounded-2xl p-6 text-center transition-colors bg-subtle/50 group">
              <input
                type="file"
                accept=".txt,.json,.docx,.doc,.pdf"
                onChange={onFileUpload}
                disabled={isExtractingFile}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
              />
              {isExtractingFile ? (
                <div className="space-y-2 py-2">
                  <RefreshCw className="w-8 h-8 mx-auto text-accent animate-spin" />
                  <div className="text-sm font-semibold text-accent-ink">
                    Đang đọc và trích xuất nội dung file {uploadFileName}...
                  </div>
                  <div className="text-xs text-ink-muted">
                    Xử lý an toàn trên máy chủ, không làm treo trình duyệt
                  </div>
                </div>
              ) : (
                <>
                  <FileUp className="w-9 h-9 mx-auto text-accent" />
                  <div className="text-sm font-semibold text-ink mt-2">
                    {uploadFileName ? (
                      <span className="text-accent-ink">{uploadFileName}</span>
                    ) : (
                      "Kéo thả hoặc bấm để chọn file đề thi"
                    )}
                  </div>
                  <div className="text-xs text-ink-muted mt-1">
                    Hỗ trợ định dạng: <strong className="text-ink-secondary">.docx</strong>,{" "}
                    <strong className="text-ink-secondary">.pdf</strong>,{" "}
                    <strong className="text-ink-secondary">.txt</strong>,{" "}
                    <strong className="text-ink-secondary">.json</strong>
                  </div>
                </>
              )}
            </div>

            {/* Banner thông báo kết quả nạp / phân tích */}
            {parseBanner && (
              <div className="p-3.5 rounded-2xl bg-success-soft border border-success/30 text-xs text-success-ink flex items-start gap-2.5 animate-panel-in">
                <Sparkles className="w-4 h-4 text-success shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{parseBanner}</div>
              </div>
            )}

            {parseWarnings.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-warning-soft border border-warning/30 text-xs text-warning-ink space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
                  <span className="tabular-nums">
                    Cảnh báo thiếu đáp án ({parseWarnings.length} mục cần kiểm tra)
                  </span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-xs max-h-28 overflow-y-auto">
                  {parseWarnings.slice(0, 8).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {parseWarnings.length > 8 && (
                    <li>...và {parseWarnings.length - 8} cảnh báo khác.</li>
                  )}
                </ul>
              </div>
            )}

            {/* Textarea nhập liệu */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm font-semibold text-ink">
                <span>
                  Nội dung văn bản đề thi{" "}
                  {uploadRawText.length > 0 && (
                    <span className="text-xs text-ink-muted font-normal tabular-nums">
                      ({uploadRawText.length.toLocaleString()} ký tự)
                    </span>
                  )}
                </span>
                {uploadRawText.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearUpload}
                    className="text-xs text-phenol-ink hover:underline cursor-pointer"
                  >
                    Xóa nội dung
                  </button>
                )}
              </div>
              <textarea
                rows={8}
                value={uploadRawText}
                onChange={(e) => onChangeUploadRawText(e.target.value)}
                placeholder="Dán nội dung đề thi (Ví dụ: Câu 1: ... A. ... B. ... C. ... D. ... Đáp án: A)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-xs text-ink placeholder:text-ink-muted font-code focus:outline-none focus:border-accent"
              />
            </div>

            {/* Nút bấm Phân tích */}
            <button
              type="button"
              disabled={isParsing || !uploadRawText.trim()}
              onClick={onParseExam}
              className="btn-secondary w-full !border-accent/40 !text-accent-ink hover:!bg-accent-soft"
            >
              {isParsing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang phân tích cấu trúc đề thi bằng AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-accent" />
                  <span>Phân tích cấu trúc đề thi bằng AI</span>
                </>
              )}
            </button>
          </section>

          {/* Thông tin xuất bản */}
          <section className="surface-card rounded-3xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-accent" />
              <span>Cài đặt đề thi cho học sinh</span>
            </h3>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-ink">
                Tiêu đề đề thi
              </label>
              <input
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => onChangeUploadTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-ink">
                  Khối lớp
                </label>
                <select
                  value={uploadGrade}
                  onChange={(e) => onChangeUploadGrade(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent"
                >
                  <option value={10}>Lớp 10 (GDPT 2018)</option>
                  <option value={11}>Lớp 11 (GDPT 2018)</option>
                  <option value={12}>Lớp 12 (Ôn THPT 2025)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-ink">
                  Thời gian (phút)
                </label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={uploadDuration}
                  onChange={(e) => onChangeUploadDuration(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink tabular-nums focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-ink">
                Bộ sách giáo khoa
              </label>
              <select
                value={uploadSeries}
                onChange={(e) => {
                  if (isTextbookSeries(e.target.value)) {
                    onChangeUploadSeries(e.target.value);
                  }
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent"
              >
                <option value="KNTT">Kết nối tri thức (KNTT)</option>
                <option value="CTST">Chân trời sáng tạo (CTST)</option>
                <option value="CD">Cánh diều (CD)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-ink">
                Mô tả hướng dẫn làm bài
              </label>
              <textarea
                rows={2}
                value={uploadDesc}
                onChange={(e) => onChangeUploadDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-sm text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <button
              type="button"
              disabled={isPublishing || parsedQuestions.length === 0}
              onClick={onPublishExam}
              className="btn-primary w-full"
            >
              {isPublishing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang xuất bản đề thi trực tuyến...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="tabular-nums">
                    Xuất bản đề thi ({parsedQuestions.length} câu)
                  </span>
                </>
              )}
            </button>
          </section>
        </div>

        {/* KHỐI 2: XEM TRƯỚC DANH SÁCH CÂU HỎI ĐÃ TRÍCH XUẤT */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <h3 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent" />
              <span className="tabular-nums">
                Xem trước câu hỏi ({parsedQuestions.length} câu)
              </span>
            </h3>
            <p className="text-sm text-ink-secondary mt-0.5">
              Hệ thống tự động phân loại chuẩn 3 phần theo định dạng đề thi Tốt nghiệp
              THPT 2025.
            </p>
          </div>

          {parsedQuestions.length === 0 ? (
            <div className="surface-card p-12 text-center text-ink-secondary text-sm space-y-3">
              <UploadCloud className="w-10 h-10 mx-auto text-ink-muted" />
              <p>
                Chưa có câu hỏi nào. Vui lòng nạp file hoặc dán nội dung rồi bấm{" "}
                <strong className="text-ink font-semibold">
                  &quot;Phân tích cấu trúc đề thi bằng AI&quot;
                </strong>{" "}
                hoặc{" "}
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="text-accent-ink hover:underline font-semibold cursor-pointer"
                >
                  nạp đề mẫu
                </button>
                .
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[750px] overflow-y-auto pr-1">
              {parsedQuestions.map((q, idx) => (
                <div
                  key={idx}
                  className="surface-card p-5 space-y-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-ink border border-accent/20 text-xs font-semibold whitespace-nowrap tabular-nums">
                        Câu {q.orderIndex || idx + 1}
                      </span>
                      <span className="text-xs font-medium text-ink-secondary">
                        {q.partNumber === 1
                          ? "Phần I: Trắc nghiệm 4 lựa chọn"
                          : q.partNumber === 2
                          ? "Phần II: Trắc nghiệm Đúng/Sai"
                          : "Phần III: Trả lời ngắn điền số"}
                      </span>
                    </span>
                    <span className="text-xs text-ink-muted font-medium whitespace-nowrap">
                      {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
                    </span>
                  </div>

                  <div className="text-ink text-sm leading-relaxed overflow-x-auto max-w-full break-words">
                    <ChemFormula content={q.stem} />
                  </div>

                  {q.missingAnswerKey && (
                    <div className="px-3 py-2 rounded-xl bg-warning-soft border border-warning/30 text-xs text-warning-ink font-medium flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                      <span>
                        Chưa tìm thấy đáp án chuẩn trong file nguồn — kiểm tra lại
                        trước hoặc sau khi xuất bản.
                      </span>
                    </div>
                  )}

                  {/* Options Phần I */}
                  {q.partNumber === 1 && q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {Object.entries(q.options).map(([optKey, optText]) => (
                        <div
                          key={optKey}
                          className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                            q.correctOption === optKey
                              ? "bg-success-soft border-success/40 text-success-ink font-semibold"
                              : "bg-subtle/60 border-line text-ink"
                          }`}
                        >
                          <span className="font-semibold px-1.5 py-0.5 rounded bg-surface border border-line text-accent-ink shrink-0">
                            {optKey}
                          </span>
                          <div className="pt-0.5">
                            <ChemFormula content={String(optText)} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Statements Phần II */}
                  {q.partNumber === 2 && Array.isArray(q.statements) && (
                    <div className="space-y-1.5 text-xs">
                      {q.statements.map((st, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-2.5 rounded-xl bg-subtle/60 border border-line flex items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <span className="font-semibold text-ink-secondary shrink-0">
                              {st.key})
                            </span>
                            <div className="text-ink min-w-0 break-words overflow-x-auto">
                              <ChemFormula content={st.text} />
                            </div>
                          </div>
                          <span
                            className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-md font-semibold text-xs border ${
                              st.isTrue
                                ? "bg-success-soft text-success-ink border-success/25"
                                : "bg-phenol-soft text-phenol-ink border-phenol/25"
                            }`}
                          >
                            {st.isTrue ? "Đúng" : "Sai"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Value Phần III */}
                  {q.partNumber === 3 && (
                    <div className="p-3 rounded-xl bg-subtle/60 border border-line text-xs flex items-center justify-between">
                      <span className="text-ink-secondary">Đáp số chuẩn điền số</span>
                      <span className="font-display font-bold text-sm text-accent-ink tabular-nums">
                        {q.shortAnswerValue} {q.shortAnswerUnit}
                      </span>
                    </div>
                  )}

                  {q.explanation && (
                    <div className="text-xs text-ink-secondary border-t border-line pt-2.5 leading-relaxed">
                      <strong className="text-ink font-semibold">Lời giải: </strong>
                      <ChemFormula content={q.explanation} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* KHỐI 3: DANH SÁCH ĐỀ THI DO BẠN QUẢN LÝ & XUẤT BẢN */}
      <MyExamsSection
        myExams={myExams}
        loadingMyExams={loadingMyExams}
        myExamsError={myExamsError}
        copiedExamId={copiedExamId}
        onRefresh={onRefreshMyExams}
        onEditExam={onEditExam}
        onCopyShareLink={onCopyShareLink}
        onDeleteExam={onDeleteExam}
      />
    </div>
  );
}
