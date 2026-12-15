"use client";

import React, { use, useCallback, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import type {
  AvailableExam,
  ClassroomAssignment,
  ClassroomDetailData,
  ClassroomTab,
  ProctorSession,
  ToastState,
} from "./_types";
import { useClassroomData } from "./_hooks/useClassroomData";
import { useClassroomAi } from "./_hooks/useClassroomAi";
import { useProctoring } from "./_hooks/useProctoring";
import { ClassroomHeroBanner } from "./_components/ClassroomHeroBanner";
import { ClassroomTabsNav } from "./_components/ClassroomTabsNav";
import { StreamTab } from "./_components/StreamTab";
import { AssignmentsTab } from "./_components/AssignmentsTab";
import { MembersTab } from "./_components/MembersTab";
import { GradebookTab } from "./_components/GradebookTab";
import { ProctorTab } from "./_components/ProctorTab";
import { AssignExamModal } from "./_components/AssignExamModal";
import { EditAssignmentModal } from "./_components/EditAssignmentModal";
import { ProctorDetailModal } from "./_components/ProctorDetailModal";
import { ProctorWarningModal } from "./_components/ProctorWarningModal";

const DEFAULT_WARNING_MESSAGE =
  "Thầy cô đang quan sát! Đề nghị em tập trung làm bài, không chuyển tab hay nhìn ra ngoài.";

function ClassroomToast({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const isError = toast.tone === "error";

  return (
    <div
      role="status"
      className={`p-4 rounded-2xl text-sm font-medium flex items-center justify-between gap-3 border ${
        isError
          ? "bg-phenol-soft border-phenol/30 text-phenol-ink"
          : "bg-success-soft border-success/30 text-success-ink"
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertTriangle className="w-4 h-4 text-phenol shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
        )}
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-ink-secondary hover:text-ink text-xs font-semibold cursor-pointer transition-colors shrink-0"
      >
        Đóng
      </button>
    </div>
  );
}

interface ClassroomTabContentProps {
  activeTab: ClassroomTab;
  classroomId: string;
  detailData: ClassroomDetailData | null;
  ai: ReturnType<typeof useClassroomAi>;
  proctor: ReturnType<typeof useProctoring>;
  onRefresh: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
  onOpenAssignModal: () => void;
  onEditAssignment: (assignment: ClassroomAssignment) => void;
  onDownloadCsv: () => void;
  onOpenWarningModal: (session: ProctorSession) => void;
}

function unpackClassroomDetail(
  detailData: ClassroomDetailData | null,
  classroomId: string
) {
  if (!detailData) {
    return {
      resolvedClassroomId: classroomId,
      classroomName: undefined,
      announcements: [],
      assignments: [],
      members: [],
      gradebook: undefined,
      misconceptions: [],
      pendingMembersCount: 0,
    };
  }
  return {
    resolvedClassroomId: detailData.classroom?.id ?? classroomId,
    classroomName: detailData.classroom?.name,
    announcements: detailData.announcements ?? [],
    assignments: detailData.assignments ?? [],
    members: detailData.members ?? [],
    gradebook: detailData.gradebook,
    misconceptions: detailData.misconceptions ?? [],
    pendingMembersCount: detailData.gradebook?.pendingMembersCount ?? 0,
  };
}

function ClassroomTabContent({
  activeTab,
  classroomId,
  detailData,
  ai,
  proctor,
  onRefresh,
  showToast,
  onOpenAssignModal,
  onEditAssignment,
  onDownloadCsv,
  onOpenWarningModal,
}: ClassroomTabContentProps) {
  if (activeTab === "PROCTOR") {
    return (
      <ProctorTab
        proctorFilter={proctor.proctorFilter}
        onFilterChange={proctor.setProctorFilter}
        autoRefresh={proctor.autoRefreshProctor}
        onAutoRefreshChange={proctor.setAutoRefreshProctor}
        loading={proctor.proctorLoading}
        disqualifying={proctor.disqualifying}
        uniqueSessions={proctor.uniqueProctorSessions}
        activeSessions={proctor.activeProctorSessions}
        displayedSessions={proctor.displayedProctorSessions}
        onRefresh={() => void proctor.fetchProctorSessions(true)}
        onClearSessions={() => void proctor.handleClearProctorSessions()}
        onSelectDetail={proctor.setSelectedSessionForDetail}
        onOpenWarning={onOpenWarningModal}
        onForceSubmit={(sessionId, studentName) =>
          void proctor.handleForceSubmit(sessionId, studentName)
        }
      />
    );
  }

  const unpacked = unpackClassroomDetail(detailData, classroomId);

  if (activeTab === "GRADEBOOK") {
    if (!unpacked.gradebook) return null;
    return (
      <GradebookTab
        classroomName={unpacked.classroomName}
        gradebook={unpacked.gradebook}
        misconceptions={unpacked.misconceptions}
        onDownloadCsv={onDownloadCsv}
        aiOpen={ai.open}
        onToggleAiOpen={() => ai.setOpen((v) => !v)}
        aiMessages={ai.messages}
        aiInput={ai.input}
        onAiInputChange={ai.setInput}
        aiLoading={ai.loading}
        aiHistoryLoading={ai.historyLoading}
        aiError={ai.error}
        onSendAi={(promptText) => void ai.handleSend(promptText)}
        onResetAi={ai.handleReset}
      />
    );
  }

  if (activeTab === "STREAM") {
    return (
      <StreamTab
        classroomId={classroomId}
        announcements={unpacked.announcements}
        onRefresh={onRefresh}
        showToast={showToast}
      />
    );
  }

  if (activeTab === "ASSIGNMENTS") {
    return (
      <AssignmentsTab
        classroomId={classroomId}
        resolvedClassroomId={unpacked.resolvedClassroomId}
        assignments={unpacked.assignments}
        onOpenAssignModal={onOpenAssignModal}
        onEditAssignment={onEditAssignment}
        onRefresh={onRefresh}
        showToast={showToast}
      />
    );
  }

  return (
    <MembersTab
      classroomId={classroomId}
      members={unpacked.members}
      pendingMembersCount={unpacked.pendingMembersCount}
      onRefresh={onRefresh}
      showToast={showToast}
    />
  );
}

interface ClassroomModalsProps {
  classroomId: string;
  classroomName?: string;
  availableExams: AvailableExam[];
  showAssignModal: boolean;
  editingAssignment: ClassroomAssignment | null;
  proctor: ReturnType<typeof useProctoring>;
  onCloseAssignModal: () => void;
  onCloseEditModal: () => void;
  onRefresh: () => Promise<void>;
  showToast: (message: string, tone?: ToastState["tone"]) => void;
  onOpenWarningModal: (session: ProctorSession) => void;
}

function ClassroomModals({
  classroomId,
  classroomName,
  availableExams,
  showAssignModal,
  editingAssignment,
  proctor,
  onCloseAssignModal,
  onCloseEditModal,
  onRefresh,
  showToast,
  onOpenWarningModal,
}: ClassroomModalsProps) {
  return (
    <>
      {showAssignModal && (
        <AssignExamModal
          classroomId={classroomId}
          classroomName={classroomName}
          availableExams={availableExams}
          onClose={onCloseAssignModal}
          onAssigned={onRefresh}
          showToast={showToast}
        />
      )}

      {editingAssignment && (
        <EditAssignmentModal
          classroomId={classroomId}
          assignment={editingAssignment}
          onClose={onCloseEditModal}
          onUpdated={onRefresh}
          showToast={showToast}
        />
      )}

      {proctor.selectedSessionForDetail && (
        <ProctorDetailModal
          session={proctor.selectedSessionForDetail}
          disqualifying={proctor.disqualifying}
          onClose={() => proctor.setSelectedSessionForDetail(null)}
          onOpenWarning={onOpenWarningModal}
          onForceSubmit={(sessionId, studentName) =>
            void proctor.handleForceSubmit(sessionId, studentName)
          }
        />
      )}

      {proctor.warningModalSession && (
        <ProctorWarningModal
          session={proctor.warningModalSession}
          message={proctor.customWarningMessage}
          onMessageChange={proctor.setCustomWarningMessage}
          sending={proctor.sendingWarning}
          onClose={() => {
            proctor.setWarningModalSession(null);
            proctor.setCustomWarningMessage("");
          }}
          onSend={(sessionId, message) =>
            void proctor.handleSendWarning(sessionId, message)
          }
        />
      )}
    </>
  );
}

export default function TeacherClassroomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [activeTab, setActiveTab] = useState<ClassroomTab>("STREAM");
  const [copiedCode, setCopiedCode] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<ClassroomAssignment | null>(null);

  const {
    detailData,
    availableExams,
    loading,
    toast,
    showToast,
    dismissToast,
    fetchClassroom,
  } = useClassroomData(id);

  const cls = detailData?.classroom;
  const gradebook = detailData?.gradebook;

  const ai = useClassroomAi(id, cls?.name);
  const proctor = useProctoring({
    classroomId: id,
    activeTab,
    showToast,
  });

  const handleCopyCode = useCallback(() => {
    if (!cls?.classCode) return;
    void navigator.clipboard.writeText(cls.classCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }, [cls?.classCode]);

  const handleDownloadCsv = useCallback(() => {
    window.open(`/api/classrooms/${id}/gradebook?format=csv`, "_blank");
  }, [id]);

  const handleOpenAiAdvisor = useCallback(() => {
    setActiveTab("GRADEBOOK");
    ai.setOpen(true);
  }, [ai]);

  const handleOpenWarningModal = useCallback(
    (session: ProctorSession) => {
      proctor.setWarningModalSession(session);
      proctor.setCustomWarningMessage(DEFAULT_WARNING_MESSAGE);
    },
    [proctor]
  );

  if (loading && !detailData) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-ink-secondary text-sm">
        <div className="w-9 h-9 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang tải thông tin lớp học trực tuyến...
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6">
      <ClassroomToast toast={toast} onDismiss={dismissToast} />

      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/teacher/classrooms"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-accent transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Danh sách lớp học của tôi</span>
        </Link>
      </div>

      {/* CLASSROOM HERO BANNER */}
      {cls && (
        <ClassroomHeroBanner
          classroom={cls}
          gradebook={gradebook}
          copiedCode={copiedCode}
          onCopyCode={handleCopyCode}
          onDownloadCsv={handleDownloadCsv}
          onOpenAiAdvisor={handleOpenAiAdvisor}
        />
      )}

      {/* MAIN TABS */}
      <section className="space-y-6 min-w-0">
        <ClassroomTabsNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          announcementsCount={detailData?.announcements?.length || 0}
          assignmentsCount={detailData?.assignments?.length || 0}
          membersCount={detailData?.members?.length || 0}
          pendingMembersCount={gradebook?.pendingMembersCount || 0}
          activeProctorCount={proctor.activeProctorSessions.length}
        />

        <ClassroomTabContent
          activeTab={activeTab}
          classroomId={id}
          detailData={detailData}
          ai={ai}
          proctor={proctor}
          onRefresh={fetchClassroom}
          showToast={showToast}
          onOpenAssignModal={() => setShowAssignModal(true)}
          onEditAssignment={setEditingAssignment}
          onDownloadCsv={handleDownloadCsv}
          onOpenWarningModal={handleOpenWarningModal}
        />
      </section>

      <ClassroomModals
        classroomId={id}
        classroomName={cls?.name}
        availableExams={availableExams}
        showAssignModal={showAssignModal}
        editingAssignment={editingAssignment}
        proctor={proctor}
        onCloseAssignModal={() => setShowAssignModal(false)}
        onCloseEditModal={() => setEditingAssignment(null)}
        onRefresh={fetchClassroom}
        showToast={showToast}
        onOpenWarningModal={handleOpenWarningModal}
      />
    </main>
  );
}
