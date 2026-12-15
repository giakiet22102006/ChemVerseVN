export function computeNextProctorState(params: {
  existing: {
    status: string;
    teacherAction: string | null;
    examId: string;
    violationsCount: number;
    integrityScore: number;
  } | null;
  incomingStatus: string;
  incomingExamId: string | undefined;
  eventType: string | undefined;
  parsedViolations: number;
  parsedIntegrity: number;
}): {
  status: string;
  isDisqualifiedLocked: boolean;
  shouldClearTeacherAction: boolean;
  isDifferentExam: boolean;
  violationsCount: number;
  integrityScore: number;
} {
  const { existing, incomingStatus, incomingExamId, eventType, parsedViolations, parsedIntegrity } =
    params;

  if (!existing) {
    return {
      status: incomingStatus,
      isDisqualifiedLocked: false,
      shouldClearTeacherAction: false,
      isDifferentExam: false,
      violationsCount: parsedViolations,
      integrityScore: parsedIntegrity,
    };
  }

  const isDifferentExam = Boolean(
    incomingExamId && existing.examId && existing.examId !== incomingExamId
  );
  const isSessionStart =
    eventType === "SESSION_START" || (existing.status === "SUBMITTED" && incomingStatus === "ACTIVE");

  // P1 Anti-Cheat: Không bao giờ cho phép SESSION_START xóa trạng thái DISQUALIFIED hoặc FORCE_SUBMIT
  const isDisqualifiedLocked =
    existing.status === "DISQUALIFIED" || existing.teacherAction === "FORCE_SUBMIT";

  const status = isDisqualifiedLocked ? "DISQUALIFIED" : incomingStatus;
  const shouldClearTeacherAction = isSessionStart && !isDisqualifiedLocked;

  const violationsCount = isDifferentExam
    ? parsedViolations
    : Math.max(existing.violationsCount, parsedViolations);
  const integrityScore = isDifferentExam
    ? parsedIntegrity
    : Math.min(existing.integrityScore, parsedIntegrity);

  return {
    status,
    isDisqualifiedLocked,
    shouldClearTeacherAction,
    isDifferentExam,
    violationsCount,
    integrityScore,
  };
}
