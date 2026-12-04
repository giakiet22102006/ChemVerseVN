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
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="text-slate-400 hover:text-white text-xs cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-slate-400 hover:text-white text-xs cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* TOP BAR: DANH SÁCH LỚP HỌC & NÚT TẠO LỚP MỚI */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#00F5D4]" />
            Quản Lý Lớp Học Trực Tuyến (Classroom Management)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tạo mã lớp 6 ký tự, duyệt học sinh, đăng bảng tin học liệu, giao đề thi THPT 2025 và xuất bảng điểm cả lớp
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={refreshSelectedClassroom}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#00F5D4] ${loadingList || loadingDetail ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00F5D4] to-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-[#00F5D4]/20 hover:brightness-110 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Lớp Học Mới</span>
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
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-[#FF2A85] shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchClassrooms(true)}
            className="px-3.5 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-500/35 border border-rose-400/40 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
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
        <div className="lab-glass-card rounded-3xl p-6 border border-slate-800 space-y-6">
          {/* Header Lớp đang chọn */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-[#00F5D4]/15 text-[#00F5D4] border border-[#00F5D4]/40 text-xs font-mono font-bold">
                  MÃ LỚP: {detailData.classroom.classCode}
                </span>
                <span className="text-xs text-slate-400">
                  Khối {detailData.classroom.grade} • Bộ sách{" "}
                  {textbookLabel(detailData.classroom.textbookSeries)}
                </span>
              </div>
              <h3 className="text-xl font-black text-white">{detailData.classroom.name}</h3>
              <p className="text-xs text-slate-300">{detailData.classroom.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(detailData.classroom!.classCode)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>
                  {copiedCode === detailData.classroom.classCode
                    ? "Đã sao chép mã lớp!"
                    : `Sao chép mã: ${detailData.classroom.classCode}`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất Bảng Điểm CSV</span>
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs trong lớp học */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab("STREAM")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "STREAM"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>Bảng Tin &amp; Tài Liệu ({detailData.announcements?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("ASSIGNMENTS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "ASSIGNMENTS"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Giao Đề Kiểm Tra ({detailData.assignments?.length || 0})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("MEMBERS")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "MEMBERS"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Danh Sách Học Sinh ({detailData.members?.length || 0})</span>
              {pendingMembersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                  {pendingMembersCount} chờ duyệt
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSubTab("GRADEBOOK")}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                subTab === "GRADEBOOK"
                  ? "bg-[#00F5D4] text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Bảng Điểm &amp; Xếp Hạng Lớp</span>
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
