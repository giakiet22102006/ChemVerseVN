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
    <div className="space-y-8 animate-fadeIn">
      {/* Banner thông báo khi vừa xuất bản thành công */}
      {publishedExamResult && (
        <div className="p-6 rounded-3xl bg-emerald-500/15 border-2 border-emerald-500/50 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-black text-white">
                  🎉 Xuất Bản Đề Thi Thành Công Cho Học Sinh!
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Đề thi <strong>{publishedExamResult.title}</strong> (Mã đề:{" "}
                  <span className="font-mono text-[#00F5D4] font-bold">
                    {publishedExamResult.code}
                  </span>
                  ) gồm <strong>{publishedExamResult.questionCount} câu hỏi</strong> đã
                  được mở trên hệ thống. Học sinh có thể làm online ngay.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onCopyShareLink(publishedExamResult.id)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Đã copy link!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#00F5D4]" />
                    <span>Copy Link Cho Học Sinh</span>
                  </>
                )}
              </button>

              <a
                href={`/student/exam/${publishedExamResult.id}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-[#00F5D4] hover:brightness-110 text-slate-950 text-xs font-black transition flex items-center gap-1.5 shadow"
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
          <section className="lab-glass-card rounded-3xl p-6 border border-emerald-500/35 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <UploadCloud className="w-5 h-5" />
                <span>Nạp File Hoặc Dán Nội Dung</span>
              </div>
              <button
                type="button"
                onClick={onLoadSample}
                className="text-[11px] text-[#00F5D4] hover:underline font-semibold cursor-pointer"
              >
                + Nạp đề mẫu chuẩn Bộ GD
              </button>
            </div>

            {/* File Upload Box */}
            <div className="relative border-2 border-dashed border-slate-700 hover:border-emerald-500/70 rounded-2xl p-6 text-center transition bg-slate-950/60 group">
              <input
                type="file"
                accept=".txt,.json,.docx,.doc,.pdf"
                onChange={onFileUpload}
                disabled={isExtractingFile}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
              />
              {isExtractingFile ? (
                <div className="space-y-2 py-2">
                  <RefreshCw className="w-8 h-8 mx-auto text-[#00F5D4] animate-spin" />
                  <div className="text-xs font-bold text-[#00F5D4]">
                    Đang đọc và trích xuất nội dung file {uploadFileName}...
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Xử lý an toàn trên máy chủ, không làm treo trình duyệt
                  </div>
                </div>
              ) : (
                <>
                  <FileUp className="w-10 h-10 mx-auto text-emerald-400 group-hover:scale-110 transition" />
                  <div className="text-xs font-bold text-white mt-2">
                    {uploadFileName ? (
                      <span className="text-emerald-400">{uploadFileName}</span>
                    ) : (
                      "Kéo thả hoặc bấm để chọn file đề thi"
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Hỗ trợ định dạng: <strong>.docx</strong>, <strong>.pdf</strong>,{" "}
                    <strong>.txt</strong>, <strong>.json</strong>
                  </div>
                </>
              )}
            </div>

            {/* Banner thông báo kết quả nạp / phân tích */}
            {parseBanner && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start gap-2.5 animate-fadeIn">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{parseBanner}</div>
              </div>
            )}

            {parseWarnings.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5 text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Cảnh báo thiếu đáp án ({parseWarnings.length} mục cần kiểm tra):
                  </span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-200/90 max-h-28 overflow-y-auto">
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
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>
                  Nội dung văn bản đề thi{" "}
                  {uploadRawText.length > 0 && (
                    <span className="text-slate-400 font-normal">
                      ({uploadRawText.length.toLocaleString()} ký tự)
                    </span>
                  )}
                  :
                </span>
                {uploadRawText.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearUpload}
                    className="text-[11px] text-rose-400 hover:underline cursor-pointer"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Nút bấm Phân tích */}
            <button
              type="button"
              disabled={isParsing || !uploadRawText.trim()}
              onClick={onParseExam}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isParsing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang phân tích cấu trúc đề thi bằng AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-purple-950" />
                  <span>Phân Tích Cấu Trúc Đề Thi Bằng AI</span>
                </>
              )}
            </button>
          </section>

          {/* Thông tin xuất bản */}
          <section className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#00F5D4]" />
              <span>Cài Đặt Đề Thi Cho Học Sinh</span>
            </h3>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Tiêu đề đề thi
              </label>
              <input
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => onChangeUploadTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Khối lớp
                </label>
                <select
                  value={uploadGrade}
                  onChange={(e) => onChangeUploadGrade(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                >
                  <option value={10}>Lớp 10 (GDPT 2018)</option>
                  <option value={11}>Lớp 11 (GDPT 2018)</option>
                  <option value={12}>Lớp 12 (Ôn THPT 2025)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Thời gian (phút)
                </label>
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={uploadDuration}
                  onChange={(e) => onChangeUploadDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Bộ sách giáo khoa
              </label>
              <select
                value={uploadSeries}
                onChange={(e) => {
                  if (isTextbookSeries(e.target.value)) {
                    onChangeUploadSeries(e.target.value);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="KNTT">Kết nối tri thức (KNTT)</option>
                <option value="CTST">Chân trời sáng tạo (CTST)</option>
                <option value="CD">Cánh diều (CD)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                Mô tả hướng dẫn làm bài
              </label>
              <textarea
                rows={2}
                value={uploadDesc}
                onChange={(e) => onChangeUploadDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="button"
              disabled={isPublishing || parsedQuestions.length === 0}
              onClick={onPublishExam}
              className="w-full py-3 rounded-2xl bg-[#00F5D4] hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg shadow-[#00F5D4]/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isPublishing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang xuất bản đề thi online...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Xuất Bản Đề Thi Cho Học Sinh Làm Online ({parsedQuestions.length} câu)
                  </span>
                </>
              )}
            </button>
          </section>
        </div>

        {/* KHỐI 2: XEM TRƯỚC DANH SÁCH CÂU HỎI ĐÃ TRÍCH XUẤT */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Xem Trước Câu Hỏi ({parsedQuestions.length} câu)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Hệ thống tự động phân loại chuẩn 3 phần theo định dạng đề thi Tốt nghiệp
                THPT 2025.
              </p>
            </div>
          </div>

          {parsedQuestions.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs space-y-3">
              <UploadCloud className="w-10 h-10 mx-auto text-slate-600" />
              <p>
                Chưa có câu hỏi nào. Vui lòng nạp file hoặc dán nội dung rồi bấm{" "}
                <strong className="text-[#00F5D4]">
                  &quot;Phân Tích Cấu Trúc Đề Thi Bằng AI&quot;
                </strong>{" "}
                hoặc{" "}
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="text-[#00F5D4] underline font-bold cursor-pointer"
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
                  className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
                    <span className="font-bold text-white flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-[11px] whitespace-nowrap">
                        Câu {q.orderIndex || idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-300">
                        {q.partNumber === 1
                          ? "Phần I: Trắc nghiệm 4 lựa chọn"
                          : q.partNumber === 2
                          ? "Phần II: Trắc nghiệm Đúng/Sai"
                          : "Phần III: Trả lời ngắn điền số"}
                      </span>
                    </span>
                    <span className="text-[11px] text-purple-400 font-semibold whitespace-nowrap">
                      {COGNITIVE_LEVEL_LABELS[q.cognitiveLevel] || q.cognitiveLevel}
                    </span>
                  </div>

                  <div className="text-slate-200 text-xs leading-relaxed font-medium overflow-x-auto max-w-full break-words">
                    <ChemFormula content={q.stem} />
                  </div>

                  {q.missingAnswerKey && (
                    <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[11px] text-amber-300 font-semibold">
                      ⚠️ Chưa tìm thấy đáp án chuẩn trong file nguồn — kiểm tra lại
                      trước hoặc sau khi xuất bản.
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
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200 font-bold"
                              : "bg-slate-950/60 border-slate-800 text-slate-300"
                          }`}
                        >
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-800 shrink-0">
                            {optKey}
                          </span>
                          <div className="text-[11px]">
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
                          className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between gap-3 text-[11px]"
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <span className="font-mono font-bold text-slate-400 shrink-0">
                              {st.key})
                            </span>
                            <div className="text-slate-300 min-w-0 break-words overflow-x-auto">
                              <ChemFormula content={st.text} />
                            </div>
                          </div>
                          <span
                            className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded font-black text-[10px] ${
                              st.isTrue
                                ? "bg-emerald-500/20 text-emerald-400"
                                : "bg-rose-500/20 text-rose-400"
                            }`}
                          >
                            {st.isTrue ? "ĐÚNG" : "SAI"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Value Phần III */}
                  {q.partNumber === 3 && (
                    <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs flex items-center justify-between">
                      <span className="text-slate-400">Đáp số chuẩn điền số:</span>
                      <span className="font-mono font-black text-sm text-[#00F5D4]">
                        {q.shortAnswerValue} {q.shortAnswerUnit}
                      </span>
                    </div>
                  )}

                  {q.explanation && (
                    <div className="text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 leading-relaxed">
                      <strong className="text-slate-300">Lời giải:</strong>{" "}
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
