import {
  AiActionChip,
  AiPageContext,
  AiToolActor,
  sanitizeInternalHref,
} from "./ai-tools/types";
import {
  TEACHER_ONLY_TOOLS,
  getStudentToolDeclarations,
  getTeacherToolDeclarations,
} from "./ai-tools/declarations";
import {
  handleGetLessonDetails,
  handleGetReviewedExamQuestion,
  handleGetStudentLearningProfile,
  handleRecommendAppActions,
  handleSearchCurriculumLessons,
} from "./ai-tools/student-handlers";
import {
  handleGetClassroomAnalyticsSummary,
  handleGetClassroomStudentPerformance,
  handleGetCurriculumTopicsAndLessons,
  handleGetTeacherClassrooms,
} from "./ai-tools/teacher-handlers";

export type { AiActionChip, AiPageContext, AiToolActor };
export {
  getStudentToolDeclarations,
  getTeacherToolDeclarations,
  sanitizeInternalHref,
};

export async function executeAiTool(
  name: string,
  args: Record<string, unknown>,
  actor: AiToolActor,
  collectedActions: AiActionChip[]
): Promise<Record<string, unknown>> {
  // Chặn chéo role: STUDENT tuyệt đối không được gọi Teacher tools
  if (TEACHER_ONLY_TOOLS.has(name) && actor.role === "STUDENT") {
    return { error: "FORBIDDEN_ROLE_TOOL_ACCESS" };
  }

  switch (name) {
    case "get_student_learning_profile":
      return handleGetStudentLearningProfile(actor);
    case "search_curriculum_lessons":
      return handleSearchCurriculumLessons(args);
    case "get_lesson_details":
      return handleGetLessonDetails(args);
    case "get_reviewed_exam_question":
      return handleGetReviewedExamQuestion(args, actor);
    case "recommend_app_actions":
      return handleRecommendAppActions(args, actor, collectedActions);
    case "get_teacher_classrooms":
      return handleGetTeacherClassrooms(actor);
    case "get_classroom_analytics_summary":
      return handleGetClassroomAnalyticsSummary(args, actor);
    case "get_classroom_student_performance":
      return handleGetClassroomStudentPerformance(args, actor);
    case "get_curriculum_topics_and_lessons":
      return handleGetCurriculumTopicsAndLessons(args);
    default:
      return { error: `UNKNOWN_TOOL: ${name}` };
  }
}
