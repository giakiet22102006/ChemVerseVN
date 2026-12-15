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
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex items-center justify-center p-4 animate-panel-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-roster-import-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-surface border border-line shadow-sm p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-line">
          <div className="space-y-1">
            <h3
              id="csv-roster-import-title"
              className="font-display text-lg font-bold text-ink flex items-center gap-2"
            >
              <FileSpreadsheet className="w-5 h-5 text-accent shrink-0" />
              <span>Nhập danh sách CSV — {classroom.name}</span>
            </h3>
            <p className="text-xs text-ink-secondary">
              Khởi tạo và duyệt tối đa 200 học sinh/lần vào lớp mã{" "}
              <span className="font-code font-semibold text-accent-ink">{classroom.classCode}</span>. Tự
              động nhận diện dấu phẩy (,) hoặc chấm phẩy (;) từ Excel.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
            title="Đóng cửa sổ"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmitCsvImport} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl bg-subtle border border-line">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSampleRosterCsv}
                className="btn-secondary !min-h-9 !py-1.5 !px-3.5 !text-xs"
              >
                <Download className="w-3.5 h-3.5 text-accent" />
                <span>Tải file CSV mẫu</span>
              </button>

              <label className="h-9 px-3.5 rounded-xl bg-accent-soft hover:bg-accent/15 border border-accent/25 text-accent-ink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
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
              <span className="text-xs font-code text-success-ink truncate max-w-[220px]">
                Đã nạp: {csvFileName}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">
              Nội dung CSV (có thể dán trực tiếp từ Excel hoặc chỉnh sửa trước khi nhập)
            </label>
            <textarea
              rows={7}
              value={csvInputText}
              onChange={(e) => setCsvInputText(e.target.value)}
              placeholder={
                "fullName,email,school,phoneNumber,password\nNguyễn Minh Khôi,khoi.nguyen12a1@gmail.com,THPT Chu Văn An,0912345678,\nTrần Bảo Trâm,tram.tnb@thpt-chuyen.edu.vn,THPT Chuyên,,"
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line-strong text-xs font-code text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none leading-relaxed"
            />
            <p className="text-xs text-ink-secondary">
              Cột bắt buộc: <code className="px-1 py-0.5 rounded bg-subtle text-ink">fullName</code> (hoặc{" "}
              <code className="px-1 py-0.5 rounded bg-subtle text-ink">ho_ten</code>) và{" "}
              <code className="px-1 py-0.5 rounded bg-subtle text-ink">email</code> (hỗ trợ cả{" "}
              <code className="px-1 py-0.5 rounded bg-subtle text-ink">@gmail.com</code> và email trường{" "}
              <code className="px-1 py-0.5 rounded bg-subtle text-ink">.edu.vn</code>). Để trống cột{" "}
              <code className="px-1 py-0.5 rounded bg-subtle text-ink">password</code> để hệ thống tự sinh mật khẩu tạm{" "}
              <code className="px-1 py-0.5 rounded bg-subtle text-ink">Chem@...</code>.
            </p>
          </div>

          {csvImportError && (
            <div className="p-3.5 rounded-xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-phenol shrink-0 mt-0.5" />
              <span>{csvImportError}</span>
            </div>
          )}

          {csvImportResult && (
            <div className="space-y-4 p-4 rounded-2xl bg-subtle/70 border border-line">
              <div className="flex items-center gap-2 text-sm font-semibold text-success-ink">
                <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                <span className="tabular-nums">
                  Kết quả xử lý ({csvImportResult.summary.totalRows} dòng dữ liệu)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-surface border border-line">
                  <div className="text-ink-muted">Tạo tài khoản mới</div>
                  <div className="font-display text-lg font-bold text-accent-ink mt-0.5 tabular-nums">
                    {csvImportResult.summary.createdCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-line">
                  <div className="text-ink-muted">Ghép HS đã có TK</div>
                  <div className="font-display text-lg font-bold text-success-ink mt-0.5 tabular-nums">
                    {csvImportResult.summary.linkedCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-line">
                  <div className="text-ink-muted">Bỏ qua (GV / trùng)</div>
                  <div className="font-display text-lg font-bold text-warning-ink mt-0.5 tabular-nums">
                    {csvImportResult.summary.skippedCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-surface border border-line">
                  <div className="text-ink-muted">Lỗi định dạng</div>
                  <div className="font-display text-lg font-bold text-phenol-ink mt-0.5 tabular-nums">
                    {csvImportResult.summary.errorCount}
                  </div>
                </div>
              </div>

              {csvImportResult.credentials.length > 0 && (
                <div className="p-4 rounded-xl bg-warning-soft border border-warning/30 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 max-w-md">
                      <div className="text-xs font-semibold text-warning-ink flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-warning shrink-0" />
                        <span>Lưu ngay mật khẩu tạm thời (chỉ hiển thị 1 lần duy nhất)</span>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        Hệ thống đã băm mật khẩu một chiều (bcrypt). Vui lòng tải file CSV mật
                        khẩu tạm dưới đây để phát cho học sinh đăng nhập và đổi mật khẩu.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadTempCredentialsCsv}
                      className="btn-primary !min-h-9 !py-1.5 !px-3.5 !text-xs shrink-0"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Tải mật khẩu tạm (.csv)</span>
                    </button>
                  </div>

                  <div className="max-h-40 overflow-y-auto rounded-xl border border-line bg-surface">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-line bg-subtle text-ink-secondary">
                          <th className="py-2 px-3 font-semibold">Họ và tên</th>
                          <th className="py-2 px-3 font-semibold">Email</th>
                          <th className="py-2 px-3 font-semibold">Mật khẩu tạm</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {csvImportResult.credentials.map((cred) => (
                          <tr key={cred.email} className="hover:bg-subtle/60">
                            <td className="py-2 px-3 text-ink font-medium">{cred.fullName}</td>
                            <td className="py-2 px-3 text-ink-secondary">{cred.email}</td>
                            <td className="py-2 px-3 text-accent-ink font-code font-semibold">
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
                <div className="max-h-36 overflow-y-auto rounded-xl bg-surface border border-line p-3 space-y-1.5 text-xs">
                  {csvImportResult.skipped.map((item, idx) => (
                    <div key={`skip-${idx}`} className="text-warning-ink">
                      • Dòng {item.rowNumber} ({item.email || item.fullName}): Bỏ qua — {item.reason}
                    </div>
                  ))}
                  {csvImportResult.errors.map((item, idx) => (
                    <div key={`err-${idx}`} className="text-phenol-ink">
                      • Dòng {item.rowNumber} ({item.email || item.fullName || "trống"}): Lỗi —{" "}
                      {item.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-line">
            <button
              type="button"
              onClick={handleClose}
              className="btn-secondary !min-h-10 !py-2 !px-4 !text-sm"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={importingCsv || !csvInputText.trim()}
              className="btn-primary !min-h-10 !py-2 !px-4 !text-sm"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>{importingCsv ? "Đang nhập danh sách..." : "Thực hiện nhập CSV"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
