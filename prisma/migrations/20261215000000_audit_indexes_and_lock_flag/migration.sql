-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lockedByAdmin" BOOLEAN NOT NULL DEFAULT false;

-- DropIndex (redundant indexes duplicating @unique)
DROP INDEX IF EXISTS "User_email_idx";
DROP INDEX IF EXISTS "SessionLog_sessionId_idx";
DROP INDEX IF EXISTS "Classroom_classCode_idx";

-- CreateIndex (missing query/FK performance indexes)
CREATE INDEX IF NOT EXISTS "Exam_createdById_idx" ON "Exam"("createdById");
CREATE INDEX IF NOT EXISTS "Question_topicId_idx" ON "Question"("topicId");
CREATE INDEX IF NOT EXISTS "ExamSubmission_examId_userId_submittedAt_idx" ON "ExamSubmission"("examId", "userId", "submittedAt");
CREATE INDEX IF NOT EXISTS "ExamSubmission_submittedAt_idx" ON "ExamSubmission"("submittedAt");
CREATE INDEX IF NOT EXISTS "SessionLog_status_loginAt_idx" ON "SessionLog"("status", "loginAt");
CREATE INDEX IF NOT EXISTS "LiveProctorSession_classroomId_status_updatedAt_idx" ON "LiveProctorSession"("classroomId", "status", "updatedAt");
CREATE INDEX IF NOT EXISTS "LiveProctorSession_classroomId_studentId_idx" ON "LiveProctorSession"("classroomId", "studentId");
CREATE INDEX IF NOT EXISTS "SimulatedEmail_userId_idx" ON "SimulatedEmail"("userId");
CREATE INDEX IF NOT EXISTS "SimulatedEmail_category_createdAt_idx" ON "SimulatedEmail"("category", "createdAt");
CREATE INDEX IF NOT EXISTS "ClassroomAnnouncement_authorId_idx" ON "ClassroomAnnouncement"("authorId");
