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
          className="h-10 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0 text-ink-muted" />
          <span>Quay lại bảng điều khiển</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/exams/create"
            className="h-10 px-3.5 rounded-xl bg-surface hover:bg-accent-soft border border-line-strong hover:border-accent/40 text-ink hover:text-accent-ink text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0 text-accent" />
            <span>Tạo đề thi mới</span>
          </Link>
          <Link
            href="/teacher/lessons"
            className="h-10 px-3.5 rounded-xl bg-surface hover:bg-subtle border border-line-strong text-ink-secondary hover:text-ink text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 shrink-0 text-ink-muted" />
            <span>Học liệu GDPT 2018</span>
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
        <div className="surface-card p-12 text-center text-ink-muted text-sm">
          <RefreshCw className="w-6 h-6 mx-auto animate-spin text-accent mb-3" />
          Đang tải danh sách câu hỏi...
        </div>
      ) : !editor.exam ? (
        <div className="surface-card p-12 text-center space-y-4 text-sm text-ink-secondary">
          <p>Chưa chọn đề thi hoặc đề thi không thuộc quyền quản lý của bạn.</p>
          <Link href="/teacher/exams/create" className="btn-primary">
            <Plus className="w-4 h-4" />
            <span>Tạo đề thi mới</span>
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
        <div className="p-12 text-center text-sm text-ink-muted">
          Đang khởi động trình biên tập câu hỏi...
        </div>
      }
    >
      <TeacherQuestionsEditorContent />
    </Suspense>
  );
}
