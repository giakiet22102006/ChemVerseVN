import { FunctionDeclaration, Type } from "@google/genai";
import { prisma } from "@/lib/prisma";
import { generateClassroomAnalytics } from "@/lib/teacher-analytics";

export interface AiActionChip {
  label: string;
  href: string;
  type?: "lesson" | "exam" | "lab" | "classroom" | "tool";
}

export interface AiToolActor {
  id: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  grade?: number;
  textbookSeries?: string;
  fullName?: string;
}

export interface AiPageContext {
  route?: string;
  entityType?: string;
  entityId?: string;
  title?: string;
  summary?: string;
  clientSnapshot?: Record<string, unknown>;
}

const VALID_ACTION_TYPES = new Set<NonNullable<AiActionChip["type"]>>([
  "lesson",
  "exam",
  "lab",
  "classroom",
  "tool",
]);

/**
 * Làm sạch đường dẫn điều hướng nội bộ để chống Open Redirect / XSS (javascript:).
 * Chỉ cho phép path tương đối bắt đầu bằng `/` và thuộc whitelist theo vai trò.
 */
export function sanitizeInternalHref(
  href: string,
  role: "STUDENT" | "TEACHER" | "ADMIN"
): string | null {
  if (typeof href !== "string") return null;
  const trimmed = href.trim();
  if (!trimmed.startsWith("/")) return null;
  if (trimmed.startsWith("//") || trimmed.includes("\\")) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("http:") ||
    lower.startsWith("https:") ||
    lower.includes("javascript:") ||
    lower.includes("data:") ||
    lower.includes("vbscript:")
  ) {
    return null;
  }

  // Whitelist prefix theo role
  if (role === "STUDENT") {
    if (trimmed.startsWith("/student/") || trimmed.startsWith("/tools/")) {
      return trimmed;
    }
    return null;
  }

  if (
    trimmed.startsWith("/teacher/") ||
    trimmed.startsWith("/student/") ||
    trimmed.startsWith("/tools/")
  ) {
    return trimmed;
  }

  return null;
}

export function getStudentToolDeclarations(): FunctionDeclaration[] {
  return [
    {
      name: "get_student_learning_profile",
      description:
        "Lấy hồ sơ học tập của học sinh hiện tại (khối lớp, bộ sách) và tối đa 5 bài thi gần nhất kèm điểm trung bình, lỗi sai/bẫy thường gặp để cá nhân hóa lộ trình ôn tập.",
      parameters: {
        type: Type.OBJECT,
        properties: {},
      },
    },
    {
      name: "search_curriculum_lessons",
      description:
        "Tìm kiếm bài học Hóa học chuẩn GDPT 2018 trong cơ sở dữ liệu theo từ khóa và khối lớp.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          query: {
            type: Type.STRING,
            description: "Từ khóa tên bài học, chuyên đề hoặc nội dung cần tìm (VD: Ester, Điện phân, Cân bằng).",
          },
          grade: {
            type: Type.INTEGER,
            description: "Khối lớp tùy chọn (10, 11 hoặc 12).",
          },
        },
        required: ["query"],
      },
    },
    {
      name: "get_lesson_details",
      description:
        "Lấy chi tiết tóm tắt, phương trình hóa học trọng tâm và mẹo giải nhanh theo định luật bảo toàn của một bài học qua slug.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          slug: {
            type: Type.STRING,
            description: "Slug định danh của bài học (lấy từ kết quả search_curriculum_lessons).",
          },
        },
        required: ["slug"],
      },
    },
    {
      name: "get_reviewed_exam_question",
      description:
        "Xem chi tiết câu hỏi, đáp án và lời giải của một câu trong đề thi mà học sinh ĐÃ NỘP BÀI (bị khóa nếu chưa nộp hoặc giáo viên ẩn đáp án).",
      parameters: {
        type: Type.OBJECT,
        properties: {
          examIdOrCode: {
            type: Type.STRING,
            description: "ID hoặc mã đề thi (VD: THPT2025-HOA-001).",
          },
          questionNumber: {
            type: Type.INTEGER,
            description: "Số thứ tự câu hỏi trong đề (1 - 28).",
          },
        },
        required: ["examIdOrCode", "questionNumber"],
      },
    },
    {
      name: "recommend_app_actions",
      description:
        "Đề xuất các nút điều hướng nhanh (action chips) dẫn tới bài học, phòng thi, phòng thí nghiệm ảo hoặc công cụ phù hợp trong ChemVerse VN.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          actions: {
            type: Type.ARRAY,
            description: "Danh sách tối đa 4 hành động đề xuất.",
            items: {
              type: Type.OBJECT,
              properties: {
                label: {
                  type: Type.STRING,
                  description: "Nhãn hiển thị ngắn gọn trên nút.",
                },
                href: {
                  type: Type.STRING,
                  description: "Đường dẫn nội bộ bắt đầu bằng /student/ hoặc /tools/.",
                },
                type: {
                  type: Type.STRING,
                  description: "Loại chip: lesson | exam | lab | classroom | tool.",
                },
              },
              required: ["label", "href"],
            },
          },
        },
        required: ["actions"],
      },
    },
  ];
}

export function getTeacherToolDeclarations(): FunctionDeclaration[] {
  return [
    {
      name: "get_teacher_classrooms",
      description:
        "Lấy danh sách các lớp học do giáo viên phụ trách, kèm số lượng học sinh APPROVED/PENDING và 3 bài tập giao gần nhất.",
      parameters: {
        type: Type.OBJECT,
        properties: {},
      },
    },
    {
      name: "get_classroom_analytics_summary",
      description:
        "Lấy báo cáo phân tích tổng quan kết quả thi, top chuyên đề sai nhiều, top bẫy Đúng/Sai và danh sách học sinh cần hỗ trợ.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          examId: {
            type: Type.STRING,
            description: "ID đề thi cụ thể cần lọc (tùy chọn).",
          },
          grade: {
            type: Type.INTEGER,
            description: "Khối lớp 10, 11 hoặc 12 cần lọc (tùy chọn).",
          },
        },
      },
    },
    {
      name: "get_classroom_student_performance",
      description:
        "Xem kết quả làm bài của học sinh trong một lớp học cụ thể cho các đề đã giao của lớp đó.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          classroomId: {
            type: Type.STRING,
            description: "ID của lớp học cần kiểm tra.",
          },
          studentQuery: {
            type: Type.STRING,
            description: "Tên hoặc email học sinh để lọc nhanh (tùy chọn).",
          },
        },
        required: ["classroomId"],
      },
    },
    {
      name: "get_curriculum_topics_and_lessons",
      description:
        "Tra cứu danh mục chuyên đề và bài giảng Hóa học chuẩn GDPT 2018 trong hệ thống.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          grade: {
            type: Type.INTEGER,
            description: "Khối lớp 10, 11 hoặc 12 (tùy chọn).",
          },
          query: {
            type: Type.STRING,
            description: "Từ khóa tìm kiếm chuyên đề/bài học (tùy chọn).",
          },
        },
      },
    },
  ];
}

function safeParseJson(raw: string | null | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function toOptionalInt(val: unknown): number | undefined {
  if (typeof val === "number" && Number.isFinite(val)) return Math.trunc(val);
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return Math.trunc(parsed);
  }
  return undefined;
}

const TEACHER_ONLY_TOOLS = new Set([
  "get_teacher_classrooms",
  "get_classroom_analytics_summary",
  "get_classroom_student_performance",
  "get_curriculum_topics_and_lessons",
]);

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
    case "get_student_learning_profile": {
      const [user, submissions] = await Promise.all([
        prisma.user.findUnique({
          where: { id: actor.id },
          select: {
            fullName: true,
            grade: true,
            textbookSeries: true,
          },
        }),
        prisma.examSubmission.findMany({
          where: { userId: actor.id },
          orderBy: { submittedAt: "desc" },
          take: 5,
          select: {
            id: true,
            examId: true,
            totalScore: true,
            part1Score: true,
            part2Score: true,
            part3Score: true,
            misconceptionAnalysis: true,
            submittedAt: true,
            exam: {
              select: { code: true, title: true, grade: true },
            },
          },
        }),
      ]);

      const avgScore =
        submissions.length > 0
          ? Number(
              (
                submissions.reduce((sum, s) => sum + s.totalScore, 0) /
                submissions.length
              ).toFixed(2)
            )
          : null;

      const recentExams = submissions.map((s) => {
        const parsed = safeParseJson(s.misconceptionAnalysis) as Record<
          string,
          unknown
        > | null;
        return {
          examId: s.examId,
          examCode: s.exam.code,
          examTitle: s.exam.title,
          grade: s.exam.grade,
          totalScore: s.totalScore,
          partScores: {
            part1: s.part1Score,
            part2: s.part2Score,
            part3: s.part3Score,
          },
          submittedAt: s.submittedAt.toISOString(),
          radarScores: parsed?.radarScores ?? null,
          trapsDetected: parsed?.trapsDetected ?? null,
          weakTopics: parsed?.weakTopics ?? null,
        };
      });

      return {
        profile: {
          fullName: user?.fullName ?? actor.fullName ?? "Học sinh",
          grade: user?.grade ?? actor.grade ?? 12,
          textbookSeries: user?.textbookSeries ?? actor.textbookSeries ?? "KNTT",
        },
        stats: {
          recentSubmissionCount: submissions.length,
          averageScore: avgScore,
        },
        recentExams,
      };
    }

    case "search_curriculum_lessons": {
      const query = typeof args.query === "string" ? args.query.trim() : "";
      const grade = toOptionalInt(args.grade);

      const where: Record<string, unknown> = {};
      if (grade && [10, 11, 12].includes(grade)) {
        where.topic = { grade };
      }
      if (query) {
        where.OR = [
          { title: { contains: query, mode: "insensitive" } },
          { summary: { contains: query, mode: "insensitive" } },
          { topic: { title: { contains: query, mode: "insensitive" } } },
        ];
      }

      const lessons = await prisma.lesson.findMany({
        where,
        take: 5,
        orderBy: [{ topic: { grade: "asc" } }, { orderIndex: "asc" }],
        select: {
          title: true,
          slug: true,
          summary: true,
          durationMinutes: true,
          topic: {
            select: {
              title: true,
              grade: true,
              elementSymbol: true,
            },
          },
        },
      });

      return {
        count: lessons.length,
        lessons: lessons.map((l) => ({
          title: l.title,
          slug: l.slug,
          summary: l.summary,
          durationMinutes: l.durationMinutes,
          topicTitle: l.topic.title,
          grade: l.topic.grade,
          elementSymbol: l.topic.elementSymbol,
          url: `/student/learn/${l.slug}`,
        })),
      };
    }

    case "get_lesson_details": {
      const slug = typeof args.slug === "string" ? args.slug.trim() : "";
      if (!slug) {
        return { error: "MISSING_SLUG" };
      }

      const lesson = await prisma.lesson.findUnique({
        where: { slug },
        select: {
          title: true,
          slug: true,
          summary: true,
          keyEquationsJson: true,
          conservationTipsJson: true,
          topic: {
            select: {
              title: true,
              grade: true,
            },
          },
        },
      });

      if (!lesson) {
        return { error: "LESSON_NOT_FOUND" };
      }

      return {
        title: lesson.title,
        slug: lesson.slug,
        url: `/student/learn/${lesson.slug}`,
        summary: lesson.summary,
        keyEquations: safeParseJson(lesson.keyEquationsJson) ?? lesson.keyEquationsJson,
        conservationTips:
          safeParseJson(lesson.conservationTipsJson) ?? lesson.conservationTipsJson,
        topic: {
          title: lesson.topic.title,
          grade: lesson.topic.grade,
        },
      };
    }

    case "get_reviewed_exam_question": {
      const examIdOrCode =
        typeof args.examIdOrCode === "string" ? args.examIdOrCode.trim() : "";
      const questionNumber = toOptionalInt(args.questionNumber);

      if (!examIdOrCode || !questionNumber || questionNumber < 1) {
        return { error: "INVALID_EXAM_OR_QUESTION_NUMBER" };
      }

      const exam = await prisma.exam.findFirst({
        where: {
          OR: [{ id: examIdOrCode }, { code: examIdOrCode }],
        },
        select: { id: true, code: true, title: true },
      });

      if (!exam) {
        return { error: "EXAM_NOT_FOUND" };
      }

      // BẢO MẬT ANTI-CHEAT TUYỆT ĐỐI: Phải có ExamSubmission của chính actor.id
      if (actor.role === "STUDENT") {
        const submission = await prisma.examSubmission.findFirst({
          where: {
            examId: exam.id,
            userId: actor.id,
          },
          select: { id: true },
        });

        if (!submission) {
          return {
            blocked: true,
            reason:
              "Bài thi chưa được nộp. Hệ thống khóa đáp án để đảm bảo công bằng.",
          };
        }

        // Kiểm tra cấu hình ClassroomAssignment ẩn đáp án sau khi nộp
        const hiddenAssignment = await prisma.classroomAssignment.findFirst({
          where: {
            examId: exam.id,
            showAnswerAfterSubmit: false,
            classroom: {
              members: {
                some: {
                  studentId: actor.id,
                  status: "APPROVED",
                },
              },
            },
          },
          select: { id: true },
        });

        if (hiddenAssignment) {
          return {
            blocked: true,
            reason:
              "Giáo viên đã cấu hình ẩn đáp án sau khi nộp cho bài tập này.",
          };
        }
      }

      const question = await prisma.question.findFirst({
        where: {
          examId: exam.id,
          orderIndex: questionNumber,
        },
        select: {
          orderIndex: true,
          partNumber: true,
          type: true,
          stem: true,
          optionsJson: true,
          correctOption: true,
          shortAnswerValue: true,
          shortAnswerUnit: true,
          statementsJson: true,
          explanation: true,
          conservationMethod: true,
        },
      });

      if (!question) {
        return { error: "QUESTION_NOT_FOUND" };
      }

      return {
        blocked: false,
        examCode: exam.code,
        examTitle: exam.title,
        questionNumber: question.orderIndex,
        partNumber: question.partNumber,
        type: question.type,
        stem: question.stem,
        options: safeParseJson(question.optionsJson),
        correctOption: question.correctOption,
        shortAnswerValue: question.shortAnswerValue,
        shortAnswerUnit: question.shortAnswerUnit,
        statements: safeParseJson(question.statementsJson),
        explanation: question.explanation,
        conservationMethod: question.conservationMethod,
      };
    }

    case "recommend_app_actions": {
      const rawActions = Array.isArray(args.actions) ? args.actions : [];
      const added: AiActionChip[] = [];

      for (const item of rawActions) {
        if (collectedActions.length >= 4) break;
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;
        const label =
          typeof record.label === "string" ? record.label.trim().slice(0, 80) : "";
        const rawHref = typeof record.href === "string" ? record.href : "";
        const safeHref = sanitizeInternalHref(rawHref, actor.role);

        if (!label || !safeHref) continue;
        if (collectedActions.some((existing) => existing.href === safeHref)) continue;

        const rawType = typeof record.type === "string" ? record.type : undefined;
        const type =
          rawType && VALID_ACTION_TYPES.has(rawType as NonNullable<AiActionChip["type"]>)
            ? (rawType as AiActionChip["type"])
            : undefined;

        const chip: AiActionChip = type
          ? { label, href: safeHref, type }
          : { label, href: safeHref };
        collectedActions.push(chip);
        added.push(chip);
      }

      return {
        acceptedCount: added.length,
        actions: added,
      };
    }

    // ------------------------------------------------------------------------
    // TEACHER / ADMIN TOOLS
    // ------------------------------------------------------------------------

    case "get_teacher_classrooms": {
      const classrooms = await prisma.classroom.findMany({
        where: actor.role === "ADMIN" ? {} : { teacherId: actor.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          classCode: true,
          grade: true,
          textbookSeries: true,
          isActive: true,
          members: {
            select: { status: true },
          },
          assignments: {
            orderBy: { createdAt: "desc" },
            take: 3,
            select: {
              id: true,
              title: true,
              examId: true,
              dueDate: true,
              showAnswerAfterSubmit: true,
            },
          },
        },
      });

      return {
        count: classrooms.length,
        classrooms: classrooms.map((c) => {
          const approvedCount = c.members.filter(
            (m) => m.status === "APPROVED"
          ).length;
          const pendingCount = c.members.filter(
            (m) => m.status === "PENDING"
          ).length;

          return {
            id: c.id,
            name: c.name,
            classCode: c.classCode,
            grade: c.grade,
            textbookSeries: c.textbookSeries,
            isActive: c.isActive,
            url: `/teacher/classrooms/${c.id}`,
            approvedMembers: approvedCount,
            pendingMembers: pendingCount,
            recentAssignments: c.assignments.map((a) => ({
              id: a.id,
              title: a.title,
              examId: a.examId,
              dueDate: a.dueDate.toISOString(),
              showAnswerAfterSubmit: a.showAnswerAfterSubmit,
            })),
          };
        }),
      };
    }

    case "get_classroom_analytics_summary": {
      const examId =
        typeof args.examId === "string" && args.examId.trim() !== ""
          ? args.examId.trim()
          : undefined;
      const grade = toOptionalInt(args.grade);

      const analytics = await generateClassroomAnalytics({
        teacherId: actor.role === "TEACHER" ? actor.id : undefined,
        examId,
        grade,
      });

      return {
        overview: analytics.overview,
        topTopicHeatmap: analytics.topicHeatmap.slice(0, 5).map((t) => ({
          topicTitle: t.topicTitle,
          grade: t.grade,
          errorRate: t.errorRate,
          riskLevel: t.riskLevel,
          dominantMisconceptionLabel: t.dominantMisconceptionLabel,
        })),
        topTraps: analytics.topTraps.slice(0, 5).map((trap) => ({
          examCode: trap.examCode,
          questionNumber: trap.questionNumber,
          statementKey: trap.statementKey,
          errorRate: trap.errorRate,
          severity: trap.severity,
          misconceptionCategoryLabel: trap.misconceptionCategoryLabel,
          trapExplanation: trap.trapExplanation,
        })),
        atRiskStudents: analytics.atRiskStudents.slice(0, 5).map((st) => ({
          fullName: st.fullName,
          grade: st.grade,
          latestScore: st.latestScore,
          weakestTopics: st.weakestTopics,
          primaryMisconception: st.primaryMisconception,
        })),
      };
    }

    case "get_classroom_student_performance": {
      const classroomId =
        typeof args.classroomId === "string" ? args.classroomId.trim() : "";
      const studentQuery =
        typeof args.studentQuery === "string"
          ? args.studentQuery.trim().toLowerCase()
          : "";

      if (!classroomId) {
        return { error: "MISSING_CLASSROOM_ID" };
      }

      const classroom = await prisma.classroom.findUnique({
        where: { id: classroomId },
        select: {
          id: true,
          name: true,
          teacherId: true,
          assignments: {
            select: { examId: true, title: true },
          },
          members: {
            where: { status: "APPROVED" },
            select: {
              student: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  grade: true,
                },
              },
            },
          },
        },
      });

      if (!classroom) {
        return { error: "CLASSROOM_NOT_FOUND" };
      }

      // ANTI-IDOR BẮT BUỘC
      if (actor.role !== "ADMIN" && classroom.teacherId !== actor.id) {
        return { error: "FORBIDDEN_CLASSROOM_ACCESS" };
      }

      const assignedExamIds = Array.from(
        new Set(classroom.assignments.map((a) => a.examId))
      );

      let members = classroom.members.map((m) => m.student);
      if (studentQuery) {
        members = members.filter(
          (st) =>
            st.fullName.toLowerCase().includes(studentQuery) ||
            st.email.toLowerCase().includes(studentQuery)
        );
      }

      const studentIds = members.map((m) => m.id);
      const submissions =
        assignedExamIds.length > 0 && studentIds.length > 0
          ? await prisma.examSubmission.findMany({
              where: {
                examId: { in: assignedExamIds },
                userId: { in: studentIds },
              },
              orderBy: { submittedAt: "desc" },
              select: {
                userId: true,
                examId: true,
                totalScore: true,
                submittedAt: true,
              },
            })
          : [];

      const examTitleById = new Map(
        classroom.assignments.map((a) => [a.examId, a.title])
      );

      return {
        classroomId: classroom.id,
        classroomName: classroom.name,
        assignedExamsCount: assignedExamIds.length,
        studentsCount: members.length,
        students: members.slice(0, 30).map((st) => {
          const stSubs = submissions.filter((s) => s.userId === st.id);
          const avg =
            stSubs.length > 0
              ? Number(
                  (
                    stSubs.reduce((sum, s) => sum + s.totalScore, 0) /
                    stSubs.length
                  ).toFixed(2)
                )
              : null;

          return {
            studentId: st.id,
            fullName: st.fullName,
            email: st.email,
            grade: st.grade,
            submissionsCount: stSubs.length,
            averageScore: avg,
            recentSubmissions: stSubs.slice(0, 5).map((s) => ({
              examId: s.examId,
              assignmentTitle: examTitleById.get(s.examId) ?? s.examId,
              totalScore: s.totalScore,
              submittedAt: s.submittedAt.toISOString(),
            })),
          };
        }),
      };
    }

    case "get_curriculum_topics_and_lessons": {
      const grade = toOptionalInt(args.grade);
      const query = typeof args.query === "string" ? args.query.trim() : "";

      const where: Record<string, unknown> = {};
      if (grade && [10, 11, 12].includes(grade)) {
        where.grade = grade;
      }
      if (query) {
        where.OR = [
          { title: { contains: query, mode: "insensitive" } },
          { description: { contains: query, mode: "insensitive" } },
          {
            lessons: {
              some: {
                OR: [
                  { title: { contains: query, mode: "insensitive" } },
                  { summary: { contains: query, mode: "insensitive" } },
                ],
              },
            },
          },
        ];
      }

      const topics = await prisma.topic.findMany({
        where,
        take: 10,
        orderBy: [{ grade: "asc" }, { orderIndex: "asc" }],
        select: {
          code: true,
          title: true,
          grade: true,
          elementSymbol: true,
          lessons: {
            orderBy: { orderIndex: "asc" },
            take: 8,
            select: {
              title: true,
              slug: true,
              summary: true,
            },
          },
        },
      });

      return {
        count: topics.length,
        topics: topics.map((t) => ({
          code: t.code,
          title: t.title,
          grade: t.grade,
          elementSymbol: t.elementSymbol,
          lessons: t.lessons.map((l) => ({
            title: l.title,
            slug: l.slug,
            summary: l.summary,
            url: `/student/learn/${l.slug}`,
          })),
        })),
      };
    }

    default:
      return { error: `UNKNOWN_TOOL: ${name}` };
  }
}
