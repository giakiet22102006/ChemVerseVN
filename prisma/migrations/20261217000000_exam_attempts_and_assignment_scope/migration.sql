-- AlterTable
ALTER TABLE "ExamSubmission" ADD COLUMN "classroomId" TEXT,
ADD COLUMN "assignmentId" TEXT,
ADD COLUMN "startedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ExamAttempt" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "classroomId" TEXT,
    "assignmentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "submissionId" TEXT,

    CONSTRAINT "ExamAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExamSubmission_assignmentId_userId_submittedAt_idx" ON "ExamSubmission"("assignmentId", "userId", "submittedAt");

-- CreateIndex
CREATE INDEX "ExamSubmission_classroomId_examId_userId_idx" ON "ExamSubmission"("classroomId", "examId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamAttempt_submissionId_key" ON "ExamAttempt"("submissionId");

-- CreateIndex
CREATE INDEX "ExamAttempt_userId_status_expiresAt_idx" ON "ExamAttempt"("userId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "ExamAttempt_userId_examId_assignmentId_status_idx" ON "ExamAttempt"("userId", "examId", "assignmentId", "status");

-- CreateIndex
CREATE INDEX "ExamAttempt_assignmentId_idx" ON "ExamAttempt"("assignmentId");

-- CreateIndex
CREATE INDEX "ExamAttempt_examId_idx" ON "ExamAttempt"("examId");

-- AddForeignKey
ALTER TABLE "ExamAttempt" ADD CONSTRAINT "ExamAttempt_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAttempt" ADD CONSTRAINT "ExamAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAttempt" ADD CONSTRAINT "ExamAttempt_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAttempt" ADD CONSTRAINT "ExamAttempt_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "ClassroomAssignment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
