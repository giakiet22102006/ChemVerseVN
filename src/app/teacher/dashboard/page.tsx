"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TeacherClassroomManager } from "@/components/classroom/TeacherClassroomManager";
import {
  EditingExamState,
  TeacherTab,
  getErrorMessage,
  isTeacherTab,
} from "./_types";
import { useTeacherDashboardData } from "./_hooks/useTeacherDashboardData";
import { useHeatmapAiAssistant } from "./_hooks/useHeatmapAiAssistant";
import { useAiExamGenerator } from "./_hooks/useAiExamGenerator";
import { useUploadExam } from "./_hooks/useUploadExam";
import { DashboardHeader } from "./_components/DashboardHeader";
import { OverviewTab } from "./_components/OverviewTab";
import { HeatmapTab } from "./_components/HeatmapTab";
import { AiGeneratorTab } from "./_components/AiGeneratorTab";
import { UploadExamTab } from "./_components/UploadExamTab";
import { RenameExamModal } from "./_components/RenameExamModal";

function TeacherDashboardContent() {
  const searchParams = useSearchParams();
  const forbiddenPortal = searchParams.get("forbiddenPortal");

  const [activeTab, setActiveTab] = useState<TeacherTab>("OVERVIEW");
  const [editingExam, setEditingExam] = useState<EditingExamState | null>(null);
  const [renameLoading, setRenameLoading] = useState(false);
  const [renameToast, setRenameToast] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedExamId, setCopiedExamId] = useState<string | null>(null);

  // Đồng bộ Tab với URL Search Params & Custom Events từ thanh Navbar
  useEffect(() => {
    const tabParam = searchParams.get("tab")?.toUpperCase();
    if (isTeacherTab(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    const handleSwitch = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      if (isTeacherTab(detail)) {
        setActiveTab(detail);
      }
    };
    window.addEventListener("teacher-switch-tab", handleSwitch);
    return () => window.removeEventListener("teacher-switch-tab", handleSwitch);
  }, []);

  const dashboard = useTeacherDashboardData(activeTab);
  const aiAssistant = useHeatmapAiAssistant(activeTab, dashboard.filterGrade);
  const aiGen = useAiExamGenerator(dashboard.fetchMyExams);
  const upload = useUploadExam(dashboard.fetchMyExams);

  const handleDeleteExam = useCallback(
    async (id: string) => {
      if (
        !confirm(
          "Bạn có chắc chắn muốn xóa đề thi này không? Học sinh sẽ không thể làm đề này nữa."
        )
      ) {
        return;
      }
      try {
        const res = await fetch(`/api/teacher/my-exams?id=${id}`, {
          method: "DELETE",
        });
        const json: { ok?: boolean; error?: string } = await res.json();
        if (json.ok) {
          dashboard.fetchMyExams();
        } else {
          alert(json.error || "Không thể xóa đề thi.");
        }
      } catch (err: unknown) {
        alert(`Lỗi xóa đề thi: ${getErrorMessage(err)}`);
      }
    },
    [dashboard]
  );

  const copyShareLink = useCallback((examId: string) => {
    const url = `${window.location.origin}/student/exam/${examId}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setCopiedExamId(examId);
    setRenameToast("Đã sao chép liên kết bài thi vào bộ nhớ tạm!");
    setTimeout(() => {
      setCopiedLink(false);
      setCopiedExamId(null);
      setRenameToast(null);
    }, 2200);
  }, []);

  const handleRenameExam = useCallback(async () => {
    if (!editingExam || !editingExam.title.trim()) {
      alert("Tiêu đề đề thi không được để trống!");
      return;
    }
    setRenameLoading(true);
    try {
      const res = await fetch("/api/teacher/my-exams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingExam.id,
          title: editingExam.title.trim(),
          description: editingExam.description.trim(),
        }),
      });
      const json: { ok?: boolean; error?: string } = await res.json();
      if (json.ok) {
        const trimmedTitle = editingExam.title.trim();
        const trimmedDesc = editingExam.description.trim();
        dashboard.setMyExams((prev) =>
          prev.map((e) =>
            e.id === editingExam.id
              ? { ...e, title: trimmedTitle, description: trimmedDesc }
              : e
          )
        );
        if (aiGen.generatedExam?.savedExam?.id === editingExam.id) {
          aiGen.setGeneratedExam((prev) =>
            prev ? { ...prev, title: trimmedTitle, description: trimmedDesc } : prev
          );
        }
        setEditingExam(null);
        setRenameToast("Đã đổi tên đề thi thành công!");
        setTimeout(() => setRenameToast(null), 3000);
      } else {
        alert("Lỗi đổi tên đề thi: " + (json.error || "Không xác định"));
      }
    } catch (err: unknown) {
      alert(`Lỗi kết nối máy chủ: ${getErrorMessage(err)}`);
    } finally {
      setRenameLoading(false);
    }
  }, [aiGen, dashboard, editingExam]);

  if (dashboard.loadingOverview) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center text-ink-secondary text-sm">
        <div className="w-9 h-9 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang khởi động không gian giảng dạy và phân tích Hóa học...
      </div>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-8 overflow-x-clip">
      <DashboardHeader
        forbiddenPortal={forbiddenPortal}
        data={dashboard.data}
        analytics={dashboard.analytics}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        overviewError={dashboard.overviewError}
      />

      {activeTab === "CLASSROOMS" && (
        <div className="animate-panel-in">
          <TeacherClassroomManager />
        </div>
      )}

      {activeTab === "HEATMAP" && (
        <HeatmapTab
          analytics={dashboard.analytics}
          loadingAnalytics={dashboard.loadingAnalytics}
          analyticsError={dashboard.analyticsError}
          filterGrade={dashboard.filterGrade}
          onChangeFilterGrade={dashboard.setFilterGrade}
          onRefreshAnalytics={() => dashboard.fetchAnalytics(dashboard.filterGrade)}
          aiAssistant={{
            isOpen: aiAssistant.heatmapAiOpen,
            onToggleOpen: () => aiAssistant.setHeatmapAiOpen((v) => !v),
            messages: aiAssistant.heatmapAiMessages,
            input: aiAssistant.heatmapAiInput,
            onChangeInput: aiAssistant.setHeatmapAiInput,
            loading: aiAssistant.heatmapAiLoading,
            error: aiAssistant.heatmapAiError,
            onSend: aiAssistant.handleSendHeatmapAi,
            onReset: aiAssistant.handleResetHeatmapAi,
          }}
        />
      )}

      {activeTab === "AI_GENERATOR" && (
        <AiGeneratorTab
          genGrade={aiGen.genGrade}
          genTopic={aiGen.genTopic}
          onChangeGenGrade={aiGen.handleChangeGenGrade}
          onChangeGenTopic={aiGen.setGenTopic}
          genCustomTitle={aiGen.genCustomTitle}
          onChangeGenCustomTitle={aiGen.setGenCustomTitle}
          autoSaveToDb={aiGen.autoSaveToDb}
          onChangeAutoSaveToDb={aiGen.setAutoSaveToDb}
          genP1Count={aiGen.genP1Count}
          onChangeGenP1Count={aiGen.setGenP1Count}
          genP2Count={aiGen.genP2Count}
          onChangeGenP2Count={aiGen.setGenP2Count}
          genP3Count={aiGen.genP3Count}
          onChangeGenP3Count={aiGen.setGenP3Count}
          ratioNhanBiet={aiGen.ratioNhanBiet}
          ratioThongHieu={aiGen.ratioThongHieu}
          ratioVanDung={aiGen.ratioVanDung}
          onChangeCognitiveRatio={aiGen.handleCognitiveRatioChange}
          isGenerating={aiGen.isGenerating}
          onGenerateExam={aiGen.handleGenerateExam}
          generatedExam={aiGen.generatedExam}
          examPartFilter={aiGen.examPartFilter}
          onChangeExamPartFilter={aiGen.setExamPartFilter}
          onEditExam={setEditingExam}
        />
      )}

      {activeTab === "OVERVIEW" && <OverviewTab data={dashboard.data} />}

      {activeTab === "UPLOAD_EXAM" && (
        <UploadExamTab
          uploadRawText={upload.uploadRawText}
          onChangeUploadRawText={upload.setUploadRawText}
          uploadFileName={upload.uploadFileName}
          uploadTitle={upload.uploadTitle}
          onChangeUploadTitle={upload.setUploadTitle}
          uploadDesc={upload.uploadDesc}
          onChangeUploadDesc={upload.setUploadDesc}
          uploadGrade={upload.uploadGrade}
          onChangeUploadGrade={upload.setUploadGrade}
          uploadSeries={upload.uploadSeries}
          onChangeUploadSeries={upload.setUploadSeries}
          uploadDuration={upload.uploadDuration}
          onChangeUploadDuration={upload.setUploadDuration}
          isParsing={upload.isParsing}
          isExtractingFile={upload.isExtractingFile}
          parseBanner={upload.parseBanner}
          parseWarnings={upload.parseWarnings}
          isPublishing={upload.isPublishing}
          parsedQuestions={upload.parsedQuestions}
          publishedExamResult={upload.publishedExamResult}
          copiedLink={copiedLink}
          copiedExamId={copiedExamId}
          onFileUpload={upload.handleFileUpload}
          onLoadSample={upload.handleLoadSample}
          onClearUpload={upload.handleClearUpload}
          onParseExam={upload.handleParseExam}
          onPublishExam={upload.handlePublishExam}
          myExams={dashboard.myExams}
          loadingMyExams={dashboard.loadingMyExams}
          myExamsError={dashboard.myExamsError}
          onRefreshMyExams={dashboard.fetchMyExams}
          onEditExam={setEditingExam}
          onCopyShareLink={copyShareLink}
          onDeleteExam={handleDeleteExam}
        />
      )}

      <RenameExamModal
        editingExam={editingExam}
        renameLoading={renameLoading}
        renameToast={renameToast}
        onChangeEditingExam={setEditingExam}
        onSaveRename={handleRenameExam}
      />
    </main>
  );
}

export default function TeacherDashboardPage() {
  return (
    <Suspense
      fallback={<div className="p-12 text-center text-ink-secondary text-sm">Đang tải...</div>}
    >
      <TeacherDashboardContent />
    </Suspense>
  );
}
