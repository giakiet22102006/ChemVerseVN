"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import {
  buildImportedCredentialsCsv,
  buildSampleRosterCsv,
  CsvImportRowIssue,
  ImportedCredentialRow,
} from "@/lib/csv-student-import";
import {
  ClassroomDetailInfo,
  CsvImportResponseState,
  triggerClientCsvDownload,
} from "./types";

interface CsvRosterImportModalProps {
  classroomId: string;
  classroom: ClassroomDetailInfo;
  onClose: () => void;
  onImported: (toastMessage: string) => void;
}

export function CsvRosterImportModal({
  classroomId,
  classroom,
  onClose,
  onImported,
}: CsvRosterImportModalProps) {
  const [csvInputText, setCsvInputText] = useState("");
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvImportError, setCsvImportError] = useState<string | null>(null);
  const [csvImportResult, setCsvImportResult] = useState<CsvImportResponseState | null>(null);
  const [hasDownloadedCredentials, setHasDownloadedCredentials] = useState(false);

  const handleClose = () => {
    if (
      csvImportResult &&
      csvImportResult.credentials.length > 0 &&
      !hasDownloadedCredentials &&
      !confirm(
        "Bạn chưa tải danh sách mật khẩu tạm (.csv). Mật khẩu chỉ được hiển thị duy nhất một lần — bạn có chắc chắn muốn đóng cửa sổ này?"
      )
    ) {
      return;
    }
    onClose();
  };

  const handleDownloadSampleRosterCsv = () => {
    triggerClientCsvDownload("chemverse-danh-sach-lop-mau.csv", buildSampleRosterCsv());
  };

  const handleDownloadTempCredentialsCsv = () => {
    if (!csvImportResult || csvImportResult.credentials.length === 0) return;
    const code = classroom.classCode || "LOP";
    triggerClientCsvDownload(
      `chemverse-mat-khau-tam-${code}.csv`,
      buildImportedCredentialsCsv(csvImportResult.credentials)
    );
    setHasDownloadedCredentials(true);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setCsvImportError("Dung lượng file CSV vượt quá giới hạn 2MB.");
      e.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      setCsvFileName(file.name);
      setCsvInputText(text);
      setCsvImportError(null);
    } catch {
      setCsvImportError("Không thể đọc nội dung file đã chọn.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmitCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroomId || !csvInputText.trim()) return;
    setImportingCsv(true);
    setCsvImportError(null);

    try {
      const res = await fetch(`/api/classrooms/${classroomId}/members/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: csvInputText }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        summary?: CsvImportResponseState["summary"];
        credentials?: ImportedCredentialRow[];
        skipped?: CsvImportRowIssue[];
        errors?: CsvImportRowIssue[];
      };
      if (!res.ok || !json.ok || !json.summary) {
        setCsvImportError(json.error || "Không thể nhập danh sách CSV.");
        return;
      }

      setCsvImportResult({
        summary: json.summary,
        credentials: json.credentials || [],
        skipped: json.skipped || [],
        errors: json.errors || [],
      });
      setHasDownloadedCredentials(false);
      onImported(
        json.message ||
          `Đã nhập danh sách CSV: Tạo mới ${json.summary.createdCount || 0}, ghép lớp ${json.summary.linkedCount || 0}.`
      );
    } catch {
      setCsvImportError("Lỗi kết nối máy chủ khi nhập danh sách CSV.");
    } finally {
      setImportingCsv(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-roster-import-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0A0F1D] border border-slate-800 shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <h3
              id="csv-roster-import-title"
              className="text-base font-black text-white flex items-center gap-2"
            >
              <FileSpreadsheet className="w-5 h-5 text-[#00F5D4] shrink-0" />
              <span>Nhập danh sách CSV — {classroom.name}</span>
            </h3>
            <p className="text-xs text-slate-400">
              Khởi tạo và duyệt tối đa 200 học sinh/lần vào lớp mã{" "}
              <span className="font-mono font-bold text-[#00F5D4]">{classroom.classCode}</span>. Tự
              động nhận diện dấu phẩy (,) hoặc chấm phẩy (;) từ Excel.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmitCsvImport} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSampleRosterCsv}
                className="h-9 px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5 text-[#00F5D4]" />
                <span>Tải file CSV mẫu</span>
              </button>

              <label className="h-9 px-3.5 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition">
                <Upload className="w-3.5 h-3.5" />
                <span>Chọn file .csv / .txt</span>
                <input
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {csvFileName && (
              <span className="text-[11px] font-mono text-emerald-300 truncate max-w-[220px]">
                Đã nạp: {csvFileName}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              Nội dung CSV (có thể dán trực tiếp từ Excel hoặc chỉnh sửa trước khi nhập)
            </label>
            <textarea
              rows={7}
              value={csvInputText}
              onChange={(e) => setCsvInputText(e.target.value)}
              placeholder={
                "fullName,email,school,phoneNumber,password\nNguyễn Minh Khôi,khoi.nguyen12a1@gmail.com,THPT Chu Văn An,0912345678,\nTrần Bảo Trâm,tram.tnb@thpt-chuyen.edu.vn,THPT Chuyên,,"
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-100 focus:border-[#00F5D4] focus:outline-none leading-relaxed"
            />
            <p className="text-[11px] text-slate-400">
              Cột bắt buộc: <code className="text-slate-200">fullName</code> (hoặc{" "}
              <code className="text-slate-200">ho_ten</code>) và{" "}
              <code className="text-slate-200">email</code> (hỗ trợ cả{" "}
              <code className="text-slate-200">@gmail.com</code> và email trường{" "}
              <code className="text-slate-200">.edu.vn</code>). Để trống cột{" "}
              <code className="text-slate-200">password</code> để hệ thống tự sinh mật khẩu tạm{" "}
              <code className="text-slate-200">Chem@...</code>.
            </p>
          </div>

          {csvImportError && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{csvImportError}</span>
            </div>
          )}

          {csvImportResult && (
            <div className="space-y-4 p-4 rounded-2xl bg-slate-900/95 border border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
                <span>
                  Kết quả xử lý ({csvImportResult.summary.totalRows} dòng dữ liệu):
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Tạo tài khoản mới</div>
                  <div className="text-lg font-black text-[#00F5D4] mt-0.5">
                    {csvImportResult.summary.createdCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Ghép HS đã có TK</div>
                  <div className="text-lg font-black text-emerald-400 mt-0.5">
                    {csvImportResult.summary.linkedCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Bỏ qua (GV / trùng)</div>
                  <div className="text-lg font-black text-amber-300 mt-0.5">
                    {csvImportResult.summary.skippedCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Lỗi định dạng</div>
                  <div className="text-lg font-black text-rose-400 mt-0.5">
                    {csvImportResult.summary.errorCount}
                  </div>
                </div>
              </div>

              {csvImportResult.credentials.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/40 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 max-w-md">
                      <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Lưu ngay mật khẩu tạm thời (chỉ hiển thị 1 lần duy nhất)</span>
                      </div>
                      <p className="text-[11px] text-amber-100/80 leading-relaxed">
                        Hệ thống đã băm mật khẩu một chiều (bcrypt). Vui lòng tải file CSV mật
                        khẩu tạm dưới đây để phát cho học sinh đăng nhập và đổi mật khẩu.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadTempCredentialsCsv}
                      className="h-10 px-4 rounded-xl bg-[#00F5D4] text-slate-950 font-black text-xs inline-flex items-center gap-1.5 hover:brightness-110 transition cursor-pointer shrink-0"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Tải danh sách mật khẩu tạm (.csv)</span>
                    </button>
                  </div>

                  <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 px-3">Họ và Tên</th>
                          <th className="py-2 px-3">Email</th>
                          <th className="py-2 px-3">Mật khẩu tạm</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {csvImportResult.credentials.map((cred) => (
                          <tr key={cred.email}>
                            <td className="py-2 px-3 text-white font-semibold">{cred.fullName}</td>
                            <td className="py-2 px-3 text-slate-300 font-mono">{cred.email}</td>
                            <td className="py-2 px-3 text-[#00F5D4] font-mono font-bold">
                              {cred.tempPassword}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {(csvImportResult.skipped.length > 0 || csvImportResult.errors.length > 0) && (
                <div className="max-h-36 overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-[11px]">
                  {csvImportResult.skipped.map((item, idx) => (
                    <div key={`skip-${idx}`} className="text-amber-300">
                      • Dòng {item.rowNumber} ({item.email || item.fullName}): Bỏ qua — {item.reason}
                    </div>
                  ))}
                  {csvImportResult.errors.map((item, idx) => (
                    <div key={`err-${idx}`} className="text-rose-300">
                      • Dòng {item.rowNumber} ({item.email || item.fullName || "trống"}): Lỗi —{" "}
                      {item.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer transition"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={importingCsv || !csvInputText.trim()}
              className="h-10 px-5 rounded-xl bg-[#00F5D4] text-slate-950 text-xs font-bold hover:brightness-110 transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>{importingCsv ? "Đang nhập danh sách..." : "Thực Hiện Nhập CSV"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
