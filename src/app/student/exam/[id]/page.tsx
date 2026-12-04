"use client";

import React, { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Clock, Lock } from "lucide-react";
import { useSessionGuard } from "@/components/security/SessionGuardProvider";
import { ExamProctorGuard } from "@/components/security/ExamProctorGuard";
import { TitrationBuretteProgressBar } from "@/components/chem/TitrationBuretteProgressBar";
import { ExamExportModal } from "@/components/exam/ExamExportModal";
import { useExamSession } from "./_hooks/useExamSession";
import { ExamControlBar } from "./_components/ExamControlBar";
import { ExamScorecard } from "./_components/ExamScorecard";
import { ExamQuestionCard } from "./_components/ExamQuestionCard";
import { ExamNavigatorGrid } from "./_components/ExamNavigatorGrid";
import { ExamSubmitModal } from "./_components/ExamSubmitModal";

export default function ExamTakingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get("mode");
  const queryClassroomId = searchParams.get("classroomId") || searchParams.get("class");
  const queryAssignmentId = searchParams.get("assignmentId");

  const { user } = useSessionGuard();
  const examId = params.id as string;
  const [showExportModal, setShowExportModal] = useState(false);

  const session = useExamSession({
    examId,
    modeParam,
    queryClassroomId,
    queryAssignmentId,
  });

  if (session.loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-24 text-center text-slate-400 text-sm">
        <Clock className="w-8 h-8 text-[#00F5D4] animate-spin mx-auto mb-3" />
        Đang khởi tạo phòng thi thử Tốt nghiệp THPT 2025...
      </div>
    );
  }

  if (session.error || !session.exam) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center space-y-4">
        <div className="p-6 rounded-3xl bg-rose-500/15 border border-[#FF2A85]/50 text-rose-200 text-sm">
          {session.error || "Không tìm thấy thông tin đề thi."}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          {modeParam === "retake" && session.exam && (session.exam.attemptsCount || 0) > 0 && (
            <Link
              href={`/student/exam/${examId}${
                queryClassroomId ? `?classroomId=${queryClassroomId}` : ""
              }`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold"
            >
              Xem Lại Bài Đã Nộp
            </Link>
          )}
          <Link
            href="/student/exams"
            className="inline-flex items-center gap-2 text-xs text-[#00F5D4] font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại danh sách đề thi
          </Link>
        </div>
      </div>
    );
  }

  const { exam, gradingResult } = session;
  const isLowTime = session.timeLeftSeconds < 5 * 60;
  const answersHidden = Boolean(gradingResult?.answersHidden || exam.canViewAnswers === false);

  const part1MaxScore = gradingResult?.maxScores?.part1 ?? session.part1Questions.length * 0.25;
  const part2MaxScore = gradingResult?.maxScores?.part2 ?? session.part2Questions.length * 1.0;
  const part3MaxScore = gradingResult?.maxScores?.part3 ?? session.part3Questions.length * 0.25;
  const totalMaxScore = gradingResult?.maxScores?.total || exam.totalScore || 10.0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 space-y-6">
      <ExamControlBar
        exam={exam}
        inActiveExam={session.inActiveExam}
        totalQuestions={session.totalQuestions}
        gradingResult={gradingResult}
        hasRestoredDraft={session.hasRestoredDraft}
        lastDraftSavedAt={session.lastDraftSavedAt}
        violationsCount={session.violationsCount}
        integrityScore={session.integrityScore}
        timeLeftSeconds={session.timeLeftSeconds}
        isLowTime={isLowTime}
        submitting={session.submitting}
        totalMaxScore={totalMaxScore}
        answersHidden={answersHidden}
        onOpenConfirm={() => session.setShowConfirmModal(true)}
        onOpenExport={() => setShowExportModal(true)}
        onRetake={() => void session.handleRetakeExam()}
      />

      {session.submitError && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{session.submitError}</span>
        </div>
      )}

      {gradingResult && answersHidden && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Giáo viên đã cấu hình ẩn đáp án chi tiết và lời giải cho bài kiểm tra này. Em vẫn có
            thể xem điểm số và phần bài làm đã nộp của mình.
          </span>
        </div>
      )}

      <TitrationBuretteProgressBar
        answeredCount={session.answeredCount}
        totalQuestions={session.totalQuestions}
        title="Tiến độ chuẩn độ đề thi THPT 2025"
        variant="combined"
        themeColor="dynamic"
      />

      {gradingResult && (
        <ExamScorecard
          gradingResult={gradingResult}
          answersHidden={answersHidden}
          totalMaxScore={totalMaxScore}
          part1Count={session.part1Questions.length}
          part2Count={session.part2Questions.length}
          part3Count={session.part3Questions.length}
          part1MaxScore={part1MaxScore}
          part2MaxScore={part2MaxScore}
          part3MaxScore={part3MaxScore}
          part2TotalStatements={session.part2TotalStatements}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {session.currentQuestion && (
            <ExamQuestionCard
              question={session.currentQuestion}
              currentIndex={session.currentQuestionIndex}
              totalQuestions={session.totalQuestions}
              part1Answer={session.part1Answers[String(session.currentQuestion.orderIndex)]}
              part2Answer={session.part2Answers[String(session.currentQuestion.orderIndex)]}
              part3Answer={session.part3Answers[String(session.currentQuestion.orderIndex)] ?? ""}
              gradingResult={gradingResult}
              answersHidden={answersHidden}
              onSelectPart1={session.handleSelectPart1}
              onTogglePart2={session.handleTogglePart2}
              onInputPart3={session.handleInputPart3}
              onPrev={() => {
                const prevQ = session.sortedQuestions[session.currentQuestionIndex - 1];
                if (prevQ) session.setActiveQuestionNumber(prevQ.orderIndex);
              }}
              onNext={() => {
                const nextQ = session.sortedQuestions[session.currentQuestionIndex + 1];
                if (nextQ) session.setActiveQuestionNumber(nextQ.orderIndex);
              }}
            />
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <ExamNavigatorGrid
            totalQuestions={session.totalQuestions}
            answeredCount={session.answeredCount}
            activeQuestionNumber={session.activeQuestionNumber}
            part1Questions={session.part1Questions}
            part2Questions={session.part2Questions}
            part3Questions={session.part3Questions}
            part1Answers={session.part1Answers}
            part2Answers={session.part2Answers}
            part3Answers={session.part3Answers}
            gradingResult={gradingResult}
            answersHidden={answersHidden}
            submitting={session.submitting}
            onSelectQuestion={session.setActiveQuestionNumber}
            onOpenConfirm={() => session.setShowConfirmModal(true)}
          />
        </div>
      </div>

      {session.showConfirmModal && (
        <ExamSubmitModal
          answeredCount={session.answeredCount}
          totalQuestions={session.totalQuestions}
          timeLeftSeconds={session.timeLeftSeconds}
          submitting={session.submitting}
          onCancel={() => session.setShowConfirmModal(false)}
          onConfirm={() => void session.handleSubmitExam(false)}
        />
      )}

      {session.inActiveExam && (
        <ExamProctorGuard
          examId={exam.id}
          examCode={exam.code}
          classroomId={session.activeClassroomId}
          assignmentId={queryAssignmentId}
          studentName={user?.fullName || "Học sinh"}
          studentEmail={user?.email || "student@gmail.com"}
          currentQuestionNumber={session.activeQuestionNumber}
          totalQuestions={session.totalQuestions}
          timeLeftSeconds={session.timeLeftSeconds}
          onViolation={session.handleViolation}
          onForceSubmit={session.triggerAutoSubmit}
          maxViolationsAllowed={3}
        />
      )}

      {showExportModal && (
        <ExamExportModal exam={exam} onClose={() => setShowExportModal(false)} />
      )}
    </main>
  );
}
