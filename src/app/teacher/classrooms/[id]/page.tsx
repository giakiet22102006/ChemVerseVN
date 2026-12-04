"use client";

import React, { use, useCallback, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import type {
  ClassroomAssignment,
  ClassroomTab,
  ProctorSession,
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
  const misconceptions = detailData?.misconceptions || [];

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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-20 text-center text-slate-400 text-sm">
        <div className="w-10 h-10 border-2 border-[#00F5D4] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        Đang tải thông tin lớp học trực tuyến...
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6 overflow-x-hidden">
      {/* Toast */}
      {toast && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between border ${
            toast.tone === "error"
              ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
              : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.tone === "error" ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#00F5D4] shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            className="text-slate-400 hover:text-white text-xs cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/teacher/classrooms"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Danh Sách Lớp Học Của Tôi</span>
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

        {activeTab === "STREAM" && (
          <StreamTab
            classroomId={id}
            announcements={detailData?.announcements || []}
            onRefresh={fetchClassroom}
            showToast={showToast}
          />
        )}

        {activeTab === "ASSIGNMENTS" && (
          <AssignmentsTab
            classroomId={id}
            resolvedClassroomId={cls?.id || id}
            assignments={detailData?.assignments || []}
            onOpenAssignModal={() => setShowAssignModal(true)}
            onEditAssignment={setEditingAssignment}
            onRefresh={fetchClassroom}
            showToast={showToast}
          />
        )}

        {activeTab === "MEMBERS" && (
          <MembersTab
            classroomId={id}
            members={detailData?.members || []}
            pendingMembersCount={gradebook?.pendingMembersCount || 0}
            onRefresh={fetchClassroom}
            showToast={showToast}
          />
        )}

        {activeTab === "GRADEBOOK" && gradebook && (
          <GradebookTab
            classroomName={cls?.name}
            gradebook={gradebook}
            misconceptions={misconceptions}
            onDownloadCsv={handleDownloadCsv}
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
        )}

        {activeTab === "PROCTOR" && (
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
            onOpenWarning={handleOpenWarningModal}
            onForceSubmit={(sessionId, studentName) =>
              void proctor.handleForceSubmit(sessionId, studentName)
            }
          />
        )}
      </section>

      {/* MODALS */}
      {showAssignModal && (
        <AssignExamModal
          classroomId={id}
          classroomName={cls?.name}
          availableExams={availableExams}
          onClose={() => setShowAssignModal(false)}
          onAssigned={fetchClassroom}
          showToast={showToast}
        />
      )}

      {editingAssignment && (
        <EditAssignmentModal
          classroomId={id}
          assignment={editingAssignment}
          onClose={() => setEditingAssignment(null)}
          onUpdated={fetchClassroom}
          showToast={showToast}
        />
      )}

      {proctor.selectedSessionForDetail && (
        <ProctorDetailModal
          session={proctor.selectedSessionForDetail}
          disqualifying={proctor.disqualifying}
          onClose={() => proctor.setSelectedSessionForDetail(null)}
          onOpenWarning={handleOpenWarningModal}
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
    </main>
  );
}
