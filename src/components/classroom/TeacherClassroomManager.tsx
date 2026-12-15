"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  FileSpreadsheet,
  GraduationCap,
  Megaphone,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import { ClassroomAssignmentsTab } from "./manager/ClassroomAssignmentsTab";
import { ClassroomGradebookTab } from "./manager/ClassroomGradebookTab";
import { ClassroomListGrid } from "./manager/ClassroomListGrid";
import { ClassroomMembersTab } from "./manager/ClassroomMembersTab";
import { ClassroomStreamTab } from "./manager/ClassroomStreamTab";
import { CreateClassroomForm } from "./manager/CreateClassroomForm";
import { CsvRosterImportModal } from "./manager/CsvRosterImportModal";
import { ClassroomSubTab, textbookLabel } from "./manager/types";
import { useTeacherClassrooms } from "./manager/useTeacherClassrooms";

export function TeacherClassroomManager() {
  const {
    classrooms,
    availableExams,
    selectedClassroomId,
    setSelectedClassroomId,
    detailData,
    loadingList,
    loadError,
    loadingDetail,
    copiedCode,
    feedbackMsg,
    setFeedbackMsg,
    errorMsg,
    setErrorMsg,
    showToast,
    showError,
    fetchClassrooms,
    refreshSelectedClassroom,
    handleCopyCode,
    handleDownloadCsv,
  } = useTeacherClassrooms();

  const [subTab, setSubTab] = useState<ClassroomSubTab>("STREAM");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);

  const pendingMembersCount = detailData?.gradebook?.pendingMembersCount || 0;

  return (
    <div className="space-y-6">
      {feedbackMsg && (
        <div className="p-4 rounded-2xl bg-success-soft border border-success/30 text-success-ink text-sm font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-ink-muted hover:text-ink text-xs font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-phenol shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-ink-muted hover:text-ink text-xs font-semibold cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* TOP BAR: DANH SÁCH LỚP HỌC & NÚT TẠO LỚP MỚI */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-accent" />
            <span>Quản lý lớp học trực tuyến</span>
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Tạo mã lớp 6 ký tự, duyệt học sinh, đăng bảng tin học liệu, giao đề thi THPT 2025 và xuất bảng điểm cả lớp
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={refreshSelectedClassroom}
            className="btn-secondary !min-h-10 !py-2 !px-3.5 !text-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-ink-muted ${loadingList || loadingDetail ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="btn-primary !min-h-10 !py-2 !px-4 !text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo lớp học mới</span>
          </button>
        </div>
      </div>

      {/* FORM TẠO LỚP HỌC MỚI */}
      {showCreateForm && (
        <CreateClassroomForm
          onClose={() => setShowCreateForm(false)}
          onError={showError}
          onCreated={async (classroomId, toastMessage) => {
            showToast(toastMessage);
            setShowCreateForm(false);
            await fetchClassrooms(true);
            setSelectedClassroomId(classroomId);
          }}
        />
      )}

      {loadError && (
        <div className="p-4 rounded-2xl bg-phenol-soft border border-phenol/30 text-phenol-ink text-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-phenol shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchClassrooms(true)}
            className="btn-secondary !min-h-9 !py-1.5 !px-3.5 !text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* DANH SÁCH THẺ LỚP HỌC CỦA GIÁO VIÊN */}
      <ClassroomListGrid
        classrooms={classrooms}
        loadingList={loadingList}
        loadError={loadError}
        selectedClassroomId={selectedClassroomId}
        copiedCode={copiedCode}
        onSelectClassroom={setSelectedClassroomId}
        onCopyCode={handleCopyCode}
      />

      {/* KHU VỰC QUẢN TRỊ CHI TIẾT LỚP HỌC ĐANG CHỌN */}
      {selectedClassroomId && detailData?.classroom && (
        <div className="surface-card rounded-3xl p-6 space-y-6">
          {/* Header Lớp đang chọn */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-line">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent-ink border border-accent/25 text-xs font-code font-semibold">
                  Mã lớp: {detailData.classroom.classCode}
                </span>
                <span className="text-xs text-ink-secondary tabular-nums">
                  Khối {detailData.classroom.grade} · Bộ sách{" "}
                  {textbookLabel(detailData.classroom.textbookSeries)}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-ink">
                {detailData.classroom.name}
              </h3>
              <p className="text-sm text-ink-secondary">{detailData.classroom.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(detailData.classroom!.classCode)}
                className="btn-secondary !min-h-9 !py-1.5 !px-3.5 !text-xs"
              >
                <Copy className="w-3.5 h-3.5 text-accent" />
                <span className="font-code">
                  {copiedCode === detailData.classroom.classCode
                    ? "Đã sao chép mã lớp"
                    : `Sao chép mã: ${detailData.classroom.classCode}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-3.5 py-2 rounded-xl bg-success-soft hover:bg-success/15 border border-success/30 text-success-ink text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất bảng điểm CSV</span>
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs trong lớp học */}
          <div
            role="tablist"
            aria-label="Mục quản lý lớp học"
            className="inline-flex max-w-full flex-wrap items-center gap-1 p-1 rounded-2xl bg-subtle border border-line"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "STREAM"}
              onClick={() => setSubTab("STREAM")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
                subTab === "STREAM"
                  ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                  : "text-ink-secondary hover:text-ink border border-transparent"
              }`}
            >
              <Megaphone className={`w-4 h-4 ${subTab === "STREAM" ? "text-accent" : "text-ink-muted"}`} />
              <span>Bảng tin &amp; tài liệu ({detailData.announcements?.length || 0})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === "ASSIGNMENTS"}
              onClick={() => setSubTab("ASSIGNMENTS")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
                subTab === "ASSIGNMENTS"
                  ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                  : "text-ink-secondary hover:text-ink border border-transparent"
              }`}
            >
              <FileCheck2 className={`w-4 h-4 ${subTab === "ASSIGNMENTS" ? "text-accent" : "text-ink-muted"}`} />
              <span>Giao đề kiểm tra ({detailData.assignments?.length || 0})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === "MEMBERS"}
              onClick={() => setSubTab("MEMBERS")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
                subTab === "MEMBERS"
                  ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                  : "text-ink-secondary hover:text-ink border border-transparent"
              }`}
            >
              <Users className={`w-4 h-4 ${subTab === "MEMBERS" ? "text-accent" : "text-ink-muted"}`} />
              <span>Danh sách học sinh ({detailData.members?.length || 0})</span>
              {pendingMembersCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-warning-soft text-warning-ink border border-warning/30 text-[11px] font-semibold">
                  {pendingMembersCount} chờ duyệt
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === "GRADEBOOK"}
              onClick={() => setSubTab("GRADEBOOK")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                subTab === "GRADEBOOK"
                  ? "bg-surface text-accent-ink border border-accent/25 shadow-sm"
                  : "text-ink-secondary hover:text-ink border border-transparent"
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 ${subTab === "GRADEBOOK" ? "text-accent" : "text-ink-muted"}`} />
              <span>Bảng điểm &amp; xếp hạng</span>
            </button>
          </div>

          {subTab === "STREAM" && (
            <ClassroomStreamTab
              classroomId={selectedClassroomId}
              announcements={detailData.announcements || []}
              onRefresh={refreshSelectedClassroom}
              onSuccess={showToast}
              onError={showError}
            />
          )}

          {subTab === "ASSIGNMENTS" && (
            <ClassroomAssignmentsTab
              classroomId={selectedClassroomId}
              availableExams={availableExams}
              assignments={detailData.assignments || []}
              onRefresh={refreshSelectedClassroom}
              onSuccess={showToast}
              onError={showError}
            />
          )}

          {subTab === "MEMBERS" && (
            <ClassroomMembersTab
              classroomId={selectedClassroomId}
              members={detailData.members || []}
              pendingMembersCount={pendingMembersCount}
              onOpenCsvModal={() => setShowCsvImportModal(true)}
              onRefresh={refreshSelectedClassroom}
              onSuccess={showToast}
              onError={showError}
            />
          )}

          {subTab === "GRADEBOOK" && detailData.gradebook && (
            <ClassroomGradebookTab gradebook={detailData.gradebook} />
          )}
        </div>
      )}

      {/* MODAL NHẬP DANH SÁCH HỌC SINH HÀNG LOẠT TỪ CSV */}
      {showCsvImportModal && selectedClassroomId && detailData?.classroom && (
        <CsvRosterImportModal
          classroomId={selectedClassroomId}
          classroom={detailData.classroom}
          onClose={() => setShowCsvImportModal(false)}
          onImported={(toastMessage) => {
            showToast(toastMessage);
            refreshSelectedClassroom();
          }}
        />
      )}
    </div>
  );
}
