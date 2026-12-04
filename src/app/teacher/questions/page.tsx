"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Plus, RefreshCw } from "lucide-react";
import { ExamMetadataSection } from "./_components/ExamMetadataSection";
import { QuestionListPanel } from "./_components/QuestionListPanel";
import { QuestionEditorForm } from "./_components/QuestionEditorForm";
import { useTeacherQuestionsEditor } from "./_components/useTeacherQuestionsEditor";

function TeacherQuestionsEditorContent() {
  const editor = useTeacherQuestionsEditor();

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-24 space-y-6 overflow-x-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/teacher/dashboard"
          className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#00F5D4] transition whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Quay lại Bảng Điều Khiển GV</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/exams/create"
            className="h-9 px-3.5 rounded-xl bg-[#00F5D4]/15 hover:bg-[#00F5D4]/25 border border-[#00F5D4]/40 text-[#00F5D4] text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tạo Đề Thi Mới</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="h-9 px-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Học Liệu GDPT 2018</span>
          </Link>
        </div>
      </div>

      {/* Exam Selector & Metadata Header */}
      <ExamMetadataSection
        examsList={editor.examsList}
        selectedExamId={editor.selectedExamId}
        onSelectExamChange={editor.handleSelectExamChange}
        statusMsg={editor.statusMsg}
        exam={editor.exam}
        metaTitle={editor.metaTitle}
        onMetaTitleChange={editor.setMetaTitle}
        metaGrade={editor.metaGrade}
        onMetaGradeChange={editor.setMetaGrade}
        metaSeries={editor.metaSeries}
        onMetaSeriesChange={editor.setMetaSeries}
        metaDuration={editor.metaDuration}
        onMetaDurationChange={editor.setMetaDuration}
        savingMeta={editor.savingMeta}
        onSaveExamMeta={editor.handleSaveExamMeta}
        onTogglePublish={editor.handleTogglePublish}
      />

      {editor.loadingExam ? (
        <div className="p-12 text-center text-slate-400 text-xs">
          <RefreshCw className="w-8 h-8 mx-auto animate-spin text-[#00F5D4] mb-3" />
          Đang tải danh sách câu hỏi...
        </div>
      ) : !editor.exam ? (
        <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center space-y-3 text-xs text-slate-400">
          <p>Chưa chọn đề thi hoặc đề thi không thuộc quyền quản lý của bạn.</p>
          <Link
            href="/teacher/exams/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00F5D4] text-slate-950 font-black"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo Đề Thi Mới</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: QUESTION BANK LIST (5 COLS) */}
          <QuestionListPanel
            totalQuestions={editor.exam.questions.length}
            filteredQuestions={editor.filteredQuestions}
            partFilter={editor.partFilter}
            onPartFilterChange={editor.setPartFilter}
            editingQuestionId={editor.editingQuestionId}
            onAddNewQuestion={editor.resetToNextQuestion}
            onEditQuestion={editor.handleStartEditQuestion}
            onDeleteQuestion={editor.handleDeleteQuestion}
          />

          {/* RIGHT: INTERACTIVE PER-QUESTION EDITOR WITH LIVE KATEX PREVIEW (7 COLS) */}
          <QuestionEditorForm
            editingQuestionId={editor.editingQuestionId}
            qType={editor.qType}
            onTypeChange={editor.setQType}
            qOrderIndex={editor.qOrderIndex}
            onOrderIndexChange={editor.setQOrderIndex}
            qCognitiveLevel={editor.qCognitiveLevel}
            onCognitiveLevelChange={editor.setQCognitiveLevel}
            qStem={editor.qStem}
            onStemChange={editor.setQStem}
            onAppendSnippet={editor.handleAppendSnippet}
            qOptions={editor.qOptions}
            onOptionChange={editor.handleOptionChange}
            qCorrectOption={editor.qCorrectOption}
            onCorrectOptionChange={editor.setQCorrectOption}
            qStatements={editor.qStatements}
            onStatementChange={editor.handleStatementChange}
            qShortValue={editor.qShortValue}
            onShortValueChange={editor.setQShortValue}
            qShortTolerance={editor.qShortTolerance}
            onShortToleranceChange={editor.setQShortTolerance}
            qShortUnit={editor.qShortUnit}
            onShortUnitChange={editor.setQShortUnit}
            qExplanation={editor.qExplanation}
            onExplanationChange={editor.setQExplanation}
            qConservation={editor.qConservation}
            onConservationChange={editor.setQConservation}
            qMisconception={editor.qMisconception}
            onMisconceptionChange={editor.setQMisconception}
            savingQuestion={editor.savingQuestion}
            onCancelEdit={editor.resetToNextQuestion}
            onSubmit={editor.handleSaveQuestion}
          />
        </div>
      )}
    </main>
  );
}

export default function TeacherQuestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400">
          Đang khởi động Trình Biên Tập Câu Hỏi...
        </div>
      }
    >
      <TeacherQuestionsEditorContent />
    </Suspense>
  );
}
